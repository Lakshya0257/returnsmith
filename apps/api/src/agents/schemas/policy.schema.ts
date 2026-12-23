import { z } from 'zod';
import { FIELDS, OPS, RESOLUTIONS, TRIGGERS } from '@shared/types';

export const policySchema = z.object({
  windowDays: z.number().int().min(0),
  resolutions: z.array(z.enum(RESOLUTIONS)).min(1),
  refundOn: z.enum(TRIGGERS).describe('When the refund is paid and exchanges ship'),
  rules: z.array(
    z.object({
      id: z.string(),
      description: z.string().describe('Plain sentence the merchant would recognise; also shown as the fee label'),
      when: z.array(z.object({ field: z.enum(FIELDS), op: z.enum(OPS), value: z.string() })),
      effect: z.enum(['deny', 'exchange_only', 'fee', 'window']),
      message: z.string().nullable().describe('deny: shown to the shopper'),
      feeType: z.enum(['flat', 'percent']).nullable().describe('fee: flat for an amount, percent for a share of what the shopper paid'),
      fee: z.number().min(0).nullable().describe('fee: 5 for a flat 5 €, or 15 for a 15% fee'),
      feePer: z.enum(['item', 'return']).nullable().describe('flat: charged per item or once per return; percent: of each matching item or of the matching items together'),
      windowDays: z.number().int().min(0).nullable().describe('window: days for matching items'),
    }),
  ),
  summary: z.array(z.string()).describe('The policy in short bullet points for shoppers'),
});
