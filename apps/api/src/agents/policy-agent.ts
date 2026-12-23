import { randomUUID } from 'node:crypto';
import { hasToolCall, stepCountIs, streamText, type ModelMessage } from 'ai';
import { model, providerOptions } from '@/agents/llm';
import { conversation } from '@/agents/conversation';
import { streamToSocket } from '@/agents/stream-handler';
import { agentSession } from '@/agents/session';
import { createPolicyTools } from '@/agents/tools/policy-tools';
import { POLICY_AGENT_PROMPT } from '@/agents/prompts/policy-agent.prompt';
import { storeService } from '@/services/store.service';
import { emitter } from '@/socket/emitter';

const MAX_STEPS = 16;

export const policyAgent = {
  async run(storeId: string, prompt: string): Promise<void> {
    if (agentSession.isRunning(storeId)) throw new Error('The agent is already working on this store');
    const store = await storeService().findById(storeId);
    const runId = randomUUID();
    emitter.agentStarted(storeId);

    try {
      const userMessage: ModelMessage = {
        role: 'user',
        content: [{ type: 'text', text: `<current_time>\n${new Date().toISOString()}\n</current_time>\n\nMerchant message:\n${prompt}` }],
      };
      await conversation.save(storeId, 'policy', runId, [userMessage]);

      const result = streamText({
        model,
        instructions: POLICY_AGENT_PROMPT(store.brand.name, store.currency),
        messages: await conversation.history(storeId, 'policy'),
        tools: createPolicyTools(storeId),
        // Asking the merchant ends the turn; their answers come as the next message.
        stopWhen: [stepCountIs(MAX_STEPS), hasToolCall('ask_questions')],
        providerOptions,
      });

      const outcome = await streamToSocket(storeId, result);
      await conversation.save(storeId, 'policy', runId, outcome.messages, outcome.inputTokens);
      await conversation.summarizeIfLarge(storeId, 'policy', outcome.inputTokens);
    } catch (error) {
      emitter.agentContent(storeId, `<part type="error">${error instanceof Error ? error.message : String(error)}</part>`);
    } finally {
      emitter.agentCompleted(storeId, 'Response streaming completed');
      emitter.storeUpdated(storeService().toResponse(await storeService().findById(storeId)));
    }
  },
};
