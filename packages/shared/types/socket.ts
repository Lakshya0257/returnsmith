import type { Brand, Store } from './store';
import type { ReturnRecord } from './returns';
import type { AgentEvent } from './conversation';

export interface ServerToClientEvents {
  agent_event: (event: AgentEvent) => void;
  store_updated: (store: Store) => void;
  /** Sent once the store's brand is final, so the workspace can switch to it. */
  brand_ready: (payload: { storeId: string; brand: Brand }) => void;
  return_updated: (record: ReturnRecord) => void;
  error: (payload: { message: string }) => void;
}

export interface ClientToServerEvents {
  'join-agent': (storeId: string) => void;
  'join-return': (returnId: string) => void;
  query: (payload: { storeId: string; prompt: string }) => void;
}
