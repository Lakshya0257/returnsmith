import { generateText, type ModelMessage } from 'ai';
import { In } from 'typeorm';
import type { AgentType, ChatTurn, ConversationPart } from '@shared/types';
import { dataSource } from '@/config/database';
import { AIConversation, ConversationSummary } from '@/entities';
import { model, providerOptions } from '@/agents/llm';

const conversations = () => dataSource.getRepository(AIConversation);
const conversationSummaries = () => dataSource.getRepository(ConversationSummary);

const SUMMARIZE_ABOVE_TOKENS = 150_000;

const toParts = (row: AIConversation): ConversationPart[] =>
  typeof row.content === 'string'
    ? [{ type: 'text', text: row.content }]
    : (row.content as Array<Record<string, unknown>>).flatMap((p): ConversationPart[] => {
        if (p.type === 'text') return [{ type: 'text', text: String(p.text) }];
        if (p.type === 'reasoning' && p.text) return [{ type: 'reasoning', text: String(p.text) }];
        if (p.type === 'tool-call') return [{ type: 'tool-call', toolCallId: String(p.toolCallId), toolName: String(p.toolName), input: p.input }];
        if (p.type === 'tool-result') return [{ type: 'tool-result', toolCallId: String(p.toolCallId), toolName: String(p.toolName), output: p.output }];
        return [];
      });

export const conversation = {
  async history(agentId: string, agentType: AgentType): Promise<ModelMessage[]> {
    const summaries = await conversationSummaries().find({ where: { agentId, agentType }, order: { id: 'ASC' } });
    const rows = await conversations().find({ where: { agentId, agentType, isSummarized: false }, order: { id: 'ASC' } });
    return [
      ...summaries.map((s): ModelMessage => ({ role: 'user', content: `Summary of the previous messages: ${s.summary}` })),
      ...rows.map((r) => ({ role: r.role, content: r.content }) as ModelMessage),
    ];
  },

  save: (agentId: string, agentType: AgentType, runId: string, messages: ModelMessage[], inputTokens = 0) =>
    conversations().save(messages.map((m) => conversations().create({ agentId, agentType, runId, role: m.role, content: m.content, inputTokens }))),

  async summarizeIfLarge(agentId: string, agentType: AgentType, inputTokens: number) {
    if (inputTokens < SUMMARIZE_ABOVE_TOKENS) return;
    const rows = await conversations().find({ where: { agentId, agentType, isSummarized: false }, order: { id: 'ASC' } });
    const lastRun = rows.at(-1)?.runId;
    const older = rows.filter((r) => r.runId !== lastRun);
    if (!older.length) return;
    const { text } = await generateText({
      model,
      providerOptions,
      instructions: 'Summarise this conversation between a merchant and their returns agent. Keep every rule, number and preference the merchant stated, each policy version saved, and open questions. Drop tool payloads.',
      prompt: JSON.stringify(older.map((r) => ({ role: r.role, content: r.content }))),
    });
    const summary = await conversationSummaries().save(conversationSummaries().create({ agentId, agentType, summary: text }));
    await conversations().update({ id: In(older.map((r) => r.id)) }, { isSummarized: true, summaryId: summary.id });
  },

  async chatTurns(agentId: string): Promise<ChatTurn[]> {
    const rows = await conversations().find({ where: { agentId, agentType: 'policy' }, order: { id: 'ASC' } });
    const turns: ChatTurn[] = [];
    for (const row of rows) {
      const role = row.role === 'user' ? 'merchant' : 'agent';
      const last = turns.at(-1);
      if (last && last.role === role && last.runId === row.runId) last.parts.push(...toParts(row));
      else turns.push({ id: String(row.id), runId: row.runId, role, parts: toParts(row), createdAt: row.createdAt.toISOString() });
    }
    return turns;
  },

  async merchantMessages(agentId: string): Promise<string[]> {
    const rows = await conversations().find({ where: { agentId, agentType: 'policy', role: 'user' }, order: { id: 'ASC' } });
    return rows.flatMap(toParts).flatMap((p) => (p.type === 'text' ? [p.text.replace(/^[\s\S]*?Merchant message:\n/, '')] : []));
  },
};
