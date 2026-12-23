import type { Reason, Resolution } from './policy';

export interface Scenario {
  id: string;
  title: string;
  merchantQuote: string;
  customerTags: string[];
  item: { title: string; price: number; quantity: number; onSale: boolean; productType: string };
  daysSinceDelivery: number;
  resolution: Resolution;
  reason: Reason;
  expect: Outcome;
}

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
