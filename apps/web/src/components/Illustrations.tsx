// Small illustrations for the landing page. Drawn in a shared 240×150 frame
// with the landing palette so they read as one set.

const C = {
  ink: '#1a3c34',
  green: '#008060',
  mint: '#c9e8d8',
  tint: '#eef7f2',
  line: '#d4e3db',
  paper: '#ffffff',
  amber: '#f4b740',
};

const Frame = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <svg viewBox="0 0 240 150" role="img" aria-label={label} className="illo">
    <rect x="0" y="0" width="240" height="150" rx="14" fill={C.tint} />
    {children}
  </svg>
);

/** A store tile and the merchant's message. */
export const DescribeIllo = () => (
  <Frame label="A store and a message describing the returns rules">
    <rect x="22" y="44" width="62" height="62" rx="12" fill={C.paper} stroke={C.line} />
    <path d="M40 66h26l-3 26H43z" fill={C.green} />
    <path d="M46 66v-4a7 7 0 0 1 14 0v4" fill="none" stroke={C.green} strokeWidth="3" strokeLinecap="round" />
    <rect x="98" y="34" width="122" height="64" rx="12" fill={C.green} />
    <path d="M206 98l6 12-16-12z" fill={C.green} />
    <rect x="110" y="48" width="92" height="6" rx="3" fill={C.paper} opacity="0.95" />
    <rect x="110" y="61" width="76" height="6" rx="3" fill={C.paper} opacity="0.75" />
    <rect x="110" y="74" width="54" height="6" rx="3" fill={C.paper} opacity="0.55" />
  </Frame>
);

/** The policy the agent writes: rules with their effects. */
export const BuildIllo = () => (
  <Frame label="A policy document with three rules">
    <rect x="44" y="18" width="152" height="116" rx="12" fill={C.paper} stroke={C.line} />
    <rect x="58" y="32" width="64" height="8" rx="4" fill={C.ink} />
    <rect x="160" y="30" width="24" height="12" rx="6" fill={C.mint} />
    {[54, 78, 102].map((y, i) => (
      <g key={y}>
        <rect x="58" y={y} width="124" height="18" rx="6" fill={C.tint} />
        <rect x="66" y={y + 6} width={[54, 64, 46][i]} height="6" rx="3" fill={C.ink} opacity="0.55" />
        <rect x={[146, 150, 140][i]} y={y + 4} width={[30, 26, 36][i]} height="10" rx="5" fill={[C.green, C.amber, C.green][i]} opacity={i === 1 ? 0.9 : 0.85} />
      </g>
    ))}
  </Frame>
);

/** Independent checks, each with a tick. */
export const ProveIllo = () => (
  <Frame label="A list of test returns, all passing">
    <rect x="34" y="18" width="172" height="116" rx="12" fill={C.paper} stroke={C.line} />
    {[34, 58, 82, 106].map((y, i) => (
      <g key={y}>
        <circle cx="54" cy={y + 8} r="8" fill={C.green} />
        <path d={`M50 ${y + 8}l3 3 5-6`} fill="none" stroke={C.paper} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="70" y={y + 2} width={[86, 70, 94, 62][i]} height="6" rx="3" fill={C.ink} opacity="0.6" />
        <rect x="70" y={y + 11} width={[52, 60, 44, 56][i]} height="4" rx="2" fill={C.ink} opacity="0.25" />
      </g>
    ))}
    <rect x="160" y="26" width="34" height="16" rx="8" fill={C.mint} />
    <rect x="167" y="32" width="20" height="4" rx="2" fill={C.green} />
  </Frame>
);

/** A parcel moving along, with the refund released at the scan. */
export const ReturnIllo = () => (
  <Frame label="A return moving from request to carrier scan to warehouse, with the refund released at the scan">
    <line x1="40" y1="92" x2="200" y2="92" stroke={C.line} strokeWidth="4" strokeLinecap="round" />
    <line x1="40" y1="92" x2="120" y2="92" stroke={C.green} strokeWidth="4" strokeLinecap="round" />
    {[40, 120, 200].map((x, i) => (
      <circle key={x} cx={x} cy="92" r="9" fill={i < 2 ? C.green : C.paper} stroke={i < 2 ? C.green : C.line} strokeWidth="3" />
    ))}
    <rect x="104" y="100" width="32" height="26" rx="4" fill={C.amber} />
    <path d="M104 108h32M120 100v8" stroke="#c98a12" strokeWidth="2" />
    <rect x="86" y="30" width="68" height="30" rx="8" fill={C.green} />
    <path d="M114 60l6 8 6-8z" fill={C.green} />
    <rect x="96" y="38" width="20" height="5" rx="2.5" fill={C.paper} opacity="0.7" />
    <rect x="96" y="47" width="44" height="7" rx="3.5" fill={C.paper} />
  </Frame>
);

const icon = (path: React.ReactNode) => (
  <svg viewBox="0 0 24 24" className="feature-icon" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill={C.tint} />
    <g fill="none" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {path}
    </g>
  </svg>
);

export const StoreIcon = () => icon(<><path d="M7 10h10l-1 8H8z" /><path d="M10 10V8.5a2 2 0 0 1 4 0V10" /></>);
export const RulesIcon = () => icon(<><path d="M8 8h8M8 12h8M8 16h5" /></>);
export const CheckIcon = () => icon(<><path d="M7.5 12.5l3 3 6-7" /></>);
export const PortalIcon = () => icon(<><rect x="6" y="7" width="12" height="10" rx="1.5" /><path d="M6 10h12" /></>);
