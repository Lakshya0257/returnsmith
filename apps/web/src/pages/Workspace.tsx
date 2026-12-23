import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Brand, ChatTurn, Store } from '@shared/types';
import { api } from '../api/client';
import { socket } from '../lib/socket';
import { brandFonts, hostname, inkOn, paletteFor } from '../lib/brand';
import { useAgentStream } from '../hooks/useAgentStream';
import { Chat } from '../components/Chat';
import { PolicyPanel } from '../components/PolicyPanel';
import { ProofPanel } from '../components/ProofPanel';

type Tab = 'policy' | 'proof';

const COVER_MS = 450;
const REVEAL_MS = 1700;
const TOAST_MS = 5000;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The workspace's tokens, rewritten in the store's colours and fonts. */
const themeFor = (brand: Brand) => {
  const palette = paletteFor(brand);
  const fonts = brandFonts(brand, 'ws');
  const style = {
    '--l-green': palette.accent,
    '--l-green-hover': `color-mix(in srgb, ${palette.accent}, #000 12%)`,
    '--l-green-press': `color-mix(in srgb, ${palette.accent}, #000 24%)`,
    '--l-bright': palette.accent,
    '--l-soft': palette.surface ? `color-mix(in srgb, ${palette.surface}, #fff 25%)` : `color-mix(in srgb, ${palette.accent} 8%, #fff)`,
    '--l-page': palette.surface ? `color-mix(in srgb, ${palette.surface} 40%, #fff)` : `color-mix(in srgb, ${palette.accent} 4%, #f8f8f7)`,
    '--l-ink': palette.text,
    '--w-accent-ink': inkOn(palette.accent),
    '--w-font': fonts.body,
    '--w-font-bold': fonts.bold,
    '--w-font-heading': fonts.heading,
    '--w-bold-weight': fonts.boldWeight,
    '--w-heading-weight': fonts.headingWeight,
  } as CSSProperties;
  return { style, css: fonts.css, palette, fonts };
};

const fontName = (brand: Brand, role: 'body' | 'heading') => brand.fonts?.[role]?.family.replace(/[-_](regular|web|bold|medium)/gi, ' ').replace(/\s+/g, ' ').trim() ?? 'System font';

/** A wipe in the brand colour that covers the workspace while its theme switches underneath. */
const BrandReveal = ({ brand }: { brand: Brand }) => {
  const { palette, fonts } = themeFor(brand);
  return (
    <div className="reveal" style={{ '--reveal-bg': palette.accent, '--reveal-ink': inkOn(palette.accent) } as CSSProperties} aria-hidden="true">
      <div className="reveal-card">
        <div className="reveal-logo">{brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : <span style={{ fontFamily: fonts.heading }}>{brand.name}</span>}</div>
        <p className="reveal-title" style={{ fontFamily: fonts.heading, fontWeight: fonts.headingWeight as CSSProperties['fontWeight'] }}>
          Styled for {brand.name}
        </p>
        <div className="reveal-swatches">
          {[palette.accent, palette.surface, palette.text].filter(Boolean).map((color) => (
            <i key={color} style={{ background: color! }} />
          ))}
        </div>
      </div>
    </div>
  );
};

const BrandToast = ({ brand, onClose }: { brand: Brand; onClose: () => void }) => {
  const { palette } = themeFor(brand);
  return (
    <div className="brand-toast" role="status">
      <div className="brand-toast-swatches">
        {[palette.accent, palette.surface, palette.text].filter(Boolean).map((color) => (
          <i key={color} style={{ background: color! }} />
        ))}
      </div>
      <div>
        <strong>Brand applied</strong>
        <span>{[...new Set([fontName(brand, 'heading'), fontName(brand, 'body')])].join(' · ')}</span>
      </div>
      <button type="button" aria-label="Dismiss" onClick={onClose}>
        ×
      </button>
    </div>
  );
};

