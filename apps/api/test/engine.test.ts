import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Policy, Rule, Scenario } from '@shared/types';
import { times } from '@/utils/money';
import { engineService, percentOfCents } from '@/services/engine.service';
import { proofService } from '@/services/proof.service';

const policy = (rules: Rule[] = []): Policy => ({ windowDays: 30, resolutions: ['refund', 'exchange'], refundOn: 'carrier_scan', rules, summary: [] });

const fee = (amount: number, feePer: 'item' | 'return', feeType: 'flat' | 'percent' = 'flat', when: Rule['when'] = []): Rule => ({
  id: `fee-${feeType}-${amount}-${feePer}`,
  description: 'Fee',
  when,
  effect: 'fee',
  message: null,
  feeType,
  fee: amount,
  feePer,
  windowDays: null,
});

const line = (id: string, price: number, quantity = 1, resolution: 'refund' | 'exchange' = 'refund') => ({
  lineId: id,
  title: id,
  quantity,
  price,
  amount: times(price, quantity),
  onSale: false,
  productType: 'Shoes',
  resolution,
  reason: 'changed_mind' as const,
});

const quote = (p: Policy, lines: ReturnType<typeof line>[]) => engineService().quoteReturn(p, { customerTags: [], daysSinceDelivery: 3, lines });

describe('percentage fees', () => {
  it('rounds a percentage of cents half up', () => {
    assert.equal(percentOfCents(5997, 15), 900); // 8.9955 → 9.00
    assert.equal(percentOfCents(1005, 15), 151); // 1.5075 → 1.51
    assert.equal(percentOfCents(8000, 12.5), 1000);
  });

  it('takes a percentage of each matching item', () => {
    const q = quote(policy([fee(15, 'item', 'percent')]), [line('Sneaker', 19.99, 3)]);
    assert.deepEqual(q.fees, [{ label: 'Fee', amount: 9 }]);
    assert.equal(q.refund, 50.97);
  });

  it('rounds per item and per return differently, each to the cent', () => {
    const items = [line('Sock A', 0.1), line('Sock B', 0.1)];
    assert.equal(quote(policy([fee(15, 'item', 'percent')]), items).fees[0].amount, 0.04);
    assert.equal(quote(policy([fee(15, 'return', 'percent')]), items).fees[0].amount, 0.03);
  });

  it('only charges the lines its conditions match', () => {
    const refundsOnly = fee(10, 'item', 'percent', [{ field: 'request.resolution', op: 'eq', value: 'refund' }]);
    const q = quote(policy([refundsOnly]), [line('Jacket', 120), line('Shirt', 40, 1, 'exchange')]);
    assert.equal(q.fees[0].amount, 12);
    assert.equal(q.refund, 108);
  });

  it('treats a fee without a type as flat', () => {
    const legacy = { ...fee(5, 'return'), feeType: undefined };
    assert.equal(quote(policy([legacy]), [line('Tee', 25)]).refund, 20);
  });
});

describe('multi-item proofs', () => {
  const twoItems = (refund: number): Scenario => ({
    id: 'multi',
    title: 'Two items back',
    merchantQuote: '$2 per item returned',
    customerTags: [],
    daysSinceDelivery: 5,
    items: [
      { title: 'Cap', price: 30, quantity: 1, onSale: false, productType: 'Hats', resolution: 'refund', reason: 'changed_mind' },
      { title: 'Socks', price: 10, quantity: 2, onSale: false, productType: 'Socks', resolution: 'refund', reason: 'wrong_size' },
    ],
    expect: { eligible: true, refund, charge: 0 },
  });

  it('runs every item through the engine together', () => {
    // 30 + 2 × 10 = 50; $2 for each of the 3 units = 6.
    const perItem = proofService().runProof(policy([fee(2, 'item')]), [{ scenario: twoItems(44), origin: 'new' }]);
    assert.equal(perItem.passed, 1);
    const perReturn = proofService().runProof(policy([fee(2, 'return')]), [{ scenario: twoItems(48), origin: 'new' }]);
    assert.equal(perReturn.passed, 1);
  });

  it('catches a test that confuses per item with per return', () => {
    const report = proofService().runProof(policy([fee(2, 'return')]), [{ scenario: twoItems(44), origin: 'new' }]);
    assert.equal(report.failed, 1);
    assert.equal(report.results[0].actual.refund, 48);
  });

  it('still runs tests saved in the older single-item shape', () => {
    const legacy: Scenario = {
      id: 'old',
      title: 'Old test',
      merchantQuote: '$5 per return',
      customerTags: [],
      daysSinceDelivery: 3,
      item: { title: 'Tee', price: 25, quantity: 1, onSale: false, productType: 'Tops' },
      resolution: 'refund',
      reason: 'changed_mind',
      expect: { eligible: true, refund: 20, charge: 0 },
    };
    assert.equal(proofService().runProof(policy([fee(5, 'return')]), [{ scenario: legacy, origin: 'kept' }]).passed, 1);
  });
});
