import type { Rule, Store } from '@shared/types';
import { label, money } from '../lib/format';

const effectText = (rule: Rule, currency: string) =>
  ({
    deny: 'Not returnable',
    exchange_only: 'Exchange only',
    fee: `${money(rule.fee ?? 0, currency)} per ${rule.feePer ?? 'return'}`,
    window: `${rule.windowDays} days`,
  })[rule.effect];

export const PolicyPanel = ({ store, version, onPublish }: { store: Store; version: number; onPublish: () => void }) => {
  const current = store.versions.find((v) => v.number === version);
  if (!current) return <div className="empty">The agent is drafting your first policy…</div>;
  const { policy, proof } = current;
  const live = store.publishedVersion === current.number;

  return (
    <div className="panel-body">
      <div className="panel-head">
        <div>
          <h3>Version {current.number}</h3>
          <span className={`badge ${live ? 'green' : 'grey'}`}>{live ? 'Live' : 'Draft'}</span>
          {proof && <span className={`badge ${proof.failed ? 'red' : 'green'}`}>{proof.failed ? `${proof.failed} failing` : `All ${proof.passed} checks pass`}</span>}
        </div>
        {!live && (
          <button className="primary" disabled={!proof || proof.failed > 0} onClick={onPublish}>
            Publish v{current.number}
          </button>
        )}
      </div>
      <ul className="plain">{policy.summary.map((line, i) => <li key={i}>{line}</li>)}</ul>
      <div className="facts">
        <div><span>Window</span>{policy.windowDays} days</div>
        <div><span>Options</span>{policy.resolutions.map(label).join(', ')}</div>
        <div><span>Money moves</span>{label(policy.refundOn)}</div>
      </div>
      {policy.rules.length > 0 && <h4>Rules</h4>}
      {policy.rules.map((rule) => (
        <div key={rule.id} className="rule">
          <span>{rule.description}</span>
          <span className="chip">{effectText(rule, store.currency)}</span>
        </div>
      ))}
    </div>
  );
};
