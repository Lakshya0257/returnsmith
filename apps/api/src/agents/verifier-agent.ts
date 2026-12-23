import { randomUUID } from 'node:crypto';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { REASONS, RESOLUTIONS, type Scenario, type ScenarioResult } from '@shared/types';
import { model, providerOptions } from '@/agents/llm';
import { conversation } from '@/agents/conversation';
import { VERIFIER_PROMPT } from '@/agents/prompts/verifier.prompt';

const scenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  merchantQuote: z.string(),
  customerTags: z.array(z.string()),
  daysSinceDelivery: z.number().int(),
  items: z
    .array(
      z.object({
        title: z.string(),
        price: z.number().describe('What the shopper paid per unit'),
        quantity: z.number().int().min(1),
        onSale: z.boolean(),
        productType: z.string(),
        resolution: z.enum(RESOLUTIONS),
        reason: z.enum(REASONS),
      }),
    )
    .min(1)
    .max(4)
    .describe('The items returned together in one return from one order'),
  expect: z.object({ eligible: z.boolean(), refund: z.number(), charge: z.number() }),
});

const revisionSchema = z.object({
  updated: z.array(scenarioSchema).describe('Existing tests whose outcome changes, keeping their id'),
  removed: z.array(z.string()).describe('Ids of existing tests that no longer apply'),
  added: z.array(scenarioSchema).describe('New tests, with new ids'),
});

export const verifierAgent = {
  async revise(storeId: string, storeFacts: unknown, merchantMessages: string[], existing: Scenario[], disputes: string[]) {
    const prompt = [
      `# Store\n${JSON.stringify(storeFacts)}`,
      `# What the merchant said, oldest first\n${merchantMessages.map((m, i) => `${i + 1}. ${m}`).join('\n')}`,
      `# Current tests\n${JSON.stringify(existing)}`,
      disputes.length ? `# The builder disputes\n${disputes.join('\n')}` : '',
    ].join('\n\n');

    const result = await generateText({ model, providerOptions, instructions: VERIFIER_PROMPT, prompt, output: Output.object({ schema: revisionSchema }) });
    await conversation.save(storeId, 'verifier', randomUUID(), [{ role: 'user', content: prompt }, ...result.responseMessages], result.usage.inputTokens);

    const { updated, removed, added } = result.output;
    const suite: Array<{ scenario: Scenario; origin: ScenarioResult['origin'] }> = existing
      .filter((s) => !removed.includes(s.id))
      .map((s) => {
        const change = updated.find((u) => u.id === s.id);
        return change ? { scenario: change, origin: 'updated' } : { scenario: s, origin: 'kept' };
      });
    const ids = new Set(suite.map((s) => s.scenario.id));
    for (const scenario of added) {
      const id = ids.has(scenario.id) ? `${scenario.id}-${ids.size}` : scenario.id;
      ids.add(id);
      suite.push({ scenario: { ...scenario, id }, origin: 'new' });
    }
    return suite;
  },
};
