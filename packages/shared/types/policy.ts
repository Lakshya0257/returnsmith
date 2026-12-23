export const RESOLUTIONS = ['refund', 'exchange'] as const;
export type Resolution = (typeof RESOLUTIONS)[number];

export const REASONS = ['wrong_size', 'damaged', 'not_as_described', 'changed_mind'] as const;
export type Reason = (typeof REASONS)[number];

export const TRIGGERS = ['on_request', 'carrier_scan', 'warehouse_delivery'] as const;
export type Trigger = (typeof TRIGGERS)[number];

export const FIELDS = ['customer.tags', 'item.onSale', 'item.productType', 'item.price', 'order.daysSinceDelivery', 'request.resolution', 'request.reason'] as const;
export type Field = (typeof FIELDS)[number];

export const OPS = ['eq', 'neq', 'gt', 'lt', 'includes', 'excludes'] as const;
export type Op = (typeof OPS)[number];

export interface Condition {
  field: Field;
  op: Op;
  value: string;
}

export interface Rule {
  id: string;
  description: string;
  when: Condition[];
  effect: 'deny' | 'exchange_only' | 'fee' | 'window';
  message: string | null;
  /** flat: an amount in the store currency. percent: a share of what was paid. Missing means flat. */
  feeType?: 'flat' | 'percent' | null;
  fee: number | null;
  feePer: 'item' | 'return' | null;
  windowDays: number | null;
}

export interface Policy {
  windowDays: number;
  resolutions: Resolution[];
  refundOn: Trigger;
  rules: Rule[];
  summary: string[];
}
