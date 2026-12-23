import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { CarrierEvent, ReturnRecord } from '@shared/types';
import { api, type PortalData } from '../api/client';
import { socket } from '../lib/socket';
import { BrandShell } from '../components/BrandShell';
import { label, money, sized, time } from '../lib/format';
import { Icon } from './Portal';

const NEXT: Partial<Record<ReturnRecord['status'], { event: CarrierEvent; action: string }>> = {
  awaiting_parcel: { event: 'carrier_scan', action: 'Scan the parcel' },
  in_transit: { event: 'warehouse_delivery', action: 'Deliver to the warehouse' },
};

const STEPS: Array<{ status: ReturnRecord['status']; title: string }> = [
  { status: 'awaiting_parcel', title: 'Return requested' },
  { status: 'in_transit', title: 'On its way' },
  { status: 'received', title: 'Received' },
];

const SETTLES: Record<string, string> = {
  on_request: 'as soon as you submitted',
  carrier_scan: 'when the carrier scans your parcel',
  warehouse_delivery: 'when your parcel reaches us',
};

export const ReturnStatus = () => {
  const { slug = '', id = '' } = useParams();
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [record, setRecord] = useState<ReturnRecord | null>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    api.portal(slug).then(setPortal);
    api.getReturn(id).then(setRecord);
    const join = () => socket.emit('join-return', id);
    join();
    socket.on('connect', join);
    socket.on('return_updated', (r) => r.id === id && setRecord(r));
    return () => {
      socket.off('connect', join);
      socket.off('return_updated');
    };
  }, [slug, id]);

  if (!portal || !record) return <div className="center muted">Loading…</div>;
  const next = NEXT[record.status];
  const { quote, currency } = record;
  const order = portal.orders.find((o) => o.name === record.orderName);
  const lineOf = (lineId: string) => order?.lines.find((l) => l.id === lineId);
  const stepIndex = STEPS.findIndex((s) => s.status === record.status);
  const store = portal.store;

  const advance = async () => {
    if (!next) return;
    setMoving(true);
    try {
      setRecord(await api.carrier(record.id, next.event));
    } finally {
      setMoving(false);
    }
  };

  return (
    <BrandShell brand={store.brand} slug={slug} storeUrl={store.url}>
      <div className="bp-wrap bp-grid wide bp-flow">
        <section>
          <Link to={`/s/${slug}`} className="bp-back">
            ← All orders
          </Link>
          <h1 className="bp-title">Return for order {record.orderName}</h1>
          <p className="bp-sub">
            Started {time(record.createdAt)} ·{' '}
            {record.settled ? <strong className="bp-good">Money settled</strong> : <span>Money moves {SETTLES[quote.refundOn]}</span>}
          </p>

          <ol className="bp-steps">
            {STEPS.map((step, index) => (
              <li key={step.status} className={index < stepIndex ? 'done' : index === stepIndex ? 'current' : ''}>
                <span className="bp-step-dot">{index < stepIndex ? <Icon name="check" /> : index + 1}</span>
                <span>{step.title}</span>
              </li>
            ))}
          </ol>

          <div className="bp-card flush">
            {quote.lines.map((l) => {
              const line = lineOf(l.lineId);
              return (
                <div key={l.lineId} className="bp-item">
                  {line?.imageUrl ? <img src={sized(line.imageUrl, 64)} alt="" /> : <span className="bp-thumb-empty big" />}
                  <span className="bp-item-text">
                    <strong>{l.title}</strong>
                    <span>
                      {label(l.resolution)} · {l.quantity} {l.quantity === 1 ? 'item' : 'items'}
                    </span>
                  </span>
                  {line?.productUrl && (
                    <a className="bp-line-link" href={line.productUrl} target="_blank" rel="noreferrer">
                      Buy again ↗
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bp-card">
            <h3>Timeline</h3>
            <ul className="bp-timeline">
              {[...record.timeline].reverse().map((t, i) => (
                <li key={i} className={i === 0 ? 'latest' : ''}>
                  <span>{t.label}</span>
                  <time>{time(t.at)}</time>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="bp-side">
          <div className="bp-card">
            <h3>Your money</h3>
            {quote.lines.map((l) => (
              <div key={l.lineId} className="bp-row">
                <span>{l.title}</span>
                <span>{l.resolution === 'refund' ? money(l.amount, currency) : '—'}</span>
              </div>
            ))}
            {quote.fees.map((f) => (
              <div key={f.label} className="bp-row fee">
                <span>{f.label}</span>
                <span>−{money(f.amount, currency)}</span>
              </div>
            ))}
            <div className="bp-total">
              {quote.refund > 0 && (
                <div>
                  <span>{record.settled ? 'Refunded' : 'Refund'}</span>
                  <strong>{money(quote.refund, currency)}</strong>
                </div>
              )}
              {quote.charge > 0 && (
                <div>
                  <span>Charged</span>
                  <strong>{money(quote.charge, currency)}</strong>
                </div>
              )}
            </div>
            <span className={`bp-status ${record.settled ? 'received' : 'awaiting_parcel'}`}>{record.settled ? 'Settled' : 'Not settled yet'}</span>
          </div>

          <a className="bp-card bp-shop-card" href={store.url} target="_blank" rel="noreferrer">
            <Icon name="bag" />
            <span>
              <strong>Find your next favourite</strong>
              <small>Keep shopping at {store.brand.name}.</small>
            </span>
            <span className="bp-shop-go">Shop now ↗</span>
          </a>

          <div className="bp-card bp-sim">
            <div className="bp-sim-head">
              <h3>Carrier simulator</h3>
              <span>Demo</span>
            </div>
            <p className="bp-muted small">Act as the carrier to move this parcel along and watch the money settle.</p>
            {next ? (
              <button className="bp-sim-button" disabled={moving} onClick={advance}>
                {moving ? 'Updating…' : next.action}
              </button>
            ) : (
              <p className="bp-good small">The parcel has arrived.</p>
            )}
          </div>
        </aside>
      </div>
    </BrandShell>
  );
};
