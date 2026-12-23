export type AgentType = 'policy' | 'verifier';

export type ConversationPart =
  | { type: 'text'; text: string }
  | { type: 'reasoning'; text: string }
  | { type: 'tool-call'; toolCallId: string; toolName: string; input: unknown }
  | { type: 'tool-result'; toolCallId: string; toolName: string; output: unknown };

export interface ChatTurn {
  id: string;
  runId: string;
  role: 'merchant' | 'agent';
  parts: ConversationPart[];
  createdAt: string;
}

export interface AgentEvent {
  eventType: 'processing_started' | 'streaming_content' | 'streaming_complete';
  timestamp: string;
  reasoning: string;
}
