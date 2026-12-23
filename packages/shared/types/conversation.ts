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

export const QUESTION_TYPES = ['scq', 'mcq', 'text'] as const;

/** A follow-up the agent asks through its ask_questions tool. */
export interface AgentQuestion {
  /** scq: pick one option, mcq: pick any number, text: free answer. */
  type: (typeof QUESTION_TYPES)[number];
  question: string;
  subHeading: string;
  options?: string[];
}
