import type { Resolution } from "./enums";

export interface StoreBranding {
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
}

/** A catalogue filter. Empty = every item. */
export interface RuleMatch {
  tags?: string[];
  collections?: string[];
  productIds?: string[];
}

export interface PolicyRule {
  description: string;
  match: RuleMatch;
  eligible: boolean;
  /** Overrides the policy's return window for matching items. */
  windowDays?: number;
  /** Restocking fee in basis points (1000 = 10%). */
  restockingFeeBps?: number;
}

/** One saved version of a store's returns policy. Never edited once saved. */
export interface PolicyVersion {
  version: number;
  /** The merchant's own words this version was built from. */
  merchantStatement: string;
  returnWindowDays: number;
  allowedResolutions: Resolution[];
  /** Rules are checked in order; the first match wins. */
  rules: PolicyRule[];
  /** ISO timestamp. */
  createdAt: string;
}
