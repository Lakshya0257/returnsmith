import { useState } from 'react';
import type { Outcome, ProofReport, ScenarioResult } from '@shared/types';
import { label, money } from '../lib/format';
import { Collapse } from './AgentBlocks';

const describe = (o: Outcome, currency: string) =>
  !o.eligible
    ? 'Refused'
    : [o.refund ? `Refund ${money(o.refund, currency)}` : null, o.charge ? `Charge ${money(o.charge, currency)}` : null].filter(Boolean).join(' · ') ||
      'No money moves';

const ScenarioRow = ({ result, currency }: { result: ScenarioResult; currency: string }) => {
  const { scenario, actual, passed, origin } = result;
  const [open, setOpen] = useState(!passed);
  const { item } = scenario;

  return (
    <div className={`check-row ${passed ? '' : 'fail'}`}>
      <button type="button" className="check-head" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className={`check-mark ${passed ? 'pass' : 'fail'}`}>{passed ? '✓' : '✕'}</span>
        <span className="check-title">{scenario.title}</span>
        {origin !== 'kept' && <span className={`pill ${origin === 'new' ? 'blue' : 'amber'}`}>{origin}</span>}
        <span className="check-got">{describe(actual, currency)}</span>
        <svg viewBox="0 0 24 24" className="chev" style={{ transform: open ? 'rotate(180deg)' : 'none' }} aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <Collapse open={open}>
        <div className="check-body">
          <blockquote>“{scenario.merchantQuote}”</blockquote>
          <div className="check-facts">
            <code>{scenario.customerTags.length ? scenario.customerTags.join(', ') : 'no tags'}</code>
            <code>
              {item.title} · {money(item.price, currency)}
              {item.quantity > 1 ? ` × ${item.quantity}` : ''}
            </code>
            {item.onSale && <code>on sale</code>}
            <code>day {scenario.daysSinceDelivery}</code>
            <code>{label(scenario.resolution)}</code>
            <code>{label(scenario.reason)}</code>
          </div>
          <div className="check-compare">
            <div>
              <span>Merchant expects</span>
              <strong>{describe(scenario.expect, currency)}</strong>
            </div>
            <div className={passed ? '' : 'bad'}>
              <span>Engine returned</span>
              <strong>{describe(actual, currency)}</strong>
            </div>
          </div>
        </div>
      </Collapse>
    </div>
  );
};

export const ProofPanel = ({ proof, currency }: { proof: ProofReport | null; currency: string }) => {
  if (!proof) {
    return (
      <div className="pane-empty">
        <span className="pane-empty-dot" />
        No proof yet for this version.
      </div>
    );
  }

  const total = proof.results.length;
  const kept = proof.results.filter((r) => r.origin === 'kept');
  const changed = total - kept.length;
  const percent = total ? Math.round((proof.passed / total) * 100) : 0;
  const ordered = [...proof.results].sort((a, b) => Number(a.passed) - Number(b.passed));

  return (
    <div className="pane">
      <header className="proof-hero">
        <div className="proof-score">
          <strong className={proof.failed ? 'bad' : 'good'}>{proof.passed}</strong>
          <span>of {total} checks pass</span>
        </div>
        <div className={`proof-bar ${proof.failed ? 'bad' : ''}`}>
          <i style={{ width: `${percent}%` }} />
        </div>
        <p>An independent verifier wrote these test returns from your own words, without seeing the policy. Each one ran through the money engine.</p>
        <div className="proof-stats">
          <span>
            <b>{kept.filter((r) => r.passed).length}</b>/{kept.length} earlier checks still pass
          </span>
          <span>
            <b>{changed}</b> new or changed
          </span>
          <span className={proof.failed ? 'bad' : ''}>
            <b>{proof.failed}</b> failing
          </span>
        </div>
      </header>

      <section className="card-block flush">
        {ordered.map((result) => (
          <ScenarioRow key={result.scenario.id} result={result} currency={currency} />
        ))}
      </section>
    </div>
  );
};
