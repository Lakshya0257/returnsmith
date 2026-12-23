import type { Policy } from './policy';
import type { ProofReport } from './proof';

/** One webfont file the storefront serves, as declared by its @font-face. */
export interface FontFace {
  src: string;
  format: string | null;
  weight: string;
  style: string;
}

export interface BrandFont {
  family: string;
  faces: FontFace[];
}

export interface BrandFonts {
  body: BrandFont | null;
  /** A heavier cut of the body family, for themes that ship weights as separate families. */
  bodyBold: BrandFont | null;
  heading: BrandFont | null;
}

export interface Brand {
  name: string;
  logoUrl: string | null;
  /** Accent for buttons and links; always readable on white. */
  color: string;
  /** Main text colour of the storefront. */
  textColor?: string | null;
  /** A light tint the storefront uses for panels and page backgrounds. */
  surfaceColor?: string | null;
  faviconUrl?: string | null;
  fonts?: BrandFonts | null;
}

export interface Product {
  id: string;
  title: string;
  productType: string;
  imageUrl: string | null;
  price: number;
  compareAtPrice: number | null;
  /** The product page on the storefront. */
  url?: string | null;
}

export interface PolicyVersion {
  number: number;
  policy: Policy;
  proof: ProofReport | null;
  createdAt: string;
}

export interface Store {
  id: string;
  slug: string;
  url: string;
  currency: string;
  brand: Brand;
  products: Product[];
  versions: PolicyVersion[];
  publishedVersion: number | null;
  /** False until the storefront's logo, colours and fonts have been read. */
  brandReady: boolean;
  agentRunning: boolean;
}
