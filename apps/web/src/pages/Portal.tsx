import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { REASONS, type Policy, type PortalOrder, type Reason, type Resolution, type ReturnLineRequest, type ReturnQuote } from '@shared/types';
import { api, type PortalData } from '../api/client';
import { BrandShell } from '../components/BrandShell';
import { daysSince, label, money, sized } from '../lib/format';

const WHEN: Record<string, string> = {
  on_request: 'as soon as you submit',
  carrier_scan: 'when the carrier scans your parcel',
  warehouse_delivery: 'when your parcel reaches us',
};

const SHORT_WHEN: Record<string, string> = {
  on_request: 'Refund on request',
  carrier_scan: 'Refund at carrier scan',
  warehouse_delivery: 'Refund on arrival',
};

const isBlocked = (reason: string | null) => !!reason && !reason.includes('only be exchanged');

const returnable = (order: PortalOrder) =>
  order.lines.some((line) => {
    const option = order.options[line.id];
    return option && option.remaining > 0 && option.allowed.length > 0 && !isBlocked(option.blockedReason);
  });

const Facts = ({ policy }: { policy: Policy }) => (
  <ul className="bp-facts">
    <li>
      <Icon name="calendar" />
      {policy.windowDays}-day returns
    </li>
    <li>
      <Icon name="swap" />
      {policy.resolutions.length > 1 ? 'Refund or exchange' : `${label(policy.resolutions[0] ?? 'refund')} only`}
    </li>
    <li>
      <Icon name="truck" />
      {SHORT_WHEN[policy.refundOn] ?? label(policy.refundOn)}
    </li>
  </ul>
);

export const Icon = ({ name }: { name: 'calendar' | 'swap' | 'truck' | 'check' | 'arrow' | 'bag' }) => {
  const paths = {
    calendar: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </>
    ),
    swap: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
    truck: (
      <>
        <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
        <circle cx="7" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </>
    ),
    check: <path d="M6 12.5l4 4 8-9" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    bag: (
      <>
        <path d="M5 8h14l-1.2 12H6.2z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className="bp-icon" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {paths[name]}
      </g>
    </svg>
  );
};

