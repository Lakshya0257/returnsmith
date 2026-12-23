import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Store } from '@shared/types';
import { api } from '../api/client';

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

const STEPS = [
  { title: 'Describe it', text: 'Paste your store and write the rules the way you would explain them to a new hire.' },
  { title: 'It gets proved', text: 'An independent verifier turns your words into test returns and checks every amount before anything goes live.' },
  { title: 'Shoppers use it', text: 'A portal in your brand quotes each return and holds the money until the parcel moves.' },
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
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#18181b' : '#fff';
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
    <div className="home">
      <nav className="home-nav">
        <Link to="/" className="wordmark">
          <span className="logo-mark small">R</span>
          Returnsmith
        </Link>
        {stores.length > 0 && (
          <a href="#portals" className="nav-link">
            Your portals <span className="count">{stores.length}</span>
          </a>
        )}
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Returns portals for Shopify</span>
          <h1>Describe your returns policy. Get a portal that pays out correctly.</h1>
          <p className="lede">
            Returnsmith reads your catalogue, turns your rules into a policy, proves every refund against tests written from your own words, and
            gives your shoppers a branded portal to use it.
          </p>

          <form className="create" onSubmit={submit}>
            <div className="field">
              <label htmlFor="store-url">Shopify store</label>
              <div className="input-prefix">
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

            <div className="field">
              <div className="field-head">
                <label htmlFor="store-prompt">How should returns work?</label>
                <div className="examples">
                  {EXAMPLES.map((example) => (
                    <button
                      key={example.label}
                      type="button"
                      className={`example ${prompt === example.text ? 'on' : ''}`}
                      onClick={() => setPrompt(example.text)}
                    >
                      {example.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="store-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
                }}
                rows={4}
                required
              />
            </div>

            {error && <div className="form-error">{error}</div>}

            <div className="create-foot">
              <button className="primary large" disabled={busy}>
                {busy ? 'Reading the store…' : 'Build my returns portal'}
              </button>
              <span className="muted small">Uses only your public storefront. Nothing goes live until you publish.</span>
            </div>
          </form>
        </div>

        <aside className="hero-sample" aria-label="Example of what Returnsmith produces">
          <div className="sample-head">
            <span className="sample-dot" />
            <span>Example workspace</span>
          </div>
          <div className="sample-body">
            <div className="bubble merchant">Free returns for members, 5 € for everyone else. Sale items are exchange only.</div>
            <div className="tool-step ok">
              <span className="tool-icon" />
              <span className="tool-name">Read the store</span>
              <span className="tool-result">Done</span>
            </div>
            <div className="tool-step ok">
              <span className="tool-icon" />
              <span className="tool-name">Saved the policy</span>
              <span className="tool-result">Saved as version 1</span>
            </div>
            <div className="tool-step ok">
              <span className="tool-icon" />
              <span className="tool-name">Ran the proof</span>
              <span className="tool-result">11 passed</span>
            </div>
            <div className="sample-quote">
              <div className="sample-quote-head">
                <span>Return quote · Order #1003</span>
                <span className="badge green">Checked</span>
              </div>
              <div className="row small">
                <span>Throw Blanket · Refund</span>
                <span>$258.00</span>
              </div>
              <div className="row small">
                <span>Return fee, non-member</span>
                <span>−$5.00</span>
              </div>
              <div className="sample-total">
                <span>Refund</span>
                <strong>$253.00</strong>
              </div>
              <span className="muted small">Paid when the carrier scans the parcel.</span>
            </div>
          </div>
        </aside>
      </section>

      <section className="steps-strip">
        {STEPS.map((step, index) => (
          <div key={step.title} className="step">
            <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        ))}
      </section>

      {stores.length > 0 && (
        <section className="portals" id="portals">
          <div className="portals-head">
            <h2>Your portals</h2>
            <span className="muted small">{stores.length} {stores.length === 1 ? 'store' : 'stores'}</span>
          </div>
          <div className="portal-table">
            {stores.map((store) => (
              <div key={store.id} className="portal-row">
                <Link to={`/stores/${store.id}`} className="portal-row-main">
                  <span className="store-avatar" style={{ background: store.brand.color, color: inkOn(store.brand.color) }}>
                    {store.brand.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="portal-row-name">
                    <strong>{store.brand.name}</strong>
                    <span className="muted small">{hostname(store.url)}</span>
                  </span>
                  <span className="muted small portal-row-versions">
                    {store.versions.length} {store.versions.length === 1 ? 'version' : 'versions'}
                  </span>
                  <span className={`badge ${store.publishedVersion ? 'green' : 'grey'}`}>
                    {store.publishedVersion ? `v${store.publishedVersion} live` : 'Draft'}
                  </span>
                </Link>
                <a className="portal-row-open" href={`/s/${store.slug}`} target="_blank" rel="noreferrer">
                  Portal ↗
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="home-foot muted small">Returnsmith · Policies are proved before they go live.</footer>
    </div>
  );
};
