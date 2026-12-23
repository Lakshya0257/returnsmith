import type { OrderLine, Policy, Product } from '@shared/types';
import { dataSource } from '@/config/database';
import { Order } from '@/entities';
import { allocate, round, sum } from '@/utils/money';

const CUSTOMERS = [
  { name: 'Amelia Martin', tags: ['member'] },
  { name: 'Noah Dubois', tags: [] },
  { name: 'Priya Sharma', tags: ['member'] },
  { name: 'Lukas Schmidt', tags: [] },
];

const ORDERS = [
  { customer: 0, daysAgo: 4, items: 2, discountPercent: 0 },
  { customer: 1, daysAgo: 9, items: 1, discountPercent: 0 },
  { customer: 1, daysAgo: 14, items: 2, discountPercent: 0 },
  { customer: 2, daysAgo: 21, items: 3, discountPercent: 10 },
  { customer: 3, daysAgo: 30, items: 1, discountPercent: 0 },
  { customer: 3, daysAgo: 31, items: 2, discountPercent: 15 },
];

export const demoDataService = () => {
  const orderRepo = () => dataSource.getRepository(Order);

  const isOnSale = (p: Product) => p.compareAtPrice !== null && p.compareAtPrice > p.price;

  const seedOrders = async (storeId: string, domain: string, currency: string, products: Product[]) => {
    const sellable = products.filter((p) => p.price > 0);
    const sale = sellable.filter(isOnSale);
    const regular = sellable.filter((p) => !isOnSale(p));
    let cursor = 0;
    const next = (wantSale: boolean) => {
      const pool = wantSale && sale.length ? sale : regular.length ? regular : sellable;
      return pool[cursor++ % pool.length];
    };

    const rows = ORDERS.map((plan, index) => {
      const picked = Array.from({ length: plan.items }, (_, i) => next(i === 0 && index % 2 === 1));
      const gross = picked.map((p) => p.price);
      const discount = round((sum(gross) * plan.discountPercent) / 100);
      const shares = allocate(discount, gross);
      const lines: OrderLine[] = picked.map((p, i) => ({
        id: `L${i + 1}`,
        title: p.title,
        imageUrl: p.imageUrl,
        productType: p.productType,
        quantity: 1,
        price: p.price,
        paid: round(gross[i] - shares[i]),
        onSale: isOnSale(p),
        productUrl: p.url ?? null,
      }));
      const customer = CUSTOMERS[plan.customer];
      return orderRepo().create({
        storeId,
        name: `#${1001 + index}`,
        customer: { ...customer, email: `${customer.name.toLowerCase().replace(' ', '.')}@demo.${domain.replace(/^www\./, '')}` },
        currency,
        lines,
        discount,
        deliveredAt: new Date(Date.now() - plan.daysAgo * 86_400_000),
      });
    });
    await orderRepo().save(rows);
  };

  const addMissingTags = async (storeId: string, policy: Policy) => {
    const tags = policy.rules.flatMap((r) => r.when.filter((c) => c.field === 'customer.tags').map((c) => c.value.toLowerCase()));
    const rows = await orderRepo().find({ where: { storeId }, order: { name: 'ASC' } });
    const missing = tags.filter((tag) => !rows.some((o) => o.customer.tags.includes(tag)));
    if (!missing.length) return;
    for (const order of rows.filter((o) => o.customer.email === rows[0].customer.email)) {
      order.customer = { ...order.customer, tags: [...new Set([...order.customer.tags, ...missing])] };
    }
    await orderRepo().save(rows);
  };

  /** Points existing order lines at their product pages, matched by title. */
  const linkProducts = async (storeId: string, products: Product[]) => {
    const urls = new Map(products.map((p) => [p.title, p.url ?? null]));
    const rows = await orderRepo().findBy({ storeId });
    for (const order of rows) order.lines = order.lines.map((line) => ({ ...line, productUrl: urls.get(line.title) ?? line.productUrl ?? null }));
    await orderRepo().save(rows);
  };

  return { seedOrders, addMissingTags, linkProducts };
};
