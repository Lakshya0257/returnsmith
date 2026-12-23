import { fromCents, toCents } from '@/utils/money';
import type { Condition, Fee, LineQuote, Policy, Reason, Resolution, ReturnQuote, Rule } from '@shared/types';

export interface QuoteLine {
  lineId: string;
  title: string;
  quantity: number;
  price: number;
  amount: number;
  onSale: boolean;
  productType: string;
  resolution: Resolution;
  reason: Reason;
}

export interface QuoteContext {
  customerTags: string[];
  daysSinceDelivery: number;
  lines: QuoteLine[];
}

const lower = (value: unknown) => String(value).trim().toLowerCase();

const fieldValue = (condition: Condition, ctx: QuoteContext, line: QuoteLine) =>
  ({
    'customer.tags': ctx.customerTags,
    'item.onSale': line.onSale,
    'item.productType': line.productType,
    'item.price': line.price,
    'order.daysSinceDelivery': ctx.daysSinceDelivery,
    'request.resolution': line.resolution,
    'request.reason': line.reason,
  })[condition.field];

const holds = (condition: Condition, ctx: QuoteContext, line: QuoteLine) => {
  const actual = fieldValue(condition, ctx, line);
  const value = lower(condition.value);
  const list = Array.isArray(actual) ? actual.map(lower) : [lower(actual)];
  switch (condition.op) {
    case 'eq':
    case 'includes':
      return list.includes(value);
    case 'neq':
    case 'excludes':
      return !list.includes(value);
    case 'gt':
      return Number(actual) > Number(value);
    case 'lt':
      return Number(actual) < Number(value);
  }
};

const matches = (rule: Rule, ctx: QuoteContext, line: QuoteLine) => rule.when.every((c) => holds(c, ctx, line));

const rules = (policy: Policy, effect: Rule['effect']) => policy.rules.filter((r) => r.effect === effect);

const quoteLine = (policy: Policy, ctx: QuoteContext, line: QuoteLine): LineQuote => {
  const windows = rules(policy, 'window').filter((r) => matches(r, ctx, line)).map((r) => r.windowDays ?? 0);
  const windowDays = windows.length ? Math.max(...windows) : policy.windowDays;

  const allowed = policy.resolutions.filter((resolution) => {
    const candidate = { ...line, resolution };
    if (rules(policy, 'deny').some((r) => matches(r, ctx, candidate))) return false;
    return resolution === 'exchange' || !rules(policy, 'exchange_only').some((r) => matches(r, ctx, candidate));
  });

  const deny = rules(policy, 'deny').find((r) => matches(r, ctx, line));
  const blockedReason =
    ctx.daysSinceDelivery > windowDays
      ? `The ${windowDays}-day return window has ended.`
      : deny
        ? (deny.message ?? 'This item cannot be returned.')
        : !allowed.includes(line.resolution)
          ? allowed.length
            ? `This item can only be exchanged.`
            : 'This item cannot be returned.'
          : null;

  return { lineId: line.lineId, title: line.title, quantity: line.quantity, resolution: line.resolution, amount: line.amount, allowed, blockedReason };
};

/** A percentage of an amount in cents, in integer basis points, rounded half up. */
export const percentOfCents = (cents: number, percent: number) => {
  const basisPoints = Math.round(percent * 100);
  return Math.floor((cents * basisPoints + 5_000) / 10_000);
};

const feeCentsFor = (rule: Rule, hit: QuoteLine[]) => {
  const fee = rule.fee ?? 0;
  if (rule.feeType === 'percent') {
    // Per item: a share of each matching line, rounded per line. Per return: a share of their total, rounded once.
    return rule.feePer === 'item'
      ? hit.reduce((total, line) => total + percentOfCents(toCents(line.amount), fee), 0)
      : percentOfCents(hit.reduce((total, line) => total + toCents(line.amount), 0), fee);
  }
  const unit = toCents(fee);
  return rule.feePer === 'item' ? unit * hit.reduce((count, l) => count + l.quantity, 0) : unit;
};

const quoteReturn = (policy: Policy, ctx: QuoteContext): ReturnQuote => {
  const lines = ctx.lines.map((line) => quoteLine(policy, ctx, line));
  const eligible = ctx.lines.filter((_, i) => !lines[i].blockedReason);

  // Everything below is integer cents; amounts only become decimals on the way out.
  const feeCents = rules(policy, 'fee').flatMap((rule) => {
    const hit = eligible.filter((line) => matches(rule, ctx, line));
    if (!hit.length || !rule.fee) return [];
    const cents = feeCentsFor(rule, hit);
    return cents > 0 ? [{ label: rule.description, cents }] : [];
  });

  const refundableCents = eligible.filter((l) => l.resolution === 'refund').reduce((total, l) => total + toCents(l.amount), 0);
  const totalFeeCents = feeCents.reduce((total, f) => total + f.cents, 0);
  const fees: Fee[] = feeCents.map((f) => ({ label: f.label, amount: fromCents(f.cents) }));

  return {
    eligible: lines.length > 0 && lines.every((l) => !l.blockedReason),
    lines: lines.map((l) => ({ ...l, amount: fromCents(toCents(l.amount)) })),
    fees,
    refund: fromCents(Math.max(0, refundableCents - totalFeeCents)),
    charge: fromCents(Math.max(0, totalFeeCents - refundableCents)),
    refundOn: policy.refundOn,
  };
};

export const engineService = () => ({ quoteReturn });
