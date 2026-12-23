import { AiConversation } from "./ai-conversation.entity";
import { ConversationSummary } from "./conversation-summary.entity";
import { Order } from "./order.entity";
import { ReturnRequest } from "./return-request.entity";
import { Store } from "./store.entity";
import { TestCase } from "./test-case.entity";

export { AiConversation, ConversationSummary, Order, ReturnRequest, Store, TestCase };

export const entities = [
  Store,
  AiConversation,
  ConversationSummary,
  TestCase,
  Order,
  ReturnRequest,
];
