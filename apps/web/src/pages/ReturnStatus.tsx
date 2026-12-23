import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { CarrierEvent, ReturnRecord } from '@shared/types';
import { api, type PortalData } from '../api/client';
import { socket } from '../lib/socket';
import { BrandShell } from '../components/BrandShell';
import { label, money, time } from '../lib/format';

const NEXT: Partial<Record<ReturnRecord['status'], { event: CarrierEvent; action: string }>> = {
  awaiting_parcel: { event: 'carrier_scan', action: 'Scan the parcel' },
  in_transit: { event: 'warehouse_delivery', action: 'Deliver to the warehouse' },
};

export const ReturnStatus = () => {
  const { slug = '', id = '' } = useParams();
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [record, setRecord] = useState<ReturnRecord | null>(null);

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

  return (
    <BrandShell brand={portal.store.brand} slug={slug}>
      <div className="portal-grid wide">
        <section className="portal-card">
          <Link to={`/s/${slug}`} className="link">← All orders</Link>
          <h2>Return for {record.orderName}</h2>
          <p><span className="badge amber">{label(record.status)}</span> <span className={`badge ${record.settled ? 'green' : 'grey'}`}>{record.settled ? 'Settled' : 'Not settled yet'}</span></p>
          {quote.lines.map((l) => (
            <div key={l.lineId} className="row"><span>{l.title}</span><span className="tag">{label(l.resolution)}</span></div>
          ))}
          <h4>Timeline</h4>
          <ul className="timeline">
            {[...record.timeline].reverse().map((t, i) => <li key={i}><span>{t.label}</span><span className="muted small">{time(t.at)}</span></li>)}
          </ul>
        </section>

        <aside className="stack">
          <div className="portal-card">
            <h3>Money</h3>
            {quote.fees.map((f) => <div key={f.label} className="row small"><span>{f.label}</span><span>{money(f.amount, currency)}</span></div>)}
            <div className="totals">
              {quote.refund > 0 && <div><span>Refund</span><strong>{money(quote.refund, currency)}</strong></div>}
              {quote.charge > 0 && <div><span>Charged</span><strong>{money(quote.charge, currency)}</strong></div>}
            </div>
            <p className="small muted">Settles on: {label(quote.refundOn).toLowerCase()}.</p>
          </div>
          <div className="portal-card">
            <h3>Carrier simulator</h3>
            <p className="muted small">Act as the carrier to move this parcel along.</p>
            {next ? (
              <button className="sim-button" onClick={() => api.carrier(record.id, next.event).then(setRecord)}>{next.action}</button>
            ) : (
              <p className="small">The parcel has arrived.</p>
            )}
          </div>
        </aside>
      </div>
    </BrandShell>
  );
};
