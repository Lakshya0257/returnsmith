import { round, sum } from '@/utils/money';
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

const quoteReturn = (policy: Policy, ctx: QuoteContext): ReturnQuote => {
  const lines = ctx.lines.map((line) => quoteLine(policy, ctx, line));
  const eligible = ctx.lines.filter((_, i) => !lines[i].blockedReason);

  const fees: Fee[] = rules(policy, 'fee').flatMap((rule) => {
    const hit = eligible.filter((line) => matches(rule, ctx, line));
    if (!hit.length || !rule.fee) return [];
    const amount = rule.feePer === 'item' ? round(rule.fee * hit.reduce((count, l) => count + l.quantity, 0)) : rule.fee;
    return [{ label: rule.description, amount }];
  });

  const refundable = sum(eligible.filter((l) => l.resolution === 'refund').map((l) => l.amount));
  const totalFees = sum(fees.map((f) => f.amount));

  return {
    eligible: lines.length > 0 && lines.every((l) => !l.blockedReason),
    lines,
    fees,
    refund: round(Math.max(0, refundable - totalFees)),
    charge: round(Math.max(0, totalFees - refundable)),
    refundOn: policy.refundOn,
  };
};

export const engineService = () => ({ quoteReturn });
