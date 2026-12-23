import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Store } from '@shared/types';
import { api } from '../api/client';
import { hostname, inkOn } from '../lib/brand';
import {
  AskMini,
  BrandMini,
  BuildMock,
  CentsMini,
  DescribeMock,
  ProveMock,
  ReturnMock,
  TranslateIllo,
  VersionsMini,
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

const STEPS = [
  { Illo: DescribeMock, title: 'Describe your rules', text: 'Paste your store and write how returns should work, the way you would tell a new hire.' },
  { Illo: BuildMock, title: 'An agent builds the policy', text: 'It reads your catalogue, asks only what changes the money, and saves a versioned policy.' },
  { Illo: ProveMock, title: 'A verifier proves it', text: 'A second agent that never sees the policy writes test returns from your words. Every one must pass to the cent.' },
  { Illo: ReturnMock, title: 'Money follows the parcel', text: 'Shoppers return in a portal in your brand. Refunds are released at the moment your policy says.' },
];

const CAPABILITIES = [
  { Mini: CentsMini, title: 'Exact to the cent', text: 'Every refund, fee and exchange is calculated in whole cents and checked by tests before it reaches a shopper.' },
  { Mini: AskMini, title: 'Asks when it is unsure', text: 'When your words leave a gap that changes the money, the agent asks a short question instead of guessing.' },
  { Mini: VersionsMini, title: 'Every change is versioned', text: 'Each save is a new version with its own proof. Publish, keep a draft, or roll back to any version that passed.' },
  { Mini: BrandMini, title: 'Looks like your store', text: 'Your logo, colours and fonts are read from your storefront, so shoppers never feel they have left your brand.' },
];

const STEP_MS = 6000;

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Four steps on the left, one stage on the right; advances on its own until the visitor picks a step. */
const HowItWorks = () => {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(() => !prefersReducedMotion());

  useEffect(() => {
    if (!auto) return;
    const id = window.setTimeout(() => setActive((i) => (i + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [active, auto]);

  const { Illo } = STEPS[active];

  return (
    <div className="how">
      <ol className="how-steps">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <button
              type="button"
              className={`how-step ${index === active ? 'on' : ''}`}
              aria-current={index === active}
              onClick={() => {
                setActive(index);
                setAuto(false);
              }}
            >
              <span className="how-n">{String(index + 1).padStart(2, '0')}</span>
              <span className="how-copy">
                <strong>{step.title}</strong>
                <span>{step.text}</span>
              </span>
              {index === active && auto && <i className="how-progress" style={{ animationDuration: `${STEP_MS}ms` }} key={active} />}
            </button>
          </li>
        ))}
      </ol>
      <div className="how-stage" key={active}>
        <Illo />
      </div>
    </div>
  );
};

export const Home = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<Store[]>([]);
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState(EXAMPLES[0].text);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const urlRef = useRef<HTMLInputElement>(null);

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

  const toStart = () => {
    document.getElementById('start')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    window.setTimeout(() => urlRef.current?.focus({ preventScroll: true }), 400);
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
            <a href="#how">How it works</a>
            <a href="#what">What it does</a>
            {stores.length > 0 && <a href="#portals">Your portals</a>}
            <button type="button" className="l-nav-cta" onClick={toStart}>
              Build a portal
            </button>
          </nav>
        </div>
      </header>

      <section className="l-hero">
        <div className="l-wrap l-hero-center">
          <h1>Your returns portal, from one sentence.</h1>
          <p className="l-lede">Paste your Shopify store and say how returns should work.</p>

          <form className="prompt" id="start" onSubmit={submit}>
            <label htmlFor="store-prompt" className="sr-only">
              How should returns work?
            </label>
            <textarea
              id="store-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Returns are free for members and cost $5 for everyone else. 30 days…"
              rows={3}
              required
            />
            <div className="prompt-bar">
              <label className="prompt-store" htmlFor="store-url">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 9h14l-1.2 10H6.2z" />
                  <path d="M9 9V7.5a3 3 0 0 1 6 0V9" />
                </svg>
                <span>https://</span>
                <input
                  id="store-url"
                  ref={urlRef}
                  value={url}
                  onChange={(e) => setUrl(e.target.value.replace(/^https?:\/\//, ''))}
                  placeholder="yourstore.com"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Your Shopify store"
                  required
                />
              </label>
              <button className="prompt-send" disabled={busy || !url.trim() || !prompt.trim()} aria-label="Build my returns portal">
                {busy ? (
                  <span className="spinner" />
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                )}
              </button>
            </div>
          </form>

          {error ? (
            <div className="l-error prompt-error">{error}</div>
          ) : busy ? (
            <p className="prompt-status">Reading your store…</p>
          ) : (
            <div className="prompt-examples">
              {EXAMPLES.map((example) => (
                <button key={example.label} type="button" className={prompt === example.text ? 'on' : ''} onClick={() => setPrompt(example.text)}>
                  {example.label}
                </button>
              ))}
            </div>
          )}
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
                    <a href={`/s/${store.slug}`} target="_blank" rel="noreferrer">
                      View portal ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="l-section" id="how">
        <div className="l-wrap">
          <div className="l-section-head">
            <h2>How it works</h2>
            <p>Four steps, and you only do the first one.</p>
          </div>
          <HowItWorks />
        </div>
      </section>

      <section className="l-section" id="what">
        <div className="l-wrap">
          <div className="l-section-head">
            <h2>What it does</h2>
            <p>Every phrase you write becomes a rule the portal applies to real money.</p>
          </div>
          <TranslateIllo />
          <div className="bento">
            {CAPABILITIES.map(({ Mini, title, text }) => (
              <article key={title} className="bento-card">
                <div className="bento-visual">
                  <Mini />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="l-close">
        <div className="l-wrap l-close-inner">
          <h2>
            Your returns portal is <mark className="t1">one sentence</mark> away.
          </h2>
          <button type="button" className="l-cta light" onClick={toStart}>
            Build my returns portal
          </button>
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
