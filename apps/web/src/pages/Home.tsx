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
  {
    label: 'Describe',
    title: "Describe your returns, the way you'd tell a new hire.",
    bar: 'Returns are free for members and $5 for everyone else. 30 days…',
    chips: ['maple-and-moss.com', '248 products read', 'Logo, colours, fonts'],
    Illo: DescribeMock,
  },
  {
    label: 'Build',
    title: 'An agent turns your words into a versioned policy.',
    bar: 'Building your policy',
    chips: ['5 rules', 'Asks only when money is unclear', 'Saved as version 2'],
    Illo: BuildMock,
  },
  {
    label: 'Prove',
    title: 'A second agent proves every refund to the cent.',
    bar: 'Testing it against your own words',
    chips: ['Never sees the policy', '12 test returns', 'Exact to the cent'],
    Illo: ProveMock,
  },
  {
    label: 'Go live',
    title: 'Shoppers return in your brand. Money follows the parcel.',
    bar: 'Version 2 is live',
    chips: ['Your logo and fonts', 'Refund at carrier scan', 'Roll back any time'],
    Illo: ReturnMock,
  },
];

const CAPABILITIES = [
  { Mini: CentsMini, title: 'Exact to the cent', text: 'Every refund, fee and exchange is calculated in whole cents and checked by tests before it reaches a shopper.' },
  { Mini: AskMini, title: 'Asks when it is unsure', text: 'When your words leave a gap that changes the money, the agent asks a short question instead of guessing.' },
  { Mini: VersionsMini, title: 'Every change is versioned', text: 'Each save is a new version with its own proof. Publish, keep a draft, or roll back to any version that passed.' },
  { Mini: BrandMini, title: 'Looks like your store', text: 'Your logo, colours and fonts are read from your storefront, so shoppers never feel they have left your brand.' },
];

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Pinned scrolling only where it reads well: wide screens, motion allowed. */
const useStoryMode = () => {
  const query = '(min-width: 861px) and (prefers-reduced-motion: no-preference)';
  const [sticky, setSticky] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setSticky(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return sticky;
};

const TYPE_MS = 26;
const ERASE_MS = 10;

const TypedText = ({ text }: { text: string }) => {
  const [shown, setShown] = useState(text);
  const shownRef = useRef(text);

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const current = shownRef.current;
      if (current === text) return;
      const next = text.startsWith(current) ? text.slice(0, current.length + 1) : current.slice(0, -1);
      shownRef.current = next;
      setShown(next);
      timer = window.setTimeout(tick, text.startsWith(next) ? TYPE_MS : ERASE_MS);
    };
    timer = window.setTimeout(tick, ERASE_MS);
    return () => window.clearTimeout(timer);
  }, [text]);

  return (
    <span className="typed">
      {shown}
      <i className={`typed-caret ${shown === text ? 'idle' : ''}`} aria-hidden="true" />
    </span>
  );
};

const StoryBar = ({ step }: { step: (typeof STEPS)[number] }) => (
  <div className="story-bar">
    <div className="story-bar-row">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
      </svg>
      <span>{step.bar}</span>
    </div>
    <div className="story-chips">
      {step.chips.map((chip) => (
        <span key={chip}>{chip}</span>
      ))}
    </div>
  </div>
);

/**
 * How it works, told like a story: one stage stays pinned while each screen of
 * scrolling moves it to the next step. Narrow screens and reduced motion get a
 * plain list of the same steps.
 */
const HowItWorks = () => {
  const sticky = useStoryMode();
  const wrapRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!sticky) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = wrapRef.current;
      if (!el) return;
      const travel = el.offsetHeight - window.innerHeight;
      const progress = travel > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / travel)) : 0;
      setActive(Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sticky]);

  const goTo = (index: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const travel = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (travel * (index + 0.5)) / STEPS.length;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  if (!sticky) {
    return (
      <section className="l-section" id="how">
        <div className="l-wrap">
          <div className="l-section-head">
            <h2>How it works</h2>
            <p>Four steps, and you only do the first one.</p>
          </div>
          <ol className="story-list">
            {STEPS.map((step, index) => (
              <li key={step.label}>
                <span className="story-kicker">
                  {String(index + 1).padStart(2, '0')} · {step.label}
                </span>
                <h3>{step.title}</h3>
                <StoryBar step={step} />
                <div className="story-visual">
                  <step.Illo />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  const step = STEPS[active];
  return (
    <section className="story" id="how" ref={wrapRef} style={{ height: `${STEPS.length * 100 + 30}vh` }}>
      <div className="story-stage">
        <div className="story-inner">
          <span className="story-kicker">
            How it works · {String(active + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
          </span>
          <h2 className="story-title" key={`t-${active}`}>
            {step.title}
          </h2>
          <nav className="story-steps" aria-label="Steps">
            {STEPS.map((s, index) => (
              <button key={s.label} type="button" className={index === active ? 'on' : index < active ? 'done' : ''} onClick={() => goTo(index)}>
                <i />
                {s.label}
              </button>
            ))}
          </nav>
          <div className="story-anchor">
            <div className="story-bar">
              <div className="story-bar-row">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
                </svg>
                <TypedText text={step.bar} />
              </div>
              <div className="story-chips" key={`c-${active}`}>
                {step.chips.map((chip, i) => (
                  <span key={chip} style={{ animationDelay: `${180 + i * 90}ms` }}>
                    {chip}
                  </span>
                ))}
              </div>
            </div>
            <div className="story-visual story-visual-fixed" key={`v-${active}`}>
              <step.Illo />
            </div>
          </div>
        </div>
      </div>
    </section>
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

      <HowItWorks />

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
