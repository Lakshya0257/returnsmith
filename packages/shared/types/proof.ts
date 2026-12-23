import type { Reason, Resolution } from './policy';

/** One item in a test return. price is what the shopper paid per unit. */
export interface ScenarioItem {
  title: string;
  price: number;
  quantity: number;
  onSale: boolean;
  productType: string;
  resolution: Resolution;
  reason: Reason;
}

export interface Scenario {
  id: string;
  title: string;
  merchantQuote: string;
  customerTags: string[];
  daysSinceDelivery: number;
  /** Every item returned together in this test. */
  items?: ScenarioItem[];
  /** Older single-item tests, kept readable. */
  item?: { title: string; price: number; quantity: number; onSale: boolean; productType: string };
  resolution?: Resolution;
  reason?: Reason;
  expect: Outcome;
}

/** The items of a test, whether it was saved with several items or in the older single-item shape. */
export const scenarioItems = (s: Scenario): ScenarioItem[] =>
  s.items?.length ? s.items : s.item && s.resolution && s.reason ? [{ ...s.item, resolution: s.resolution, reason: s.reason }] : [];

export interface Outcome {
  eligible: boolean;
  refund: number;
  charge: number;
}

export interface ScenarioResult {
  scenario: Scenario;
  actual: Outcome;
  passed: boolean;
  origin: 'kept' | 'updated' | 'new';
}

export interface ProofReport {
  passed: number;
  failed: number;
  results: ScenarioResult[];
}
