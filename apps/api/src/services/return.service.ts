import type { CarrierEvent, Policy, PortalOrder, ReturnLineRequest, ReturnRecord, ReturnStatus, Trigger } from '@shared/types';
import { dataSource } from '@/config/database';
import { Order, ReturnRequest, type Store } from '@/entities';
import { HttpError } from '@/utils/http-error';
import { allocate, formatMoney, sum } from '@/utils/money';
import { engineService, type QuoteContext } from '@/services/engine.service';
import { storeService } from '@/services/store.service';
import { emitter } from '@/socket/emitter';

const STAGES: Trigger[] = ['on_request', 'carrier_scan', 'warehouse_delivery'];
const STATUSES: ReturnStatus[] = ['awaiting_parcel', 'in_transit', 'received'];
const EVENT_LABELS: Record<CarrierEvent, string> = {
  carrier_scan: 'Carrier scanned the parcel',
  warehouse_delivery: 'Parcel reached the warehouse',
};

export const returnService = () => {
  const orderRepo = () => dataSource.getRepository(Order);
  const returnRepo = () => dataSource.getRepository(ReturnRequest);

  const toResponse = (r: ReturnRequest): ReturnRecord => ({
    id: r.id,
    storeId: r.storeId,
    orderName: r.orderName,
    currency: r.currency,
    quote: r.quote,
    status: r.status,
    settled: r.settled,
    timeline: r.timeline,
    createdAt: r.createdAt.toISOString(),
  });

  const activePolicy = (store: Store): { policy: Policy; preview: boolean } | null => {
    const live = store.versions.find((v) => v.number === store.publishedVersion);
    if (live) return { policy: live.policy, preview: false };
    const latest = store.versions.at(-1);
    return latest ? { policy: latest.policy, preview: true } : null;
  };

  const returnedQuantities = async (orderId: string) => {
    const counts: Record<string, number> = {};
    for (const r of await returnRepo().findBy({ orderId })) {
      for (const line of r.lines) counts[line.lineId] = (counts[line.lineId] ?? 0) + line.quantity;
    }
    return counts;
  };

  const buildContext = (order: Order, requests: ReturnLineRequest[], returned: Record<string, number>): QuoteContext => ({
    customerTags: order.customer.tags,
    daysSinceDelivery: Math.floor((Date.now() - order.deliveredAt.getTime()) / 86_400_000),
    lines: requests.map((request) => {
      const line = order.lines.find((l) => l.id === request.lineId);
      if (!line) throw new HttpError(400, 'Unknown item');
      const already = returned[line.id] ?? 0;
      if (request.quantity > line.quantity - already) throw new HttpError(400, `Nothing left to return for ${line.title}`);
      const units = allocate(line.paid, Array(line.quantity).fill(1)).slice(already, already + request.quantity);
      return { ...line, ...request, lineId: line.id, amount: sum(units) };
    }),
  });

  const lineOptions = async (order: Order, policy: Policy | null): Promise<PortalOrder['options']> => {
    const returned = await returnedQuantities(order.id);
    const probe = policy?.resolutions.includes('exchange') ? 'exchange' : 'refund';
    return Object.fromEntries(
      order.lines.map((line) => {
        const remaining = line.quantity - (returned[line.id] ?? 0);
        if (!remaining || !policy) return [line.id, { remaining, allowed: [], blockedReason: remaining ? 'No policy yet' : 'Already returned' }];
        const context = buildContext(order, [{ lineId: line.id, quantity: 1, resolution: probe, reason: 'changed_mind' }], returned);
        const [quote] = engineService().quoteReturn(policy, context).lines;
        return [line.id, { remaining, allowed: quote.allowed, blockedReason: quote.blockedReason }];
      }),
    );
  };

  const settle = (record: ReturnRequest, reached: Trigger) => {
    if (record.settled || STAGES.indexOf(record.quote.refundOn) > STAGES.indexOf(reached)) return;
    const { quote, currency } = record;
    const at = new Date().toISOString();
    record.settled = true;
    if (quote.refund) record.timeline.push({ label: `Refunded ${formatMoney(quote.refund, currency)}`, at });
    if (quote.charge) record.timeline.push({ label: `Charged ${formatMoney(quote.charge, currency)} in fees`, at });
    if (quote.lines.some((l) => l.resolution === 'exchange')) record.timeline.push({ label: 'Replacement shipped', at });
  };

  const getPortal = async (slug: string) => {
    const store = await storeService().findBySlug(slug);
    const active = activePolicy(store);
    const orders = await orderRepo().find({ where: { storeId: store.id }, order: { name: 'ASC' } });
    const returns = await returnRepo().find({ where: { storeId: store.id }, order: { createdAt: 'DESC' } });
    return {
      store: { id: store.id, slug: store.slug, url: store.url, brand: store.brand, currency: store.currency },
      policy: active?.policy ?? null,
      preview: active?.preview ?? true,
      orders: await Promise.all(
        orders.map(async (o): Promise<PortalOrder> => ({ ...o, deliveredAt: o.deliveredAt.toISOString(), options: await lineOptions(o, active?.policy ?? null) })),
      ),
      returns: returns.map(toResponse),
    };
  };

  const quote = async (orderId: string, requests: ReturnLineRequest[]) => {
    const order = await orderRepo().findOneBy({ id: orderId });
    if (!order) throw new HttpError(404, 'Order not found');
    const active = activePolicy(await storeService().findById(order.storeId));
    if (!active) throw new HttpError(400, 'This store has no returns policy yet');
    return { order, quote: engineService().quoteReturn(active.policy, buildContext(order, requests, await returnedQuantities(orderId))) };
  };

  const getQuote = async (orderId: string, requests: ReturnLineRequest[]) => (await quote(orderId, requests)).quote;

  const createReturn = async (orderId: string, requests: ReturnLineRequest[]) => {
    const { order, quote: returnQuote } = await quote(orderId, requests);
    if (!returnQuote.eligible) throw new HttpError(400, returnQuote.lines.map((l) => l.blockedReason).filter(Boolean).join(' '));
    const record = returnRepo().create({
      storeId: order.storeId,
      orderId,
      orderName: order.name,
      currency: order.currency,
      lines: requests,
      quote: returnQuote,
      status: 'awaiting_parcel',
      timeline: [{ label: 'Return requested', at: new Date().toISOString() }],
    });
    settle(record, 'on_request');
    return toResponse(await returnRepo().save(record));
  };

  const getReturn = async (id: string) => {
    const record = await returnRepo().findOneBy({ id });
    if (!record) throw new HttpError(404, 'Return not found');
    return toResponse(record);
  };

  const recordCarrierEvent = async (id: string, event: CarrierEvent) => {
    const record = await returnRepo().findOneBy({ id });
    if (!record) throw new HttpError(404, 'Return not found');
    if (STAGES.indexOf(event) <= STATUSES.indexOf(record.status)) throw new HttpError(400, 'That already happened');
    record.status = STATUSES[STAGES.indexOf(event)];
    record.timeline.push({ label: EVENT_LABELS[event], at: new Date().toISOString() });
    settle(record, event);
    const response = toResponse(await returnRepo().save(record));
    emitter.returnUpdated(response);
    return response;
  };

  /** Every return for a store, with money totals added up in cents. */
  const summarize = async (storeId: string) => {
    const records = await returnRepo().find({ where: { storeId }, order: { createdAt: 'DESC' } });
    const settled = records.filter((r) => r.settled);
    return {
      count: records.length,
      byStatus: Object.fromEntries(STATUSES.map((status) => [status, records.filter((r) => r.status === status).length])),
      refunded: sum(settled.map((r) => r.quote.refund)),
      charged: sum(settled.map((r) => r.quote.charge)),
      awaitingRefund: sum(records.filter((r) => !r.settled).map((r) => r.quote.refund)),
      returns: records.slice(0, 20).map((r) => ({
        order: r.orderName,
        status: r.status,
        settled: r.settled,
        refund: r.quote.refund,
        charge: r.quote.charge,
        items: r.quote.lines.map((l) => `${l.title} (${l.resolution})`),
        createdAt: r.createdAt.toISOString(),
      })),
    };
  };

  return { getPortal, getQuote, createReturn, getReturn, recordCarrierEvent, summarize };
};
