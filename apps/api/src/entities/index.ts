import { AIConversation } from './AIConversation.entity';
import { ConversationSummary } from './ConversationSummary.entity';
import { Order } from './Order.entity';
import { ReturnRequest } from './ReturnRequest.entity';
import { Store } from './Store.entity';

export { AIConversation, ConversationSummary, Order, ReturnRequest, Store };

export const entities = [Store, Order, ReturnRequest, AIConversation, ConversationSummary];
