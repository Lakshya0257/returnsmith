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
