import type { Resolution } from "./enums";

export interface ReturnLine {
  variantId: string;
  quantity: number;
  reason: string;
}

/** What the money engine says the shopper gets back. All amounts in minor units. */
export interface Quote {
  resolution: Resolution;
  currency: string;
  subtotalMinor: number;
  feesMinor: number;
  totalMinor: number;
}
