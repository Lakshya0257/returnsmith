import type { Resolution } from "./enums";
import type { OrderLine } from "./order";
import type { Quote, ReturnLine } from "./return-request";

export interface TestScenario {
  daysSinceOrder: number;
  resolution: Resolution;
  orderLines: OrderLine[];
  returnLines: ReturnLine[];
}

export interface TestExpectation {
  eligible: boolean;
  totalMinor?: number;
}

/** Proof: what the money engine actually produced for a test case. */
export interface TestResult {
  passed: boolean;
  eligible: boolean;
  quote?: Quote;
  /** ISO timestamp. */
  ranAt: string;
}

/** A made-up return the verifier writes from the merchant's words. */
export interface TestCase {
  id: string;
  /** The policy version this case was written against. */
  policyVersion: number;
  /** The merchant sentence this case checks. */
  sourceQuote: string;
  scenario: TestScenario;
  expected: TestExpectation;
  /** Latest run through the money engine; absent until run. */
  result?: TestResult;
  /** ISO timestamp. */
  createdAt: string;
}
