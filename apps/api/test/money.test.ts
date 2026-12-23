import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Policy, Scenario } from '@shared/types';
import { allocate, round, sum, times, toCents } from '@/utils/money';
import { engineService } from '@/services/engine.service';
import { proofService } from '@/services/proof.service';

const policy = (rules: Policy['rules'] = []): Policy => ({ windowDays: 30, resolutions: ['refund', 'exchange'], refundOn: 'carrier_scan', rules, summary: [] });

const fee = (amount: number, feePer: 'item' | 'return', when: Policy['rules'][number]['when'] = []): Policy['rules'][number] => ({
  id: `fee-${amount}-${feePer}`,
  description: 'Return fee',
  when,
  effect: 'fee',
  message: null,
  fee: amount,
  feePer,
  windowDays: null,
});

const line = (price: number, quantity = 1, resolution: 'refund' | 'exchange' = 'refund') => ({
  lineId: `L${price}-${quantity}`,
  title: 'Item',
  quantity,
  price,
  amount: times(price, quantity),
  onSale: false,
  productType: 'Shoes',
  resolution,
  reason: 'changed_mind' as const,
});

const quote = (p: Policy, lines: ReturnType<typeof line>[], customerTags: string[] = []) =>
  engineService().quoteReturn(p, { customerTags, daysSinceDelivery: 3, lines });

describe('money helpers', () => {
  it('rounds from the decimal digits, half away from zero', () => {
    assert.equal(toCents(1.005), 101);
    assert.equal(toCents(2.675), 268);
    assert.equal(toCents(-1.005), -101);
    assert.equal(round(0.1 + 0.2), 0.3);
  });

  it('adds many amounts without drift', () => {
    assert.equal(sum(Array(10).fill(0.1)), 1);
    assert.equal(sum([19.99, 0.01, 80]), 100);
  });

  it('multiplies prices by quantities exactly', () => {
    assert.equal(times(19.99, 3), 59.97);
    assert.equal(times(0.1, 3), 0.3);
  });

  it('splits a total into whole cents that add back up', () => {
    const parts = allocate(10, [1, 1, 1]);
    assert.deepEqual(parts, [3.34, 3.33, 3.33]);
    assert.equal(sum(parts), 10);
    const discount = allocate(15.55, [258, 69, 19.99]);
    assert.equal(sum(discount), 15.55);
  });
});

describe('engine quotes', () => {
  it('deducts a per-return fee from the refund', () => {
    const q = quote(policy([fee(5, 'return')]), [line(258)]);
    assert.equal(q.refund, 253);
    assert.equal(q.charge, 0);
  });

  it('charges a per-item fee for every unit, to the cent', () => {
    const q = quote(policy([fee(0.1, 'item')]), [line(19.99, 3)]);
    assert.deepEqual(q.fees, [{ label: 'Return fee', amount: 0.3 }]);
    assert.equal(q.refund, 59.67);
  });

  it('charges the shopper when fees exceed the refund, as on an exchange', () => {
    const q = quote(policy([fee(5, 'return')]), [line(80, 1, 'exchange')]);
    assert.equal(q.refund, 0);
    assert.equal(q.charge, 5);
  });

  it('skips a fee whose condition does not hold', () => {
    const memberFree = fee(5, 'return', [{ field: 'customer.tags', op: 'excludes', value: 'member' }]);
    assert.equal(quote(policy([memberFree]), [line(59)], ['member']).refund, 59);
    assert.equal(quote(policy([memberFree]), [line(59)], []).refund, 54);
  });
});

describe('proof', () => {
  const scenario = (refund: number): Scenario => ({
    id: 's1',
    title: 'Non-member refund',
    merchantQuote: '5 € for everyone else',
    customerTags: [],
    item: { title: 'Item', price: 19.99, quantity: 3, onSale: false, productType: 'Shoes' },
    daysSinceDelivery: 3,
    resolution: 'refund',
    reason: 'changed_mind',
    expect: { eligible: true, refund, charge: 0 },
  });

  it('passes when the refund matches to the cent', () => {
    const report = proofService().runProof(policy([fee(5, 'return')]), [{ scenario: scenario(54.97), origin: 'new' }]);
    assert.equal(report.passed, 1);
  });

  it('fails when the refund is off by one cent', () => {
    const report = proofService().runProof(policy([fee(5, 'return')]), [{ scenario: scenario(54.96), origin: 'new' }]);
    assert.equal(report.failed, 1);
  });
});
