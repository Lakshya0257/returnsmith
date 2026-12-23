import type { Outcome, ProofReport } from '@shared/types';
import { money } from '../lib/format';

const describe = (o: Outcome, currency: string) =>
  !o.eligible ? 'Refused' : [o.refund ? `Refund ${money(o.refund, currency)}` : null, o.charge ? `Charge ${money(o.charge, currency)}` : null].filter(Boolean).join(' · ') || 'No money moves';

export const ProofPanel = ({ proof, currency }: { proof: ProofReport | null; currency: string }) => {
  if (!proof) return <div className="empty">No proof yet for this version.</div>;
  const kept = proof.results.filter((r) => r.origin === 'kept');
  return (
    <div className="panel-body">
      <div className="proof-summary">
        <div className={`stat ${proof.failed ? 'red' : 'green'}`}><strong>{proof.passed}/{proof.results.length}</strong><span>checks pass</span></div>
        <div className="stat"><strong>{kept.filter((r) => r.passed).length}/{kept.length}</strong><span>earlier checks still pass</span></div>
        <div className="stat"><strong>{proof.results.filter((r) => r.origin !== 'kept').length}</strong><span>new or changed</span></div>
      </div>
      <p className="muted small">An independent verifier wrote these test returns from your own words without seeing the policy. Each runs through the money engine.</p>
      {proof.results.map(({ scenario, actual, passed, origin }) => (
        <div key={scenario.id} className={`scenario ${passed ? '' : 'fail'}`}>
          <div className="scenario-head">
            <span className={`mark ${passed ? 'pass' : 'fail'}`}>{passed ? '✓' : '✕'}</span>
            <strong>{scenario.title}</strong>
            <span className="badge grey">{origin}</span>
          </div>
          <blockquote>“{scenario.merchantQuote}”</blockquote>
          <div className="scenario-grid">
            <span>Expected</span><span>{describe(scenario.expect, currency)}</span>
            <span>Got</span><span>{describe(actual, currency)}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
