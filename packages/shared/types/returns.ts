import type { Reason, Resolution, Trigger } from './policy';

export interface ReturnLineRequest {
  lineId: string;
  quantity: number;
  resolution: Resolution;
  reason: Reason;
}

export interface LineQuote {
  lineId: string;
  title: string;
  quantity: number;
  resolution: Resolution;
  amount: number;
  allowed: Resolution[];
  blockedReason: string | null;
}

export interface Fee {
  label: string;
  amount: number;
}

export interface ReturnQuote {
  eligible: boolean;
  lines: LineQuote[];
  fees: Fee[];
  refund: number;
  charge: number;
  refundOn: Trigger;
}

export const CARRIER_EVENTS = ['carrier_scan', 'warehouse_delivery'] as const;
export type CarrierEvent = (typeof CARRIER_EVENTS)[number];

export type ReturnStatus = 'awaiting_parcel' | 'in_transit' | 'received';

export interface LedgerEntry {
  label: string;
  at: string;
}

export interface ReturnRecord {
  id: string;
  storeId: string;
  orderName: string;
  currency: string;
  quote: ReturnQuote;
  status: ReturnStatus;
  settled: boolean;
  timeline: LedgerEntry[];
  createdAt: string;
}
