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

const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#303030' : '#fff';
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
      <header className="app-bar">
        <div className="app-bar-inner">
          <Link to="/" className="wordmark">
            <span className="logo-mark small">R</span>
            Returnsmith
          </Link>
        </div>
      </header>

      <main className="page">
        <div className="page-header">
          <h1>Create a returns portal</h1>
          <p>Connect a Shopify store and describe your returns rules. Every refund is checked before the portal goes live.</p>
        </div>

        <form onSubmit={submit} className="page-form">
          <section className="card">
            <h2 className="card-title">Store</h2>
            <div className="field">
              <label htmlFor="store-url">Store URL</label>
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
              <p className="help">Must be a public Shopify storefront. Only products and branding are read.</p>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">Returns policy</h2>
            <div className="field">
              <label htmlFor="store-prompt">Describe how returns should work</label>
              <textarea
                id="store-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
                }}
                rows={5}
                required
              />
              <p className="help">
                Start from an example:{' '}
                {EXAMPLES.map((example, index) => (
                  <span key={example.label}>
                    {index > 0 && ' · '}
                    <button type="button" className="text-link" onClick={() => setPrompt(example.text)}>
                      {example.label}
                    </button>
                  </span>
                ))}
              </p>
            </div>
          </section>

          {error && <div className="notice critical">{error}</div>}

          <div className="page-actions">
            <span className="help">Nothing goes live until you publish.</span>
            <button className="primary" disabled={busy}>
              {busy ? 'Reading the store…' : 'Create portal'}
            </button>
          </div>
        </form>

        {stores.length > 0 && (
          <section className="card flush">
            <div className="card-head">
              <h2 className="card-title">Your portals</h2>
              <span className="help">{stores.length}</span>
            </div>
            <ul className="resource-list">
              {stores.map((store) => (
                <li key={store.id}>
                  <Link to={`/stores/${store.id}`} className="resource-item">
                    <span className="store-avatar" style={{ background: store.brand.color, color: inkOn(store.brand.color) }}>
                      {store.brand.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="resource-text">
                      <strong>{store.brand.name}</strong>
                      <span>{hostname(store.url)}</span>
                    </span>
                    <span className={`badge ${store.publishedVersion ? 'green' : 'grey'}`}>
                      {store.publishedVersion ? 'Live' : 'Draft'}
                    </span>
                  </Link>
                  <a className="resource-action" href={`/s/${store.slug}`} target="_blank" rel="noreferrer">
                    View portal
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
};
