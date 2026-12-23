import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { REASONS, type Reason, type Resolution, type ReturnLineRequest, type ReturnQuote } from '@shared/types';
import { api, type PortalData } from '../api/client';
import { BrandShell } from '../components/BrandShell';
import { daysSince, label, money } from '../lib/format';

const WHEN: Record<string, string> = {
  on_request: 'as soon as you submit',
  carrier_scan: 'when the carrier scans your parcel',
  warehouse_delivery: 'when your parcel reaches our warehouse',
};

export const Portal = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<PortalData | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, ReturnLineRequest>>({});
  const [quote, setQuote] = useState<ReturnQuote | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.portal(slug).then(setData).catch((e) => setError(e.message));
  }, [slug]);

  const lines = Object.values(selected);
  useEffect(() => {
    if (!orderId || !lines.length) {
      setQuote(null);
      return;
    }
    api.quote(orderId, lines).then(setQuote).catch((e) => setError(e.message));
  }, [orderId, JSON.stringify(lines)]);

  if (!data) return <div className="center muted">{error || 'Loading…'}</div>;
  const { store } = data;
  const order = data.orders.find((o) => o.id === orderId);

  const open = (id: string) => {
    setOrderId(id);
    setSelected({});
  };

  const toggle = (lineId: string, allowed: Resolution[]) =>
    setSelected(({ [lineId]: existing, ...rest }) =>
      existing ? rest : { ...rest, [lineId]: { lineId, quantity: 1, resolution: allowed[0], reason: 'changed_mind' } },
    );

  const change = (lineId: string, patch: Partial<ReturnLineRequest>) => setSelected((s) => ({ ...s, [lineId]: { ...s[lineId], ...patch } }));

  const submit = async () => {
    try {
      const record = await api.createReturn(orderId!, lines);
      navigate(`/s/${slug}/returns/${record.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <BrandShell brand={store.brand} slug={slug}>
      {data.preview && <div className="preview-banner">Preview: this policy is not published yet.</div>}
      {error && <div className="banner error" onClick={() => setError('')}>{error}</div>}

      {!order ? (
        <div className="portal-grid">
          <section className="portal-card">
            <h2>Start a return</h2>
            <p className="muted small">These orders are made up from {store.brand.name}'s real catalogue. Pick one to return it as that shopper.</p>
            {data.orders.map((o) => (
              <button key={o.id} className="demo-order" onClick={() => open(o.id)}>
                <div className="demo-order-top">
                  <strong>{o.name}</strong>
                  <span>{o.customer.name}</span>
                  {o.customer.tags.map((t) => <span key={t} className="tag">{t}</span>)}
                  <span className="muted">delivered {daysSince(o.deliveredAt)}d ago</span>
                </div>
                <div className="demo-order-items">
                  {o.lines.map((l) => <span key={l.id}>{l.title} {l.onSale && <em>sale</em>}</span>)}
                </div>
              </button>
            ))}
          </section>
          <section className="portal-card">
            {data.policy && (
              <>
                <h3>Our returns policy</h3>
                <ul className="plain">{data.policy.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </>
            )}
            {data.returns.length > 0 && <h4>Your returns</h4>}
            {data.returns.map((r) => (
              <Link key={r.id} to={`/s/${slug}/returns/${r.id}`} className="return-link">
                {r.orderName} · {label(r.status)}
              </Link>
            ))}
          </section>
        </div>
      ) : (
        <div className="portal-grid wide">
          <section className="portal-card">
            <button className="link" onClick={() => setOrderId(null)}>← All orders</button>
            <h2>Order {order.name}</h2>
            <p className="muted">{order.customer.name} · delivered {daysSince(order.deliveredAt)} days ago</p>
            {order.lines.map((line) => {
              const option = order.options[line.id];
              const chosen = selected[line.id];
              const returnable = !option.blockedReason || option.allowed.length > 0;
              const blocked = option.blockedReason && !option.blockedReason.includes('only be exchanged');
              return (
                <div key={line.id} className={`line ${chosen ? 'selected' : ''} ${blocked || !returnable ? 'disabled' : ''}`}>
                  <label className="line-main">
                    <input type="checkbox" disabled={!!blocked} checked={!!chosen} onChange={() => toggle(line.id, option.allowed)} />
                    {line.imageUrl && <img src={line.imageUrl} alt="" />}
                    <div>
                      <strong>{line.title}</strong>
                      <div className="muted small">
                        Paid {money(line.paid, order.currency)} {line.onSale && <span className="tag">sale</span>}
                      </div>
                      {blocked && <div className="small warn">{option.blockedReason}</div>}
                    </div>
                  </label>
                  {chosen && (
                    <div className="line-options">
                      <div className="segmented">
                        {option.allowed.map((r) => (
                          <button key={r} className={chosen.resolution === r ? 'on' : ''} onClick={() => change(line.id, { resolution: r })}>{label(r)}</button>
                        ))}
                      </div>
                      <select value={chosen.reason} onChange={(e) => change(line.id, { reason: e.target.value as Reason })}>
                        {REASONS.map((r) => <option key={r} value={r}>{label(r)}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          <aside className="portal-card summary">
            <h3>Summary</h3>
            {!quote ? (
              <p className="muted">Select the items to send back.</p>
            ) : (
              <>
                {quote.lines.map((l) => (
                  <div key={l.lineId} className="row small"><span>{l.title} · {label(l.resolution)}</span><span>{l.resolution === 'refund' ? money(l.amount, order.currency) : '—'}</span></div>
                ))}
                {quote.fees.map((f) => (
                  <div key={f.label} className="row small"><span>{f.label}</span><span>−{money(f.amount, order.currency)}</span></div>
                ))}
                <div className="totals">
                  {quote.refund > 0 && <div><span>Refund</span><strong>{money(quote.refund, order.currency)}</strong></div>}
                  {quote.charge > 0 && <div><span>You pay</span><strong>{money(quote.charge, order.currency)}</strong></div>}
                  {!quote.refund && !quote.charge && <div><span>No money moves</span><strong>—</strong></div>}
                </div>
                <p className="small muted">Settled {WHEN[quote.refundOn]}.</p>
                {!quote.eligible && <p className="small warn">{quote.lines.map((l) => l.blockedReason).filter(Boolean).join(' ')}</p>}
                <button className="brand-button" disabled={!quote.eligible} onClick={submit}>Submit return</button>
              </>
            )}
          </aside>
        </div>
      )}
    </BrandShell>
  );
};
