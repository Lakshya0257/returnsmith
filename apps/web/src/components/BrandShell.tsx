import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Brand, BrandFont } from '@shared/types';

const FALLBACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const isHex = (value: string | null | undefined): value is string => !!value && /^#[0-9a-f]{6}$/i.test(value);

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const inkOn = (hex: string) => (contrast(hex, '#ffffff') >= contrast(hex, '#111111') ? '#ffffff' : '#111111');

/**
 * The portal's three colours. A pale brand colour is used as the surface tint
 * and never for text or icons, so every store stays readable.
 */
const paletteFor = (brand: Brand) => {
  const text = isHex(brand.textColor) && luminance(brand.textColor) < 0.2 ? brand.textColor : '#1c1c1c';
  const readable = isHex(brand.color) && contrast(brand.color, '#ffffff') >= 3;
  const accent = readable ? brand.color : text;
  const paleBrand = isHex(brand.color) && !readable && luminance(brand.color) > 0.6 ? brand.color : null;
  const surface = isHex(brand.surfaceColor) ? brand.surfaceColor : paleBrand;
  return { text, accent, surface };
};

const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

// Font names and URLs come from the store's own CSS, so they are checked
// again here before they are written into a stylesheet.
const safeFamily = (family: string) => family.replace(/[^\w \-]/g, '').trim();
const safeSrc = (src: string) => (/^https:\/\/[^\s"'()\\]+$/.test(src) ? src : null);
const safeToken = (value: string, fallback: string) => (/^[\w .%-]+$/.test(value) ? value : fallback);

const faceCss = (font: BrandFont | null | undefined, alias: string) =>
  (font?.faces ?? [])
    .map((face) => {
      const src = safeSrc(face.src);
      if (!src) return '';
      const format = face.format ? ` format("${safeToken(face.format, 'woff2')}")` : '';
      return `@font-face{font-family:"${alias}";src:url("${src}")${format};font-weight:${safeToken(face.weight, '400')};font-style:${safeToken(face.style, 'normal')};font-display:swap}`;
    })
    .join('');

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

  const fonts = brand.fonts;
  const css = useMemo(
    () => [faceCss(fonts?.body, 'bp-body'), faceCss(fonts?.bodyBold, 'bp-bold'), faceCss(fonts?.heading, 'bp-heading')].join(''),
    [fonts],
  );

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
    '--bp-font': fonts?.body ? `"bp-body", ${FALLBACK}` : FALLBACK,
    '--bp-font-bold': fonts?.bodyBold ? `"bp-bold", ${FALLBACK}` : fonts?.body ? `"bp-body", ${FALLBACK}` : FALLBACK,
    '--bp-font-heading': fonts?.heading ? `"bp-heading", ${FALLBACK}` : fonts?.body ? `"bp-body", ${FALLBACK}` : FALLBACK,
    // Store fonts ship each weight as its own face; asking for more would fake a bold.
    '--bp-bold-weight': fonts?.bodyBold ? '400' : '650',
    '--bp-heading-weight': fonts?.heading ? '400' : '700',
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

