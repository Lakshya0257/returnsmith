import { tool } from 'ai';
import { z } from 'zod';
import { QUESTION_TYPES } from '@shared/types';
import { dataSource } from '@/config/database';
import { Order, type Store } from '@/entities';
import { storeService } from '@/services/store.service';
import { returnService } from '@/services/return.service';
import { proofService } from '@/services/proof.service';
import { demoDataService } from '@/services/demo-data.service';
import { policySchema } from '@/agents/schemas/policy.schema';
import { conversation } from '@/agents/conversation';
import { verifierAgent } from '@/agents/verifier-agent';

const storeFacts = async (store: Store) => {
  const orders = await dataSource.getRepository(Order).findBy({ storeId: store.id });
  return {
    currency: store.currency,
    productTypes: [...new Set(store.products.map((p) => p.productType).filter(Boolean))].slice(0, 20),
    sampleProducts: store.products.slice(0, 10).map(({ title, productType, price, compareAtPrice }) => ({ title, productType, price, compareAtPrice })),
    productsOnSale: store.products.filter((p) => p.compareAtPrice && p.compareAtPrice > p.price).length,
    demoCustomers: [...new Map(orders.map((o) => [o.customer.email, o.customer])).values()],
  };
};

export const createPolicyTools = (storeId: string) => ({
  get_store: tool({
    description: 'Catalogue facts, the current policy and the demo customers.',
    inputSchema: z.object({}),
    execute: async () => {
      const store = await storeService().findById(storeId);
      return {
        ...(await storeFacts(store)),
        currentPolicy: store.versions.at(-1) ?? null,
        liveVersion: store.publishedVersion,
        versions: store.versions.map((v) => ({
          number: v.number,
          live: v.number === store.publishedVersion,
          savedAt: v.createdAt,
          proof: v.proof ? { passed: v.proof.passed, failed: v.proof.failed } : null,
          summary: v.policy.summary,
        })),
      };
    },
  }),

  save_policy: tool({
    description: 'Save the complete returns policy as a new version. The only way to store the merchant’s preferences.',
    inputSchema: z.object({ policy: policySchema }),
    execute: async ({ policy }) => {
      const store = await storeService().findById(storeId);
      const number = (store.versions.at(-1)?.number ?? 0) + 1;
      store.versions = [...store.versions, { number, policy, proof: null, createdAt: new Date().toISOString() }];
      await storeService().saveStore(store);
      await demoDataService().addMissingTags(storeId, policy);
      return { saved: true, version: number };
    },
  }),

  run_proof: tool({
    description: 'Check the latest policy against test returns written independently from the merchant’s words.',
    inputSchema: z.object({ disputes: z.array(z.string()).default([]).describe('Only if a test misreads the merchant: "<test id>: <why>"') }),
    execute: async ({ disputes }) => {
      const store = await storeService().findById(storeId);
      const latest = store.versions.at(-1);
      if (!latest) return { error: 'Save a policy first.' };

      const messages = await conversation.merchantMessages(storeId);
      const needsRevision = messages.length > store.scenariosFromMessages || disputes.length > 0 || !store.scenarios.length;
      const suite = needsRevision
        ? await verifierAgent.revise(storeId, await storeFacts(store), messages, store.scenarios, disputes)
        : store.scenarios.map((scenario) => ({ scenario, origin: 'kept' as const }));

      const proof = proofService().runProof(latest.policy, suite);
      store.scenarios = suite.map((s) => s.scenario);
      store.scenariosFromMessages = messages.length;
      store.versions = store.versions.map((v) => (v.number === latest.number ? { ...v, proof } : v));
      await storeService().saveStore(store);

      return {
        passed: proof.passed,
        failed: proof.failed,
        failures: proof.results.filter((r) => !r.passed).map((r) => ({ ...r.scenario, actual: r.actual })),
      };
    },
  }),

  ask_questions: tool({
    description:
      'The only way to ask the merchant anything. Shows them a short questionnaire in the chat. Use it only when their words leave a gap that would change who can return or how much money moves. Your turn ends here: their answers arrive as the next message.',
    inputSchema: z.object({
      questions: z
        .array(
          z.object({
            type: z.enum(QUESTION_TYPES).describe('scq: pick one option, mcq: pick any number of options, text: a free answer'),
            question: z.string().describe('One short question in plain words'),
            subHeading: z.string().describe('One line on why it matters for the portal or the money'),
            options: z.array(z.string()).optional().describe('Two to five concrete answers; required for scq and mcq'),
          }),
        )
        .min(1)
        .max(4),
    }),
    execute: async ({ questions }) => {
      const missing = questions.filter((q) => q.type !== 'text' && (!q.options || q.options.length < 2));
      if (missing.length) return { shown: false, error: `Give at least two options for: ${missing.map((q) => q.question).join('; ')}` };
      return { shown: true, note: 'The merchant sees these questions now. Stop and wait for their answers in the next message.' };
    },
  }),

  get_version: tool({
    description: 'The full policy and proof result of one saved version, to compare versions or bring back an earlier rule.',
    inputSchema: z.object({ version: z.number().int().min(1) }),
    execute: async ({ version }) => {
      const store = await storeService().findById(storeId);
      const found = store.versions.find((v) => v.number === version);
      if (!found) return { error: `There is no version ${version}. Versions: ${store.versions.map((v) => v.number).join(', ') || 'none'}.` };
      return {
        number: found.number,
        live: found.number === store.publishedVersion,
        savedAt: found.createdAt,
        policy: found.policy,
        proof: found.proof ? { passed: found.proof.passed, failed: found.proof.failed } : null,
      };
    },
  }),

  publish_policy: tool({
    description:
      'Make a version live in the shopper portal: the latest by default, or an earlier one to roll back. Only when the merchant asks, and only for a version whose proof fully passes.',
    inputSchema: z.object({ version: z.number().int().min(1).optional().describe('Leave out to publish the latest version') }),
    execute: async ({ version }) => {
      const store = await storeService().findById(storeId);
      const target = version ? store.versions.find((v) => v.number === version) : store.versions.at(-1);
      if (!target) return { published: false, reason: version ? `There is no version ${version}` : 'No policy yet' };
      if (store.publishedVersion === target.number) return { published: true, version: target.number, note: 'Already live' };
      try {
        await storeService().publishVersion(storeId, target.number);
        return { published: true, version: target.number, previousLive: store.publishedVersion };
      } catch (error) {
        return { published: false, reason: (error as Error).message };
      }
    },
  }),

  unpublish_policy: tool({
    description: 'Take the portal out of live mode. Shoppers then see the latest draft marked as a preview. Only when the merchant asks.',
    inputSchema: z.object({}),
    execute: async () => {
      const store = await storeService().findById(storeId);
      if (store.publishedVersion === null) return { unpublished: false, reason: 'Nothing is live' };
      await storeService().unpublish(storeId);
      return { unpublished: true, wasLive: store.publishedVersion };
    },
  }),

  get_returns: tool({
    description: 'Returns shoppers have made in the portal: counts by status, money refunded and charged, and the most recent ones.',
    inputSchema: z.object({}),
    execute: async () => returnService().summarize(storeId),
  }),

  refresh_brand: tool({
    description: "Read the storefront again for its logo, colours and fonts, when the merchant says the portal does not look like their store. The workspace and portal switch to the result.",
    inputSchema: z.object({}),
    execute: async () => {
      const store = await storeService().refreshBrand(storeId);
      const { brand } = store;
      return {
        refreshed: true,
        name: brand.name,
        accent: brand.color,
        text: brand.textColor ?? null,
        surface: brand.surfaceColor ?? null,
        logo: !!brand.logoUrl,
        fonts: { body: brand.fonts?.body?.family ?? null, heading: brand.fonts?.heading?.family ?? null },
      };
    },
  }),
});
