import type { MessageRole } from "./enums";

export interface ToolCall {
  id: string;
  name: string;
  args: unknown;
}

export interface ConversationMessage {
  role: MessageRole;
  content: string;
  /** Tool calls the assistant made in this turn. */
  toolCalls?: ToolCall[];
  /** For role=tool: the call this message answers. */
  toolCallId?: string;
  /** ISO timestamp. */
  createdAt: string;
}