export const Portal = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<PortalData | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, ReturnLineRequest>>({});
  const [quote, setQuote] = useState<ReturnQuote | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
  const { store, policy } = data;
  const order = data.orders.find((o) => o.id === orderId);

  const open = (id: string) => {
    setOrderId(id);
    setSelected({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggle = (lineId: string, allowed: Resolution[]) =>
    setSelected(({ [lineId]: existing, ...rest }) =>
      existing ? rest : { ...rest, [lineId]: { lineId, quantity: 1, resolution: allowed[0], reason: 'changed_mind' } },
    );

  const change = (lineId: string, patch: Partial<ReturnLineRequest>) => setSelected((s) => ({ ...s, [lineId]: { ...s[lineId], ...patch } }));

  const submit = async () => {
    setSubmitting(true);
    try {
      const record = await api.createReturn(orderId!, lines);
      navigate(`/s/${slug}/returns/${record.id}`);
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <BrandShell brand={store.brand} slug={slug} storeUrl={store.url} notice={data.preview ? 'Preview: this returns policy is not published yet.' : null}>
      {error && (
        <div className="bp-wrap">
          <div className="bp-error" onClick={() => setError('')}>
            {error}
          </div>
        </div>
      )}

      {!order ? (
        <>
          <section className="bp-hero">
            <div className="bp-wrap">
              <span className="bp-eyebrow">{store.brand.name}</span>
              <h1>Returns &amp; exchanges</h1>
              <p>Pick the order you want to send back. We’ll show you exactly what you get before you submit.</p>
              {policy && <Facts policy={policy} />}
            </div>
          </section>

          <div className="bp-wrap bp-grid">
            <section>
              <div className="bp-section-head">
                <h2>Your orders</h2>
                <span>Demo orders built from {store.brand.name}’s real catalogue</span>
              </div>
              <div className="bp-orders">
                {data.orders.map((o) => {
                  const canReturn = returnable(o);
                  return (
                    <button key={o.id} type="button" className={`bp-order ${canReturn ? '' : 'muted'}`} onClick={() => open(o.id)}>
                      <span className="bp-thumbs">
                        {o.lines.slice(0, 3).map((l) =>
                          l.imageUrl ? <img key={l.id} src={sized(l.imageUrl, 56)} alt="" loading="lazy" /> : <span key={l.id} className="bp-thumb-empty" />,
                        )}
                      </span>
                      <span className="bp-order-main">
                        <span className="bp-order-top">
                          <strong>Order {o.name}</strong>
                          {o.customer.tags.map((t) => (
                            <span key={t} className="bp-tag">
                              {t}
                            </span>
                          ))}
                        </span>
                        <span className="bp-order-meta">
                          {o.customer.name} · {o.lines.length} {o.lines.length === 1 ? 'item' : 'items'} · delivered {daysSince(o.deliveredAt)} days ago
                        </span>
                        <span className="bp-order-items">{o.lines.map((l) => l.title).join(', ')}</span>
                      </span>
                      <span className={`bp-order-cta ${canReturn ? '' : 'off'}`}>
                        {canReturn ? (
                          <>
                            Start a return <Icon name="arrow" />
                          </>
                        ) : (
                          'Not returnable'
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <aside className="bp-side">
              {policy && (
                <div className="bp-card">
                  <h3>Our returns policy</h3>
                  <ul className="bp-checks">
                    {policy.summary.map((s, i) => (
                      <li key={i}>
                        <Icon name="check" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.returns.length > 0 && (
                <div className="bp-card">
                  <h3>Your returns</h3>
                  <div className="bp-returns">
                    {data.returns.map((r) => (
                      <Link key={r.id} to={`/s/${slug}/returns/${r.id}`} className="bp-return-link">
                        <span>
                          <strong>{r.orderName}</strong>
                          <small>{r.quote.refund ? `Refund ${money(r.quote.refund, r.currency)}` : 'Exchange'}</small>
                        </span>
                        <span className={`bp-status ${r.status}`}>{label(r.status)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <a className="bp-card bp-shop-card" href={store.url} target="_blank" rel="noreferrer">
                <Icon name="bag" />
                <span>
                  <strong>Still shopping?</strong>
                  <small>New arrivals and favourites at {store.brand.name}.</small>
                </span>
                <span className="bp-shop-go">Shop now ↗</span>
              </a>
            </aside>
          </div>
        </>
      ) : (
        <div className="bp-wrap bp-grid wide bp-flow">
          <section>
            <button className="bp-back" onClick={() => setOrderId(null)}>
              ← All orders
            </button>
            <h1 className="bp-title">Order {order.name}</h1>
            <p className="bp-sub">
              {order.customer.name} · delivered {daysSince(order.deliveredAt)} days ago · select the items to send back
            </p>

            <div className="bp-lines">
              {order.lines.map((line) => {
                const option = order.options[line.id];
                const chosen = selected[line.id];
                const blocked = isBlocked(option.blockedReason) || option.allowed.length === 0;
                return (
                  <div key={line.id} className={`bp-line ${chosen ? 'selected' : ''} ${blocked ? 'blocked' : ''}`}>
                    <label className="bp-line-main">
                      <input type="checkbox" disabled={blocked} checked={!!chosen} onChange={() => toggle(line.id, option.allowed)} />
                      {line.imageUrl ? <img src={sized(line.imageUrl, 72)} alt="" /> : <span className="bp-thumb-empty big" />}
                      <span className="bp-line-text">
                        <strong>{line.title}</strong>
                        <span>
                          Paid {money(line.paid, order.currency)}
                          {line.onSale && <em className="bp-sale">Sale</em>}
                        </span>
                        {option.blockedReason && <span className={blocked ? 'bp-why' : 'bp-why soft'}>{option.blockedReason}</span>}
                      </span>
                    </label>
                    {line.productUrl && (
                      <a className="bp-line-link" href={line.productUrl} target="_blank" rel="noreferrer">
                        View product ↗
                      </a>
                    )}
                    {chosen && (
                      <div className="bp-line-options">
                        <div className="bp-seg" role="radiogroup" aria-label="What would you like?">
                          {option.allowed.map((r) => (
                            <button key={r} type="button" role="radio" aria-checked={chosen.resolution === r} className={chosen.resolution === r ? 'on' : ''} onClick={() => change(line.id, { resolution: r })}>
                              {label(r)}
                            </button>
                          ))}
                        </div>
                        <select value={chosen.reason} onChange={(e) => change(line.id, { reason: e.target.value as Reason })} aria-label="Reason">
                          {REASONS.map((r) => (
                            <option key={r} value={r}>
                              {label(r)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="bp-card bp-summary">
            <h3>Return summary</h3>
            {!quote ? (
              <p className="bp-muted">Select the items you want to send back. You’ll see your refund here before you submit.</p>
            ) : (
              <>
                {quote.lines.map((l) => (
                  <div key={l.lineId} className="bp-row">
                    <span>
                      {l.title}
                      <small>{label(l.resolution)}</small>
                    </span>
                    <span>{l.resolution === 'refund' ? money(l.amount, order.currency) : '—'}</span>
                  </div>
                ))}
                {quote.fees.map((f) => (
                  <div key={f.label} className="bp-row fee">
                    <span>{f.label}</span>
                    <span>−{money(f.amount, order.currency)}</span>
                  </div>
                ))}
                <div className="bp-total">
                  {quote.refund > 0 && (
                    <div>
                      <span>Refund</span>
                      <strong>{money(quote.refund, order.currency)}</strong>
                    </div>
                  )}
                  {quote.charge > 0 && (
                    <div>
                      <span>You pay</span>
                      <strong>{money(quote.charge, order.currency)}</strong>
                    </div>
                  )}
                  {!quote.refund && !quote.charge && (
                    <div>
                      <span>No money moves</span>
                      <strong>—</strong>
                    </div>
                  )}
                </div>
                <p className="bp-muted small">Settled {WHEN[quote.refundOn]}.</p>
                {!quote.eligible && <p className="bp-why">{quote.lines.map((l) => l.blockedReason).filter(Boolean).join(' ')}</p>}
                <button className="bp-button" disabled={!quote.eligible || submitting} onClick={submit}>
                  {submitting ? 'Submitting…' : 'Submit return'}
                </button>
              </>
            )}
          </aside>
        </div>
      )}
    </BrandShell>
  );
};