export const Workspace = () => {
  const { id = '' } = useParams();
  const [store, setStore] = useState<Store | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [tab, setTab] = useState<Tab>('policy');
  const [version, setVersion] = useState<number | null>(null);
  const [error, setError] = useState('');

  // The brand the workspace is dressed in; null until the store's brand is final.
  const [themeBrand, setThemeBrand] = useState<Brand | null>(null);
  const [revealing, setRevealing] = useState<Brand | null>(null);
  const [toast, setToast] = useState<Brand | null>(null);
  const timers = useRef<number[]>([]);

  const reload = useCallback(async () => {
    const [s, t] = await Promise.all([api.store(id), api.conversation(id)]);
    setStore(s);
    setTurns(t);
    setVersion(s.versions.at(-1)?.number ?? null);
    // A store that is already branded opens in its brand, without the reveal.
    setThemeBrand((current) => current ?? (s.brandReady ? s.brand : null));
  }, [id]);

  const { running, raw, send } = useAgentStream(id, reload);

  const showBrand = useCallback((brand: Brand) => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    if (prefersReducedMotion()) {
      setThemeBrand(brand);
      setToast(brand);
      timers.current.push(window.setTimeout(() => setToast(null), TOAST_MS));
      return;
    }
    setRevealing(brand);
    timers.current.push(
      window.setTimeout(() => setThemeBrand(brand), COVER_MS),
      window.setTimeout(() => {
        setRevealing(null);
        setToast(brand);
      }, REVEAL_MS),
      window.setTimeout(() => setToast(null), REVEAL_MS + TOAST_MS),
    );
  }, []);

  useEffect(() => {
    reload().catch((e) => setError(e.message));
    const onStore = (s: Store) => s.id === id && setStore(s);
    const onBrand = ({ storeId, brand }: { storeId: string; brand: Brand }) => {
      if (storeId !== id) return;
      setStore((current) => (current ? { ...current, brand, brandReady: true } : current));
      showBrand(brand);
    };
    socket.on('store_updated', onStore);
    socket.on('brand_ready', onBrand);
    socket.on('error', ({ message }) => setError(message));
    return () => {
      socket.off('store_updated', onStore);
      socket.off('brand_ready', onBrand);
      socket.off('error');
      timers.current.forEach(window.clearTimeout);
    };
  }, [id, reload, showBrand]);

  const theme = useMemo(() => (themeBrand ? themeFor(themeBrand) : null), [themeBrand]);
  // Fonts start loading as soon as the brand arrives, so they are ready when the wipe lifts.
  const fontCss = [theme?.css, revealing ? themeFor(revealing).css : ''].filter(Boolean).join('');

  if (!store) return <div className="center muted">{error || 'Loading…'}</div>;
  const selected = store.versions.find((v) => v.number === version) ?? store.versions.at(-1);
  const brand = themeBrand ?? store.brand;

  const publish = async () => {
    if (!selected) return;
    try {
      setStore(await api.publish(store.id, selected.number));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className={`workspace ${themeBrand ? 'branded' : ''} ${revealing ? 'theme-anim' : ''}`} style={theme?.style}>
      {fontCss && <style>{fontCss}</style>}

      <header className="topbar">
        <Link to="/" className="topbar-home" aria-label="All portals">
          <span className="l-mark">R</span>
        </Link>
        <span className="topbar-sep">/</span>
        <span className="topbar-store">
          {themeBrand?.logoUrl ? (
            <span className="topbar-logo">
              <img src={themeBrand.logoUrl} alt={brand.name} />
            </span>
          ) : (
            <>
              <span className="topbar-avatar">{brand.name.charAt(0).toUpperCase()}</span>
              <strong>{brand.name}</strong>
            </>
          )}
          <code>{hostname(store.url)}</code>
        </span>
        {!themeBrand && <span className="brand-pending shimmer">Reading your brand…</span>}
        <div className="spacer" />
        {running && <span className="working-pill">Agent working</span>}
        {store.publishedVersion && <span className="pill green">v{store.publishedVersion} live</span>}
        <a className="btn-accent" href={`/s/${store.slug}`} target="_blank" rel="noreferrer">
          Open returns portal ↗
        </a>
      </header>

      {error && (
        <div className="banner error" onClick={() => setError('')}>
          {error}
        </div>
      )}

      <div className="split">
        <Chat turns={turns} running={running} raw={raw} onSend={send} />
        <div className="panel">
          <div className="tabs">
            <div className="segmented-tabs" role="tablist">
              <button role="tab" aria-selected={tab === 'policy'} className={tab === 'policy' ? 'active' : ''} onClick={() => setTab('policy')}>
                Policy
              </button>
              <button role="tab" aria-selected={tab === 'proof'} className={tab === 'proof' ? 'active' : ''} onClick={() => setTab('proof')}>
                Proof
                {selected?.proof && (
                  <span className={`tab-count ${selected.proof.failed ? 'bad' : ''}`}>
                    {selected.proof.passed}/{selected.proof.results.length}
                  </span>
                )}
              </button>
            </div>
            <div className="spacer" />
            {store.versions.length > 0 && (
              <select className="version-select" value={selected?.number} onChange={(e) => setVersion(Number(e.target.value))}>
                {[...store.versions].reverse().map((v) => (
                  <option key={v.number} value={v.number}>
                    v{v.number}
                    {store.publishedVersion === v.number ? ' · live' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
          {tab === 'policy' ? (
            <PolicyPanel store={store} version={selected?.number ?? 0} onPublish={publish} />
          ) : (
            <ProofPanel proof={selected?.proof ?? null} currency={store.currency} />
          )}
        </div>
      </div>

      {revealing && <BrandReveal brand={revealing} />}
      {toast && !revealing && <BrandToast brand={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
