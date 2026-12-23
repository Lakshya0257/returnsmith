import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Store } from '@shared/types';
import { api } from '../api/client';
import {
  BuildMock,
  CheckIcon,
  DescribeMock,
  EngineIllo,
  PortalIcon,
  ProveMock,
  ReturnMock,
  RulesIcon,
  StoreIcon,
} from '../components/Illustrations';

const EXAMPLES = [
  {
    label: 'Member perks',
    text: 'Returns are free for members and cost 5 € for everyone else. 30 days. Sale items are exchange only. Refund when the carrier scans the parcel, not before.',
  },
  {
    label: 'Exchange first',
    text: '60 days for everything. Exchanges are free, refunds cost $7. Final sale items cannot be returned. Refund once the parcel reaches our warehouse.',
  },
  {
    label: 'Strict window',
    text: '14 days from delivery. Only damaged or wrong-size items can be refunded; anything else is exchange only. Refund as soon as the return is requested.',
  },
];

const FEATURES = [
  { Icon: StoreIcon, title: 'Reads your store', text: 'Products, prices, sale items and your brand colours, straight from your public storefront.' },
  { Icon: RulesIcon, title: 'Turns words into rules', text: 'Return windows, fees, exchange-only items and exclusions, written the way you say them.' },
  { Icon: CheckIcon, title: 'Proves every refund', text: 'Test returns written from your own sentences run through the money engine before anything goes live.' },
  { Icon: PortalIcon, title: 'Gives shoppers a portal', text: 'A returns page in your brand that quotes each return and pays out when the parcel moves.' },
];

const STEPS = [
  { Illo: DescribeMock, title: 'Describe your rules', text: 'Paste your store and write how returns should work, in plain words.' },
  { Illo: BuildMock, title: 'An agent builds the policy', text: 'It reads your catalogue and saves the rules as a versioned policy you can review.' },
  { Illo: ProveMock, title: 'A verifier proves it', text: 'A second agent, who never sees the policy, writes test returns from your words. Every one must pass.' },
  { Illo: ReturnMock, title: 'Money follows the parcel', text: 'Shoppers return in your portal. Refunds are released at the moment your policy says.' },
];

const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#1a3c34' : '#fff';
};

export const Home = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<Store[]>([]);
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState(EXAMPLES[0].text);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.stores().then(setStores).catch(() => setStores([]));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const store = await api.createStore(url, prompt);
      navigate(`/stores/${store.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="landing">
      <header className="l-nav">
        <div className="l-wrap l-nav-inner">
          <Link to="/" className="l-brand">
            <span className="l-mark">R</span>
            Returnsmith
          </Link>
          <nav className="l-links">
            <a href="#what">What it does</a>
            <a href="#how">How it works</a>
            {stores.length > 0 && <a href="#portals">Your portals</a>}
          </nav>
        </div>
      </header>

      <section className="l-hero">
        <div className="l-wrap">
          <div className="l-hero-copy">
            <h1>
              Returns for your Shopify store, <em>set up by describing them.</em>
            </h1>
            <p>Write your returns rules in plain words. Returnsmith builds the policy, proves every refund is right, and gives your shoppers a portal in your brand.</p>
          </div>

          <form className="l-form" onSubmit={submit}>
            <div className="l-field">
              <label htmlFor="store-url">Store URL</label>
              <div className="l-prefix">
                <span>https://</span>
                <input
                  id="store-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value.replace(/^https?:\/\//, ''))}
                  placeholder="yourstore.com"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>
            </div>
            <div className="l-field">
              <label htmlFor="store-prompt">How should returns work?</label>
              <textarea
                id="store-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
                }}
                rows={3}
                required
              />
            </div>
            {error && <div className="l-error">{error}</div>}
            <div className="l-form-foot">
              <div className="l-examples">
                <span>Try:</span>
                {EXAMPLES.map((example) => (
                  <button
                    key={example.label}
                    type="button"
                    className={prompt === example.text ? 'on' : ''}
                    onClick={() => setPrompt(example.text)}
                  >
                    {example.label}
                  </button>
                ))}
              </div>
              <button className="l-cta" disabled={busy}>
                {busy ? 'Reading your store…' : 'Build my returns portal'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {stores.length > 0 && (
        <section className="l-section l-portals" id="portals">
          <div className="l-wrap">
            <div className="l-section-head">
              <h2>Your portals</h2>
            </div>
            <div className="l-portal-grid">
              {stores.map((store) => (
                <div key={store.id} className="l-portal">
                  <div className="l-portal-top">
                    <span className="l-avatar" style={{ background: store.brand.color, color: inkOn(store.brand.color) }}>
                      {store.brand.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="l-portal-name">
                      <strong>{store.brand.name}</strong>
                      <span>{hostname(store.url)}</span>
                    </div>
                    <span className={`l-status ${store.publishedVersion ? 'live' : 'draft'}`}>
                      {store.publishedVersion ? `Live · v${store.publishedVersion}` : 'Draft'}
                    </span>
                  </div>
                  <div className="l-portal-actions">
                    <Link to={`/stores/${store.id}`}>Edit policy</Link>
                    <a href={`/s/${store.slug}`} target="_blank" rel="noreferrer">View portal ↗</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="l-section" id="what">
        <div className="l-wrap">
          <div className="l-section-head">
            <h2>What it does</h2>
            <p>Your store and your words go in. A proved policy and a working portal come out.</p>
          </div>
          <EngineIllo />
          <div className="l-features">
            {FEATURES.map(({ Icon, title, text }) => (
              <div key={title} className="l-feature">
                <Icon />
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section l-how" id="how">
        <div className="l-wrap">
          <div className="l-section-head">
            <h2>How it works</h2>
            <p>Four steps, and you only do the first one.</p>
          </div>
          <ol className="l-steps">
            {STEPS.map(({ Illo, title, text }, index) => (
              <li key={title} className="l-step">
                <div className="l-step-copy">
                  <span className="l-step-n">Step {String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
                <div className="l-step-stage">
                  <Illo />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="l-foot">
        <div className="l-wrap">
          <span className="l-brand small">
            <span className="l-mark">R</span>
            Returnsmith
          </span>
          <span>Returns portals for Shopify stores.</span>
        </div>
      </footer>
    </div>
  );
};
