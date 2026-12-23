import type { Condition, Rule, Store } from '@shared/types';
import { label, money, time } from '../lib/format';

const FIELD_LABELS: Record<Condition['field'], string> = {
  'customer.tags': 'customer tag',
  'item.onSale': 'on sale',
  'item.productType': 'product type',
  'item.price': 'item price',
  'order.daysSinceDelivery': 'days since delivery',
  'request.resolution': 'asks for',
  'request.reason': 'reason',
};

const OP_LABELS: Record<Condition['op'], string> = {
  eq: 'is',
  neq: 'is not',
  gt: 'over',
  lt: 'under',
  includes: 'is',
  excludes: 'is not',
};

const conditionText = (c: Condition) =>
  c.field === 'item.onSale' ? (c.value === 'true' ? 'item on sale' : 'item full price') : `${FIELD_LABELS[c.field]} ${OP_LABELS[c.op]} ${label(c.value)}`;

const EFFECTS: Record<Rule['effect'], { tone: string; text: (rule: Rule, currency: string) => string }> = {
  deny: { tone: 'red', text: () => 'Not returnable' },
  exchange_only: { tone: 'amber', text: () => 'Exchange only' },
  fee: {
    tone: 'blue',
    text: (rule, currency) =>
      rule.feeType === 'percent'
        ? `${rule.fee ?? 0}% of ${rule.feePer === 'item' ? 'each item' : 'the return'}`
        : `${money(rule.fee ?? 0, currency)} per ${rule.feePer ?? 'return'}`,
  },
  window: { tone: 'green', text: (rule) => `${rule.windowDays} days` },
};

const WHEN: Record<string, string> = {
  on_request: 'As soon as it is requested',
  carrier_scan: 'At the carrier scan',
  warehouse_delivery: 'When it reaches the warehouse',
};

export const PolicyPanel = ({ store, version, onPublish }: { store: Store; version: number; onPublish: () => void }) => {
  const current = store.versions.find((v) => v.number === version);
  if (!current) {
    return (
      <div className="pane-empty">
        <span className="pane-empty-dot" />
        The agent is drafting your first policy…
      </div>
    );
  }

  const { policy, proof } = current;
  const live = store.publishedVersion === current.number;
  const total = proof ? proof.results.length : 0;

  return (
    <div className="pane">
      <header className="pane-head">
        <div>
          <div className="pane-title">
            <h2>Version {current.number}</h2>
            <span className={`pill ${live ? 'green' : 'grey'}`}>{live ? 'Live' : 'Draft'}</span>
          </div>
          <p className="pane-sub">
            Saved {time(current.createdAt)}
            <span className="sep">·</span>
            {proof ? (
              <span className={proof.failed ? 'bad' : 'good'}>{proof.failed ? `${proof.failed} of ${total} tests failing` : `All ${total} tests pass`}</span>
            ) : (
              'Not proved yet'
            )}
          </p>
        </div>
        {live ? (
          <a className="btn-outline" href={`/s/${store.slug}`} target="_blank" rel="noreferrer">
            View in portal ↗
          </a>
        ) : (
          <button className="btn-primary" disabled={!proof || proof.failed > 0} onClick={onPublish}>
            Publish v{current.number}
          </button>
        )}
      </header>

      <section className="pane-section">
        <div className="pane-section-head">
          <h3>The basics</h3>
          <p>Applies to every return unless a rule below says otherwise.</p>
        </div>
        <div className="stat-row">
          <div className="stat-tile">
            <span>Return window</span>
            <strong>
              {policy.windowDays}
              <small> days from delivery</small>
            </strong>
          </div>
          <div className="stat-tile">
            <span>Shoppers can choose</span>
            <div className="stat-chips">
              {policy.resolutions.map((r) => (
                <em key={r}>{label(r)}</em>
              ))}
            </div>
          </div>
          <div className="stat-tile">
            <span>Money moves</span>
            <strong className="small">{WHEN[policy.refundOn] ?? label(policy.refundOn)}</strong>
          </div>
        </div>
      </section>

      <section className="pane-section">
        <div className="pane-section-head">
          <h3>
            Rules <span className="count">{policy.rules.length}</span>
          </h3>
          <p>Checked for each item returned. When several windows match, the longest wins; matching fees add up.</p>
        </div>
        <div className="card-block flush">
          {policy.rules.length === 0 ? (
            <p className="card-block-empty">No special rules. The basics above apply to everything.</p>
          ) : (
            policy.rules.map((rule, index) => {
              const effect = EFFECTS[rule.effect];
              return (
                <div key={rule.id} className="rule-row">
                  <span className={`rule-bar ${effect.tone}`} />
                  <div className="rule-main">
                    <span className="rule-n">Rule {index + 1}</span>
                    <p>{rule.description}</p>
                    <div className="rule-when">
                      <span>Applies when</span>
                      {rule.when.length ? rule.when.map((c, i) => <code key={i}>{conditionText(c)}</code>) : <code>everyone</code>}
                    </div>
                  </div>
                  <div className="rule-then">
                    <span>Then</span>
                    <span className={`pill ${effect.tone}`}>{effect.text(rule, store.currency)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="pane-section">
        <div className="pane-section-head">
          <h3>What shoppers read</h3>
          <p>Shown on your returns portal, in your brand.</p>
        </div>
        <div className="card-block">
          <ul className="checklist">
            {policy.summary.map((line, i) => (
              <li key={i}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6.5 12.5l3.5 3.5 7.5-8" />
                </svg>
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
