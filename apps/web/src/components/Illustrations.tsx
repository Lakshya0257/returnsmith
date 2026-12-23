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

/* ------------------------------------------------------------------ */
/* Hero: one returns portal, re-styled for three made-up stores        */
/* ------------------------------------------------------------------ */

type Phrase = string | [text: string, tone: 't1' | 't2' | 't3' | 't4'];

interface MorphStore {
  name: string;
  logo: string;
  font: string;
  accent: string;
  surface: string;
  ink: string;
  sentence: Phrase[];
  shopper: string;
  item: string;
  amount: string;
  lines: Array<[string, string]>;
  totalLabel: string;
  total: string;
  when: string;
}

// Made-up stores; every total adds up from its own lines.
const MORPH: MorphStore[] = [
  {
    name: 'Maple & Moss',
    logo: 'Maple & Moss',
    font: 'Georgia, "Times New Roman", serif',
    accent: '#2f5d50',
    surface: '#eef3ee',
    ink: '#1d2b26',
    sentence: ['Returns are ', ['free for members', 't1'], ' and ', ['$5 for everyone else', 't2'], '.'],
    shopper: 'Non-member · delivered 12 days ago',
    item: 'Wool throw blanket',
    amount: '$120.00',
    lines: [['Return fee', '−$5.00']],
    totalLabel: 'Refund',
    total: '$115.00',
    when: 'Paid at the carrier scan',
  },
  {
    name: 'Northbound',
    logo: 'NORTHBOUND',
    font: '"Avenir Next", "Helvetica Neue", Arial, sans-serif',
    accent: '#1f3a68',
    surface: '#edf1f8',
    ink: '#121a2b',
    sentence: [['$4 per item', 't2'], ' returned, and ', ['refund once it reaches us', 't3'], '.'],
    shopper: 'Member · delivered 6 days ago',
    item: '2 × Merino trail socks',
    amount: '$36.00',
    lines: [['Return fee, 2 items', '−$8.00']],
    totalLabel: 'Refund',
    total: '$28.00',
    when: 'Paid when the parcel arrives',
  },
  {
    name: 'Sundry Goods',
    logo: 'sundry goods',
    font: '"Trebuchet MS", ui-rounded, "Segoe UI", sans-serif',
    accent: '#a8492a',
    surface: '#f8efe8',
    ink: '#2a1a12',
    sentence: [['60 days', 't3'], ' to return, and ', ['sale items are exchange only', 't4'], '.'],
    shopper: 'Guest · delivered 41 days ago',
    item: 'Linen apron · sale',
    amount: '$48.00',
    lines: [['Exchange for size M', '$0.00']],
    totalLabel: 'You pay',
    total: '$0.00',
    when: 'Ships at the carrier scan',
  },
];

const MORPH_MS = 4500;

export const PortalMorph = () => {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % MORPH.length), MORPH_MS);
    return () => window.clearInterval(id);
  }, [reduced, paused]);

  const store = MORPH[index];
  const style = { '--m-accent': store.accent, '--m-surface': store.surface, '--m-ink': store.ink, '--m-font': store.font } as React.CSSProperties;

  return (
    <div className="morph" style={style} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="morph-sentence" key={`s-${index}`}>
        <span className="translate-label">The merchant wrote</span>
        <p>
          {store.sentence.map((part, i) =>
            typeof part === 'string' ? part : (
              <mark key={i} className={part[1]}>
                {part[0]}
              </mark>
            ),
          )}
        </p>
      </div>

      <div className="morph-window" aria-label={`Returns portal styled for ${store.name}`}>
        <div className="mock-chrome">
          <i />
          <i />
          <i />
          <span>/s/{store.name.toLowerCase().replace(/[^a-z]+/g, '-')}</span>
        </div>
        <div className="morph-portal" key={`p-${index}`}>
          <div className="morph-brand">
            <strong>{store.logo}</strong>
            <span>Returns &amp; exchanges</span>
          </div>
          <div className="morph-body">
            <span className="morph-shopper">{store.shopper}</span>
            <div className="morph-item">
              <span className="morph-thumb" />
              <span>{store.item}</span>
              <span className="mono">{store.amount}</span>
            </div>
            {store.lines.map(([label, value]) => (
              <div key={label} className="morph-row">
                <span>{label}</span>
                <span className="mono">{value}</span>
              </div>
            ))}
            <div className="morph-total">
              <span>{store.totalLabel}</span>
              <strong className="mono">{store.total}</strong>
            </div>
            <span className="morph-when">{store.when}</span>
            <span className="morph-button">Submit return</span>
          </div>
        </div>
      </div>

      <div className="morph-switch" role="tablist" aria-label="Example stores">
        {MORPH.map((m, i) => (
          <button key={m.name} type="button" role="tab" aria-selected={i === index} className={i === index ? 'on' : ''} onClick={() => setIndex(i)}>
            <i style={{ background: m.accent }} />
            {m.name}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Capability minis for the bento grid                                 */
/* ------------------------------------------------------------------ */

export const CentsMini = () => (
  <div className="mini-receipt">
    <div>
      <span>Wool throw blanket</span>
      <span className="mono">$258.00</span>
    </div>
    <div>
      <span>
        <mark className="t2">Return fee</mark>
      </span>
      <span className="mono">−$5.00</span>
    </div>
    <div className="mini-total">
      <span>Refund</span>
      <strong className="mono">$253.00</strong>
    </div>
    <span className="mini-note mono">integer cents · 1.005 → 1.01</span>
  </div>
);

export const AskMini = () => (
  <div className="mini-ask">
    <span className="mini-ask-q">Charge the fee per item or per return?</span>
    <span className="mini-ask-opt on">
      Per item <kbd>1</kbd>
    </span>
    <span className="mini-ask-opt">
      Per return <kbd>2</kbd>
    </span>
  </div>
);

export const VersionsMini = () => (
  <div className="mini-versions">
    {[
      ['v3', 'Draft', '17/17'],
      ['v2', 'Live', '12/12'],
      ['v1', 'Roll back', '11/11'],
    ].map(([v, state, proof]) => (
      <div key={v} className={state === 'Live' ? 'live' : ''}>
        <strong className="mono">{v}</strong>
        <span className="mini-state">{state}</span>
        <span className="mono">{proof} ✓</span>
      </div>
    ))}
  </div>
);

export const BrandMini = () => (
  <div className="mini-brands">
    {MORPH.map((m) => (
      <div key={m.name} style={{ fontFamily: m.font }}>
        <span className="mini-aa" style={{ color: m.accent }}>
          Aa
        </span>
        <span className="mini-sw">
          <i style={{ background: m.accent }} />
          <i style={{ background: m.surface }} />
          <i style={{ background: m.ink }} />
        </span>
      </div>
    ))}
  </div>
);
