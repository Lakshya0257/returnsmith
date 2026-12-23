import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Store } from '@shared/types';
import { api } from '../api/client';

const EXAMPLE = 'Returns are free for members and cost 5 € for everyone else. 30 days. Sale items are exchange only. Refund when the carrier scans the parcel, not before.';

export const Home = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<Store[]>([]);
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState(EXAMPLE);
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
      <header className="home-hero">
        <div className="logo-mark">R</div>
        <h1>Build a returns portal by describing it.</h1>
        <p>Paste a Shopify store and say how returns should work. An agent builds the portal, proves the money is right, and keeps it right as you change your mind.</p>
      </header>

      <form className="card create" onSubmit={submit}>
        <label>
          Shopify store
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourstore.com" required />
        </label>
        <label>
          How should returns work?
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} required />
        </label>
        {error && <div className="error">{error}</div>}
        <button className="primary large" disabled={busy}>
          {busy ? 'Reading the store…' : 'Build my returns portal'}
        </button>
      </form>

      {stores.length > 0 && (
        <section className="store-list">
          <h4>Your portals</h4>
          {stores.map((store) => (
            <Link key={store.id} to={`/stores/${store.id}`} className="store-row">
              <span className="swatch" style={{ background: store.brand.color }} />
              <strong>{store.brand.name}</strong>
              <span className="muted">{new URL(store.url).hostname}</span>
              <span className={`badge ${store.publishedVersion ? 'green' : 'grey'}`}>
                {store.publishedVersion ? `v${store.publishedVersion} live` : 'Draft'}
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
};
