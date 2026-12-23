import type { Policy } from './policy';
import type { ProofReport } from './proof';

export interface Brand {
  name: string;
  logoUrl: string | null;
  color: string;
}

export interface Product {
  id: string;
  title: string;
  productType: string;
  imageUrl: string | null;
  price: number;
  compareAtPrice: number | null;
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
  agentRunning: boolean;
}
