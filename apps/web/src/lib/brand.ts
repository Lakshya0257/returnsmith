import type { Brand, BrandFont } from '@shared/types';

// Shared by the shopper portal and the merchant workspace, so both pick the
// same readable colours and load the store's fonts the same safe way.

export const FALLBACK_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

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

export const inkOn = (hex: string) => (contrast(hex, '#ffffff') >= contrast(hex, '#111111') ? '#ffffff' : '#111111');

/**
 * The three brand colours. A pale brand colour becomes the surface tint and is
 * never used for text or icons, so every store stays readable.
 */
export const paletteFor = (brand: Brand) => {
  const text = isHex(brand.textColor) && luminance(brand.textColor) < 0.2 ? brand.textColor : '#1c1c1c';
  const readable = isHex(brand.color) && contrast(brand.color, '#ffffff') >= 3;
  const accent = readable ? brand.color : text;
  const paleBrand = isHex(brand.color) && !readable && luminance(brand.color) > 0.6 ? brand.color : null;
  const surface = isHex(brand.surfaceColor) ? brand.surfaceColor : paleBrand;
  return { text, accent, surface };
};

export const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

// Font URLs and descriptors come from the store's own CSS, so they are checked
// again here before they are written into a stylesheet.
export const safeSrc = (src: string) => (/^https:\/\/[^\s"'()\\]+$/.test(src) ? src : null);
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

/**
 * The store's fonts under local aliases (prefix-body, prefix-bold, prefix-heading),
 * with stacks and weights to use them by.
 */
export const brandFonts = (brand: Brand, prefix: string) => {
  const fonts = brand.fonts;
  const alias = (role: string) => `"${prefix}-${role}", ${FALLBACK_FONT}`;
  return {
    css: [faceCss(fonts?.body, `${prefix}-body`), faceCss(fonts?.bodyBold, `${prefix}-bold`), faceCss(fonts?.heading, `${prefix}-heading`)].join(''),
    body: fonts?.body ? alias('body') : FALLBACK_FONT,
    bold: fonts?.bodyBold ? alias('bold') : fonts?.body ? alias('body') : FALLBACK_FONT,
    heading: fonts?.heading ? alias('heading') : fonts?.body ? alias('body') : FALLBACK_FONT,
    // Store fonts often ship each weight as its own face; asking for more would fake a bold.
    boldWeight: fonts?.bodyBold ? '400' : '650',
    headingWeight: fonts?.heading ? '400' : '700',
  };
};
