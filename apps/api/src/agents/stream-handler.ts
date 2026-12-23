import type { LanguageModelUsage, ModelMessage, TextStreamPart, ToolSet } from 'ai';
import { emitter } from '@/socket/emitter';

const escapeAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface StreamOutcome {
  messages: ModelMessage[];
  inputTokens: number;
}

interface AgentStream<TOOLS extends ToolSet> {
  fullStream: AsyncIterable<TextStreamPart<TOOLS>>;
  responseMessages: PromiseLike<ModelMessage[]>;
  totalUsage: PromiseLike<LanguageModelUsage>;
}

export const streamToSocket = async <TOOLS extends ToolSet>(storeId: string, result: AgentStream<TOOLS>): Promise<StreamOutcome> => {
  const emit = (text: string) => emitter.agentContent(storeId, text);

  for await (const part of result.fullStream) {
    switch (part.type) {
      case 'reasoning-start':
        emit('<think>');
        break;
      case 'reasoning-delta':
        emit(part.text);
        break;
      case 'reasoning-end':
        emit('</think>');
        break;
      case 'text-delta':
        emit(part.text);
        break;
      case 'text-end':
        emit('\n\n');
        break;
      case 'tool-call':
        emit(`<part type="tool-call" input="${escapeAttribute(JSON.stringify(part.input ?? {}))}">${part.toolName}</part>`);
        break;
      case 'tool-result':
        emit(`<part type="tool-result" output="${escapeAttribute(JSON.stringify(part.output ?? {}))}">${part.toolName}</part>`);
        break;
      case 'tool-error':
        emit(`<part type="tool-error">${part.toolName}</part>`);
        break;
      case 'error':
        throw part.error instanceof Error ? part.error : new Error(String(part.error));
    }
  }

  const [messages, usage] = await Promise.all([result.responseMessages, result.totalUsage]);
  return { messages, inputTokens: usage.inputTokens ?? 0 };
};
