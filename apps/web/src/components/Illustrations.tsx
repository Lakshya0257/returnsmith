import { useEffect, useState } from 'react';

// Landing page illustrations. They are built from real UI pieces rather than
// clip-art, and animate with CSS. Everything holds still for people who ask
// their system for reduced motion.

const useReducedMotion = () => {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setReduced(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return reduced;
};

/* ------------------------------------------------------------------ */
/* Words to receipt: the centrepiece for "What it does"                */
/* ------------------------------------------------------------------ */

// Each phrase the merchant wrote, and the receipt line it turns into.
const PHRASES = [
  { tone: 't1', phrase: 'free for members', line: 'Member return fee', value: '$0.00' },
  { tone: 't2', phrase: '$5 for everyone else', line: 'Return fee, non-member', value: '−$5.00' },
  { tone: 't3', phrase: '30 days', line: 'Return window', value: '30 days' },
  { tone: 't4', phrase: 'sale items are exchange only', line: 'Sale item', value: 'Exchange' },
];

export const TranslateIllo = () => {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(reduced ? -1 : 0);

  useEffect(() => {
    if (reduced) {
      setActive(-1);
      return;
    }
    const id = window.setInterval(() => setActive((i) => (i + 1) % PHRASES.length), 1800);
    return () => window.clearInterval(id);
  }, [reduced]);

  const mark = (i: number) => (
    <mark className={`${PHRASES[i].tone} ${active === i ? 'on' : ''}`}>{PHRASES[i].phrase}</mark>
  );

  return (
    <div className="translate" role="img" aria-label="Each phrase of the merchant's sentence becomes a line on the return receipt">
      <div className="translate-words">
        <span className="translate-label">What you wrote</span>
        <p>
          Returns are {mark(0)} and {mark(1)}. You get {mark(2)} from delivery, and {mark(3)}.
        </p>
      </div>

      <div className="translate-arrow" aria-hidden="true">
        <svg viewBox="0 0 48 24">
          <path d="M2 12h40M34 4l8 8-8 8" />
        </svg>
      </div>

      <div className="receipt">
        <div className="receipt-head">
          <span className="receipt-title">Return receipt</span>
          <span className="mono">#1003</span>
        </div>
        <div className="receipt-item">
          <span>Wool throw blanket</span>
          <span className="mono">$258.00</span>
        </div>
        {PHRASES.map((p, i) => (
          <div key={p.line} className={`receipt-line ${p.tone} ${active === i ? 'on' : ''}`}>
            <span>
              <i />
              {p.line}
            </span>
            <span className="mono">{p.value}</span>
          </div>
        ))}
        <div className="receipt-total">
          <span>Refund, paid on carrier scan</span>
          <strong className="mono">$253.00</strong>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Step mock-ups for "How it works"                                   */
/* ------------------------------------------------------------------ */

const Window = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mock-window">
    <div className="mock-chrome">
      <i />
      <i />
      <i />
      <span>{title}</span>
    </div>
    <div className="mock-body">{children}</div>
  </div>
);

const MESSAGE = 'Free returns for members, $5 for everyone else. 30 days. Sale items are exchange only.';

export const DescribeMock = () => {
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(reduced ? MESSAGE.length : 0);

  useEffect(() => {
    if (reduced) {
      setTyped(MESSAGE.length);
      return;
    }
    const id = window.setInterval(() => setTyped((n) => (n >= MESSAGE.length + 45 ? 0 : n + 1)), 42);
    return () => window.clearInterval(id);
  }, [reduced]);

  const done = typed >= MESSAGE.length;
  return (
    <Window title="returnsmith · new portal">
      <div className="mock-field">
        <span className="mono muted">https://</span>maple-and-moss.com
        <span className="mock-found">248 products</span>
      </div>
      <div className={`mock-bubble ${done ? 'done' : ''}`}>
        {MESSAGE.slice(0, Math.min(typed, MESSAGE.length))}
        {!done && <span className="caret" />}
      </div>
      <div className="mock-send">
        <span className="mono muted">⌘ ↵</span>
        <span className={`mock-button ${done ? 'ready' : ''}`}>Build my returns portal</span>
      </div>
    </Window>
  );
};

const RULES = [
  ['Return window', '30 days'],
  ['Members', '60 days · free'],
  ['Everyone else', '$5.00 per return'],
  ['Sale items', 'Exchange only'],
  ['Refund released', 'Carrier scan'],
];

export const BuildMock = () => (
  <Window title="policy · v2">
    <div className="mock-tool">
      <span className="tick small">✓</span>
      <span className="mono">save_policy</span>
      <span className="muted">Saved as version 2</span>
    </div>
    <div className="mock-rules">
      {RULES.map(([label, value], i) => (
        <div key={label} className="mock-rule" style={{ animationDelay: `${i * 0.5}s` }}>
          <span>{label}</span>
          <b>{value}</b>
        </div>
      ))}
    </div>
  </Window>
);

const CHECKS = [
  ['Member refund on day 30', '$59.00'],
  ['Non-member refund, fee deducted', '$54.00'],
  ['Return on day 31', 'Refused'],
  ['Sale item, asked for refund', 'Exchange'],
  ['Member return on day 45', '$59.00'],
];

export const ProveMock = () => (
  <Window title="proof · written from your words">
    <div className="mock-proof-head">
      <span>
        <b className="count">12</b>
        <span className="muted"> / 12 pass</span>
      </span>
      <span className="mock-bar">
        <i />
      </span>
    </div>
    <div className="mock-checks">
      {CHECKS.map(([title, outcome], i) => (
        <div key={title} className="mock-check" style={{ animationDelay: `${0.3 + i * 0.55}s` }}>
          <span className="tick small" style={{ animationDelay: `${0.3 + i * 0.55}s` }}>
            ✓
          </span>
          <span className="mock-check-title">{title}</span>
          <span className="mono">{outcome}</span>
        </div>
      ))}
    </div>
  </Window>
);

export const ReturnMock = () => (
  <Window title="return #1003 · non-member">
    <div className="mock-track">
      <div className="track-line">
        <i className="track-fill" />
      </div>
      {['Requested', 'Carrier scan', 'Warehouse'].map((label, i) => (
        <div key={label} className={`track-stop s${i}`}>
          <span className="track-node" />
          <span className="track-label">{label}</span>
        </div>
      ))}
      <span className="parcel" />
    </div>
    <div className="mock-receipt">
      <div>
        <span>Wool throw blanket · refund</span>
        <span className="mono">$258.00</span>
      </div>
      <div>
        <span>Return fee</span>
        <span className="mono">−$5.00</span>
      </div>
    </div>
    <div className="mock-toast">
      <span className="tick small">✓</span>
      Refund released <b className="mono">$253.00</b>
    </div>
  </Window>
);

/* ------------------------------------------------------------------ */
/* Feature icons                                                       */
/* ------------------------------------------------------------------ */

const icon = (path: React.ReactNode) => (
  <svg viewBox="0 0 24 24" className="feature-icon" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {path}
    </g>
  </svg>
);

export const StoreIcon = () => icon(<><path d="M5 9h14l-1.2 10H6.2z" /><path d="M9 9V7.5a3 3 0 0 1 6 0V9" /></>);
export const RulesIcon = () => icon(<><path d="M7 7h10M7 12h10M7 17h6" /></>);
export const CheckIcon = () => icon(<><circle cx="12" cy="12" r="8" /><path d="M8.5 12.2l2.4 2.4 4.6-5" /></>);
export const PortalIcon = () => icon(<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 9h16M8 13h5" /></>);
