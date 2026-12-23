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
/* Engine: the layered centrepiece for "What it does"                  */
/* ------------------------------------------------------------------ */

// Coordinates are in a 1040×460 frame; chips and lines share it.
const CENTER = { x: 520, y: 232 };
const LINKS = [
  { id: 'l-store', from: { x: 205, y: 92 }, inward: true },
  { id: 'l-words', from: { x: 200, y: 352 }, inward: true },
  { id: 'l-policy', from: { x: 842, y: 86 }, inward: false },
  { id: 'l-proof', from: { x: 870, y: 232 }, inward: false },
  { id: 'l-refund', from: { x: 806, y: 384 }, inward: false },
];

const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const mx = (a.x + b.x) / 2;
  return `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
};

export const EngineIllo = () => {
  const reduced = useReducedMotion();
  return (
    <div className="engine" role="img" aria-label="Your store and your words go into Returnsmith; out come a saved policy, passing checks and refunds released on the carrier scan">
      <div className="engine-dots" />

      <svg className="engine-lines" viewBox="0 0 1040 460" aria-hidden="true">
        {LINKS.map((link) => {
          const d = link.inward ? curve(link.from, CENTER) : curve(CENTER, link.from);
          return (
            <g key={link.id}>
              <path id={link.id} d={d} />
              {!reduced &&
                [0, 1.4].map((delay) => (
                  <circle key={delay} r="3.5" className="engine-pulse">
                    <animateMotion dur="2.8s" begin={`${delay}s`} repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear">
                      <mpath href={`#${link.id}`} />
                    </animateMotion>
                  </circle>
                ))}
            </g>
          );
        })}
      </svg>

      <div className="engine-stage">
        <div className="engine-stack">
          <div className="plate plate-3"><span>Proof</span></div>
          <div className="plate plate-2"><span>Policy</span></div>
          <div className="plate plate-1"><span>Catalogue</span></div>
          <div className="slab">
            <div className="slab-grid">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} className={[2, 7, 9, 13, 16].includes(i) ? 'lit' : ''} style={{ animationDelay: `${(i % 5) * 0.45}s` }} />
              ))}
            </div>
            <div className="slab-mark">RETURNSMITH</div>
          </div>
        </div>
      </div>

      <div className="chip chip-store" style={{ left: '19.7%', top: '20%' }}>
        <span className="chip-icon bag" />
        <span>
          <strong>maple-and-moss.com</strong>
          <em>248 products · USD</em>
        </span>
      </div>
      <div className="chip chip-quote" style={{ left: '19.2%', top: '76.5%' }}>
        “Free for members, $5 for everyone else. Sale items exchange only.”
      </div>
      <div className="chip chip-out" style={{ left: '81%', top: '18.7%' }}>
        <span className="dot" /> Policy v2 saved
      </div>
      <div className="chip chip-out" style={{ left: '83.7%', top: '50.4%' }}>
        <span className="tick">✓</span> 12 / 12 checks pass
      </div>
      <div className="chip chip-out chip-money" style={{ left: '77.5%', top: '83.5%' }}>
        <span>
          <em>Refund released on carrier scan</em>
          <strong>$253.00</strong>
        </span>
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
