import { useState } from 'react';
import { scenarioItems, type Outcome, type ProofReport, type Scenario, type ScenarioItem, type ScenarioResult } from '@shared/types';
import { label, money } from '../lib/format';
import { Collapse } from './AgentBlocks';

const describe = (o: Outcome, currency: string) =>
  !o.eligible
    ? 'Return refused'
    : [o.refund ? `Refund ${money(o.refund, currency)}` : null, o.charge ? `Charge ${money(o.charge, currency)}` : null].filter(Boolean).join(' · ') ||
      'Accepted, no money moves';

const itemText = (item: ScenarioItem, currency: string) =>
  `${item.quantity > 1 ? `${item.quantity} × ` : ''}${item.title} (${money(item.price, currency)}${item.quantity > 1 ? ' each' : ''}${item.onSale ? ', on sale' : ''})`;

const asksFor = (item: ScenarioItem) => (item.resolution === 'refund' ? 'a refund' : 'an exchange');

/** The test as one plain sentence: who returns what, when, and what they ask for. */
const scenarioSentence = (s: Scenario, currency: string) => {
  const who = s.customerTags.length ? `A ${s.customerTags.join(' & ')} shopper` : 'A shopper with no membership';
  const day = `${s.daysSinceDelivery} ${s.daysSinceDelivery === 1 ? 'day' : 'days'} after delivery`;
  const items = scenarioItems(s);
  if (items.length === 1) {
    const [item] = items;
    return `${who} returns ${itemText(item, currency)} ${day} and asks for ${asksFor(item)}. Reason: ${label(item.reason).toLowerCase()}.`;
  }
  return `${who} returns ${items.length} items ${day}: ${items.map((item) => `${itemText(item, currency)} for ${asksFor(item)}`).join('; ')}.`;
};

interface Numbered extends ScenarioResult {
  n: number;
}

const TestRow = ({ result, currency }: { result: Numbered; currency: string }) => {
  const { scenario, actual, passed, origin, n } = result;
  const [open, setOpen] = useState(!passed);

  return (
    <div className={`test ${passed ? '' : 'fail'}`}>
      <button type="button" className="test-head" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className={`check-mark ${passed ? 'pass' : 'fail'}`}>{passed ? '✓' : '✕'}</span>
        <span className="test-n">Test {n}</span>
        <span className="test-title">{scenario.title}</span>
        {origin !== 'kept' && <span className={`pill ${origin === 'new' ? 'blue' : 'amber'}`}>{origin === 'new' ? 'New' : 'Changed'}</span>}
        <span className="test-outcome">{describe(actual, currency)}</span>
        <svg viewBox="0 0 24 24" className="chev" style={{ transform: open ? 'rotate(180deg)' : 'none' }} aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <Collapse open={open}>
        <div className="test-body">
          <div className="test-section">
            <span className="test-label">Scenario</span>
            <p>{scenarioSentence(scenario, currency)}</p>
          </div>
          <div className="test-section">
            <span className="test-label">Result</span>
            <div className="test-compare">
              <div>
                <span>You expect</span>
                <strong>{describe(scenario.expect, currency)}</strong>
              </div>
              <span className={`test-vs ${passed ? 'pass' : 'fail'}`} aria-label={passed ? 'matches' : 'does not match'}>
                {passed ? '=' : '≠'}
              </span>
              <div className={passed ? 'pass' : 'bad'}>
                <span>Portal gives</span>
                <strong>{describe(actual, currency)}</strong>
              </div>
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

  // Tests grouped under the merchant sentence they check; groups with a failure first.
  const numbered: Numbered[] = proof.results.map((r, i) => ({ ...r, n: i + 1 }));
  const groups = [...numbered.reduce((map, r) => map.set(r.scenario.merchantQuote, [...(map.get(r.scenario.merchantQuote) ?? []), r]), new Map<string, Numbered[]>())]
    .map(([quote, tests]) => ({ quote, tests, failed: tests.filter((t) => !t.passed).length }))
    .sort((a, b) => b.failed - a.failed);

  return (
    <div className="pane">
      <header className="proof-hero">
        <div className="proof-score">
          <strong className={proof.failed ? 'bad' : 'good'}>{proof.passed}</strong>
          <span>of {total} tests pass</span>
        </div>
        <div className={`proof-bar ${proof.failed ? 'bad' : ''}`}>
          <i style={{ width: `${percent}%` }} />
        </div>
        <p>
          An independent verifier read only your messages, never the policy, and wrote these test returns from them. Each one ran through the
          money engine; a test passes when the portal gives exactly what your words mean, to the cent.
        </p>
        <div className="proof-stats">
          <span>
            <b>{groups.length}</b> {groups.length === 1 ? 'thing you said' : 'things you said'}
          </span>
          <span>
            <b>{kept.filter((r) => r.passed).length}</b>/{kept.length} earlier tests still pass
          </span>
          <span>
            <b>{changed}</b> new or changed
          </span>
          <span className={proof.failed ? 'bad' : ''}>
            <b>{proof.failed}</b> failing
          </span>
        </div>
      </header>

      {groups.map((group) => (
        <section key={group.quote} className={`test-group ${group.failed ? 'has-fail' : ''}`}>
          <div className="test-group-head">
            <span className="test-label">From what you said</span>
            <blockquote>“{group.quote}”</blockquote>
            <span className={`test-group-count ${group.failed ? 'bad' : ''}`}>
              {group.tests.length} {group.tests.length === 1 ? 'test' : 'tests'} · {group.failed ? `${group.failed} failing` : 'all pass'}
            </span>
          </div>
          <div className="test-list">
            {group.tests.map((result) => (
              <TestRow key={result.scenario.id} result={result} currency={currency} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
