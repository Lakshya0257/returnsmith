import * as cheerio from 'cheerio';
import type { Brand, BrandFont, BrandFonts, FontFace, Product } from '@shared/types';
import { HttpError } from '@/utils/http-error';
import { toPrice } from '@/utils/money';

export interface BrandSignals {
  title: string;
  /** The logo the theme itself marks as its header logo, when it does. */
  themeLogo: string | null;
  logoCandidates: string[];
  themeColor: string | null;
  cssColors: string[];
}

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  product_type: string;
  images: Array<{ src: string }>;
  variants: Array<{ price: string; compare_at_price: string | null }>;
}

const MAX_STYLESHEETS = 4;
const MAX_CSS_BYTES = 3_000_000;
const GENERIC_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'inherit', 'initial', 'arial', 'helvetica']);

const unquote = (value: string) => value.trim().replace(/^['"]|['"]$/g, '').trim();
const firstFamily = (stack: string) => unquote(stack.split(',')[0] ?? '');

/** Only plain https URLs to font files are kept; anything else is dropped. */
const safeUrl = (raw: string, base: URL) => {
  try {
    const url = new URL(unquote(raw), base);
    if (url.protocol === 'http:') url.protocol = 'https:';
    return url.protocol === 'https:' && !/["'()\\\s]/.test(url.toString()) ? url.toString() : null;
  } catch {
    return null;
  }
};

interface FaceRule extends FontFace {
  family: string;
}

const parseFontFaces = (css: string, base: URL): FaceRule[] =>
  [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].flatMap(([, body]) => {
    const family = /font-family\s*:\s*([^;]+)/i.exec(body)?.[1];
    const src = /src\s*:\s*([^;]+)/i.exec(body)?.[1];
    if (!family || !src) return [];
    const sources = [...src.matchAll(/url\(([^)]+)\)\s*(?:format\(([^)]+)\))?/g)].map(([, url, format]) => ({
      url: safeUrl(url, base),
      format: format ? unquote(format) : null,
    }));
    const pick = sources.find((s) => s.url && (s.format === 'woff2' || s.url.includes('.woff2'))) ?? sources.find((s) => s.url);
    if (!pick?.url) return [];
    return [
      {
        family: unquote(family),
        src: pick.url,
        format: pick.format,
        weight: /font-weight\s*:\s*([^;]+)/i.exec(body)?.[1].trim() ?? '400',
        style: /font-style\s*:\s*([^;]+)/i.exec(body)?.[1].trim() ?? 'normal',
      },
    ];
  });

/**
 * Works out which declared fonts the theme uses for body text and headings.
 * Themes built on Shopify's own font settings expose them as CSS variables;
 * custom themes are read from the selectors that use each family.
 */
const pickFonts = (css: string, faces: FaceRule[]): BrandFonts | null => {
  const families = [...new Set(faces.map((f) => f.family))];
  if (!families.length) return null;
  const byFamily = (name: string | undefined): BrandFont | null => {
    if (!name) return null;
    const match = families.find((f) => f.toLowerCase() === name.toLowerCase());
    if (!match) return null;
    const unique = new Map(faces.filter((f) => f.family === match).map(({ family: _family, ...face }) => [`${face.src}|${face.weight}|${face.style}`, face]));
    return { family: match, faces: [...unique.values()] };
  };

  const varFamily = (name: string) => {
    const value = new RegExp(`--font-${name}-family\\s*:\\s*([^;}]+)`, 'i').exec(css)?.[1];
    return value ? firstFamily(value) : undefined;
  };

  const withoutFaces = css.replace(/@font-face\s*\{[^}]+\}/g, '');
  const usage = families.map((family) => {
    const pattern = new RegExp(`([^{}]{0,200})\\{[^}]*font-family\\s*:\\s*['"]?${family.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
    const selectors = [...withoutFaces.matchAll(pattern)].map(([, selector]) => selector);
    return {
      family,
      uses: selectors.length,
      // 2 when it styles the top-level heading, 1 for smaller headings and titles.
      heading: selectors.some((s) => /(^|[\s,.>])(h1|h_1)\b/i.test(s)) ? 2 : selectors.some((s) => /(^|[\s,.>])(h[2-3]|h_[2-3]|heading|title)\b/i.test(s)) ? 1 : 0,
      bodyRules: selectors.filter((s) => /(^|[\s,>])(body|p)\b|\.(p\d|rte|body|text)\b/i.test(s)).length,
      // Body copy is set in a regular cut; bold and italic families are for emphasis.
      emphasis: /bold|black|heavy|italic|oblique/i.test(family),
    };
  });
  const ranked = (list: typeof usage) => [...list].sort((a, b) => b.uses - a.uses)[0]?.family;
  const bodyRanked = [...usage]
    .filter((u) => u.bodyRules > 0)
    .sort((a, b) => Number(a.emphasis) - Number(b.emphasis) || b.bodyRules - a.bodyRules || b.uses - a.uses)[0]?.family;

  const body = byFamily(varFamily('body')) ?? byFamily(bodyRanked) ?? byFamily(ranked(usage.filter((u) => !u.emphasis))) ?? byFamily(ranked(usage));
  const headingRanked = [...usage]
    .filter((u) => u.heading > 0 && u.family !== body?.family)
    .sort((a, b) => b.heading - a.heading || b.uses - a.uses)[0]?.family;
  const heading = byFamily(varFamily('heading')) ?? byFamily(headingRanked) ?? body;
  const stem = body?.family.replace(/[-_ ]?(regular|book|roman|normal)$/i, '');
  const bodyBold =
    (stem &&
      byFamily(
        families
          .filter((f) => f !== body?.family && f.startsWith(stem) && /bold|semi|medium|heavy/i.test(f) && !/italic|oblique/i.test(f))
          .sort((a, b) => Number(/^(?!.*semi).*bold/i.test(b)) - Number(/^(?!.*semi).*bold/i.test(a)))[0],
      )) ||
    null;

  if (!body || GENERIC_FAMILIES.has(body.family.toLowerCase())) return null;
  return { body, bodyBold, heading };
};

/** Shopify's image CDN resizes by query string; ask for a sharper favicon. */
const resizeShopifyImage = (url: string, size: number) =>
  /\/cdn\/shop\/|cdn\.shopify\.com/.test(url)
    ? url.replace(/([?&])(width|height)=\d+/g, `$1$2=${size}`).replace(/([?&])crop=[^&]*&?/, '$1')
    : url;

export const shopifyService = () => {
  const get = async (url: URL) => {
    try {
      return await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (Returnsmith)' } });
    } catch {
      throw new HttpError(502, `Could not reach ${url.hostname}`);
    }
  };

  const toOrigin = (input: string) => {
    try {
      return new URL(new URL(/^https?:\/\//.test(input) ? input : `https://${input}`).origin);
    } catch {
      throw new HttpError(400, `"${input}" is not a valid URL`);
    }
  };

  const toProduct = (origin: URL) => (p: ShopifyProduct): Product => ({
    id: String(p.id),
    title: p.title,
    productType: p.product_type,
    imageUrl: p.images[0]?.src ?? null,
    price: toPrice(p.variants[0].price) ?? 0,
    compareAtPrice: toPrice(p.variants[0].compare_at_price),
    url: p.handle ? new URL(`/products/${p.handle}`, origin).toString() : null,
  });

  /** Inline styles plus the theme's own stylesheets, capped in number and size. */
  const collectCss = async ($: cheerio.CheerioAPI, origin: URL) => {
    const chunks: Array<{ css: string; base: URL }> = [{ css: $('style').text(), base: origin }];
    const links = $('link[rel="stylesheet"][href]')
      .map((_, el) => $(el).attr('href'))
      .get()
      .map((href) => safeUrl(href, origin))
      .filter((href): href is string => !!href && new URL(href).hostname === origin.hostname && /\/cdn\/shop\/t\//.test(href))
      .slice(0, MAX_STYLESHEETS);
    for (const href of links) {
      try {
        const response = await fetch(href, { signal: AbortSignal.timeout(10000) });
        const css = await response.text();
        if (css.length <= MAX_CSS_BYTES) chunks.push({ css, base: new URL(href) });
      } catch {
        // A stylesheet we cannot read only means fewer fonts.
      }
    }
    return chunks;
  };

  const importStore = async (input: string) => {
    const home = await get(toOrigin(input));
    if (new URL(home.url).pathname.startsWith('/password')) throw new HttpError(422, 'This store is password-protected');
    const origin = new URL(new URL(home.url).origin);
    const $ = cheerio.load(await home.text());
    const absolute = (src?: string) => (src ? new URL(src, origin).toString().replace(/^http:/, 'https:') : null);

    const body = (await (await get(new URL('/products.json?limit=250', origin))).json().catch(() => null)) as { products?: ShopifyProduct[] } | null;
    if (!body?.products?.length) throw new HttpError(422, `${origin.hostname} is not a public Shopify store`);
    const cart = (await (await get(new URL('/cart.js', origin))).json().catch(() => ({}))) as { currency?: string };

    const headerLogo = absolute($('.header__heading-logo').first().attr('src') ?? $('header [class*="logo"] img').first().attr('src'));
    const favicon = absolute($('link[rel~="icon"]').first().attr('href') ?? $('link[rel="shortcut icon"]').first().attr('href'));

    const cssChunks = await collectCss($, origin);
    const faces = cssChunks.flatMap(({ css, base }) => parseFontFaces(css, base));
    const fonts = pickFonts(cssChunks.map((c) => c.css).join('\n'), faces);

    const brand: Brand = {
      name: $('meta[property="og:site_name"]').attr('content') ?? origin.hostname.replace(/^www\./, ''),
      logoUrl: headerLogo ?? absolute($('header img').first().attr('src')),
      color: $('meta[name="theme-color"]').attr('content') ?? '#111111',
      faviconUrl: favicon ? resizeShopifyImage(favicon, 96) : null,
      fonts,
    };
    const signals: BrandSignals = {
      title: $('title').first().text().trim(),
      themeLogo: headerLogo,
      logoCandidates: [
        headerLogo,
        ...$('header img, [class*="logo"] img').map((_, el) => absolute($(el).attr('src'))).get(),
        absolute($('meta[property="og:image"]').attr('content')),
        absolute($('link[rel="apple-touch-icon"]').attr('href')),
      ]
        .filter((url, index, all): url is string => !!url && all.indexOf(url) === index)
        .slice(0, 6),
      themeColor: brand.color,
      cssColors: [...$('style').text().matchAll(/--[\w-]*(?:color|button|accent)[\w-]*\s*:\s*[^;}]+/gi)].map((m) => m[0]).slice(0, 30),
    };

    return {
      origin,
      currency: cart.currency ?? 'USD',
      brand,
      signals,
      products: body.products.filter((p) => p.variants.length).map(toProduct(origin)),
    };
  };

  return { importStore };
};
