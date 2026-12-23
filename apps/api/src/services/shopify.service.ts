import * as cheerio from 'cheerio';
import type { Brand, Product } from '@shared/types';
import { HttpError } from '@/utils/http-error';
import { toPrice } from '@/utils/money';

export interface BrandSignals {
  title: string;
  logoCandidates: string[];
  themeColor: string | null;
  cssColors: string[];
}

interface ShopifyProduct {
  id: number;
  title: string;
  product_type: string;
  images: Array<{ src: string }>;
  variants: Array<{ price: string; compare_at_price: string | null }>;
}

export const shopifyService = () => {
  const get = async (url: URL) => {
    try {
      return await fetch(url, { signal: AbortSignal.timeout(15000) });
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

  const toProduct = (p: ShopifyProduct): Product => ({
    id: String(p.id),
    title: p.title,
    productType: p.product_type,
    imageUrl: p.images[0]?.src ?? null,
    price: toPrice(p.variants[0].price) ?? 0,
    compareAtPrice: toPrice(p.variants[0].compare_at_price),
  });

  const importStore = async (input: string) => {
    const home = await get(toOrigin(input));
    if (new URL(home.url).pathname.startsWith('/password')) throw new HttpError(422, 'This store is password-protected');
    const origin = new URL(new URL(home.url).origin);
    const $ = cheerio.load(await home.text());
    const absolute = (src?: string) => (src ? new URL(src, origin).toString().replace(/^http:/, 'https:') : null);

    const body = (await (await get(new URL('/products.json?limit=250', origin))).json().catch(() => null)) as { products?: ShopifyProduct[] } | null;
    if (!body?.products?.length) throw new HttpError(422, `${origin.hostname} is not a public Shopify store`);
    const cart = (await (await get(new URL('/cart.js', origin))).json().catch(() => ({}))) as { currency?: string };

    const brand: Brand = {
      name: $('meta[property="og:site_name"]').attr('content') ?? origin.hostname.replace(/^www\./, ''),
      logoUrl: absolute($('header img').first().attr('src')),
      color: $('meta[name="theme-color"]').attr('content') ?? '#111111',
    };
    const signals: BrandSignals = {
      title: $('title').first().text().trim(),
      logoCandidates: [
        ...$('header img, [class*="logo"] img').map((_, el) => absolute($(el).attr('src'))).get(),
        absolute($('meta[property="og:image"]').attr('content')),
        absolute($('link[rel="apple-touch-icon"]').attr('href')),
      ].filter((url): url is string => !!url).slice(0, 6),
      themeColor: brand.color,
      cssColors: [...$('style').text().matchAll(/--[\w-]*(?:color|button|accent)[\w-]*\s*:\s*[^;}]+/gi)].map((m) => m[0]).slice(0, 30),
    };

    return {
      origin,
      currency: cart.currency ?? 'USD',
      brand,
      signals,
      products: body.products.filter((p) => p.variants.length).map(toProduct),
    };
  };

  return { importStore };
};
