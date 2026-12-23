import { scenarioItems, type Outcome, type Policy, type ProofReport, type Scenario, type ScenarioResult } from '@shared/types';
import { engineService } from '@/services/engine.service';
import { times, toCents } from '@/utils/money';

export const proofService = () => {
  const outcomeOf = (policy: Policy, s: Scenario): Outcome => {
    const quote = engineService().quoteReturn(policy, {
      customerTags: s.customerTags,
      daysSinceDelivery: s.daysSinceDelivery,
      lines: scenarioItems(s).map((item, i) => ({
        lineId: `L${i + 1}`,
        title: item.title,
        quantity: item.quantity,
        price: item.price,
        amount: times(item.price, item.quantity),
        onSale: item.onSale,
        productType: item.productType,
        resolution: item.resolution,
        reason: item.reason,
      })),
    });
    return quote.eligible
      ? { eligible: true, refund: quote.refund, charge: quote.charge }
      : { eligible: false, refund: 0, charge: 0 };
  };

  // Compared in whole cents: a test passes only if every amount matches to the cent.
  const matches = (expected: Outcome, actual: Outcome) =>
    expected.eligible === actual.eligible &&
    (!expected.eligible || (toCents(expected.refund) === toCents(actual.refund) && toCents(expected.charge) === toCents(actual.charge)));

  const runProof = (policy: Policy, suite: Array<{ scenario: Scenario; origin: ScenarioResult['origin'] }>): ProofReport => {
    const results = suite.map(({ scenario, origin }) => {
      const actual = outcomeOf(policy, scenario);
      return { scenario, actual, passed: matches(scenario.expect, actual), origin };
    });
    const passed = results.filter((r) => r.passed).length;
    return { passed, failed: results.length - passed, results };
  };

  return { runProof };
};
