import type { Resolution } from './policy';

export interface OrderLine {
  id: string;
  title: string;
  imageUrl: string | null;
  productType: string;
  quantity: number;
  price: number;
  paid: number;
  onSale: boolean;
  /** The product page on the storefront, to buy it again. */
  productUrl?: string | null;
}

export interface Order {
  id: string;
  name: string;
  customer: { name: string; email: string; tags: string[] };
  currency: string;
  lines: OrderLine[];
  discount: number;
  deliveredAt: string;
}

export interface PortalOrder extends Order {
  options: Record<string, { remaining: number; allowed: Resolution[]; blockedReason: string | null }>;
}
