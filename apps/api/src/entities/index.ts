import { AiConversation } from "./ai-conversation.entity";
import { ConversationSummary } from "./conversation-summary.entity";
import { Order } from "./order.entity";
import { ReturnRequest } from "./return-request.entity";
import { Store } from "./store.entity";

export { AiConversation, ConversationSummary, Order, ReturnRequest, Store };

export const entities = [
  Store,
  AiConversation,
  ConversationSummary,
  Order,
  ReturnRequest,
];
