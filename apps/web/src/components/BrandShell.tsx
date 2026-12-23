import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Brand } from '@shared/types';
import { brandFonts, hostname, inkOn, paletteFor, safeSrc } from '../lib/brand';

const DEFAULT_TITLE = 'Returnsmith';

/** Sets the tab title and favicon to the store's while the portal is open. */
const useStoreTab = (title: string, faviconUrl: string | null | undefined) => {
  useEffect(() => {
    document.title = title;
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
    const previous = link.getAttribute('href');
    if (faviconUrl && safeSrc(faviconUrl)) link.href = faviconUrl;
    return () => {
      document.title = DEFAULT_TITLE;
      if (previous) link.setAttribute('href', previous);
      else link.removeAttribute('href');
    };
  }, [title, faviconUrl]);
};

interface Props {
  brand: Brand;
  slug: string;
  storeUrl: string;
  notice?: string | null;
  children: ReactNode;
}

export const BrandShell = ({ brand, slug, storeUrl, notice, children }: Props) => {
  useStoreTab(`Returns & exchanges · ${brand.name}`, brand.faviconUrl);

  const fonts = useMemo(() => brandFonts(brand, 'bp'), [brand]);
  const css = fonts.css;

  const palette = paletteFor(brand);
  const style = {
    '--brand': palette.accent,
    '--brand-ink': inkOn(palette.accent),
    '--bp-ink': palette.text,
    ...(palette.surface
      ? {
          '--brand-soft': palette.surface,
          '--brand-line': `color-mix(in srgb, ${palette.surface}, ${palette.text} 14%)`,
        }
      : {}),
    '--bp-font': fonts.body,
    '--bp-font-bold': fonts.bold,
    '--bp-font-heading': fonts.heading,
    '--bp-bold-weight': fonts.boldWeight,
    '--bp-heading-weight': fonts.headingWeight,
  } as CSSProperties;

  const shop = hostname(storeUrl);

  return (
    <div className="bp" style={style}>
      {css && <style>{css}</style>}

      {notice && <div className="bp-notice">{notice}</div>}

      <header className="bp-header">
        <div className="bp-wrap bp-header-inner">
          <a href={storeUrl} className="bp-logo" target="_blank" rel="noreferrer" aria-label={`${brand.name} store`}>
            {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} /> : <span>{brand.name}</span>}
          </a>
          <nav className="bp-nav">
            <Link to={`/s/${slug}`}>Returns &amp; exchanges</Link>
            <a href={storeUrl} target="_blank" rel="noreferrer" className="bp-shop">
              Shop {shop} <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </div>
      </header>

      <main className="bp-main">{children}</main>

      <footer className="bp-footer">
        <div className="bp-wrap bp-footer-inner">
          <span>
            © {new Date().getFullYear()} {brand.name}
          </span>
          <a href={storeUrl} target="_blank" rel="noreferrer">
            {shop}
          </a>
          <span className="bp-powered">Returns by Returnsmith</span>
        </div>
      </footer>
    </div>
  );
};

