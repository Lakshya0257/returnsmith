import type { Server } from 'socket.io';
import type { AgentEvent, Brand, ClientToServerEvents, ReturnRecord, ServerToClientEvents, Store } from '@shared/types';
import { agentSession } from '@/agents/session';

let io: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

export const bindSocketServer = (server: Server<ClientToServerEvents, ServerToClientEvents>) => {
  io = server;
};

const agentEvent = (eventType: AgentEvent['eventType'], reasoning: string): AgentEvent => ({
  eventType,
  timestamp: new Date().toISOString(),
  reasoning,
});

export const emitter = {
  agentStarted: (storeId: string) => {
    agentSession.start(storeId);
    io?.to(storeId).emit('agent_event', agentEvent('processing_started', storeId));
  },
  agentContent: (storeId: string, text: string) => {
    agentSession.append(storeId, text);
    io?.to(storeId).emit('agent_event', agentEvent('streaming_content', text));
  },
  agentCompleted: (storeId: string, message: string) => {
    agentSession.finish(storeId);
    io?.to(storeId).emit('agent_event', agentEvent('streaming_complete', message));
  },
  replay: (socketId: string, storeId: string) => {
    if (!agentSession.isRunning(storeId)) return;
    io?.to(socketId).emit('agent_event', agentEvent('processing_started', storeId));
    io?.to(socketId).emit('agent_event', agentEvent('streaming_content', agentSession.response(storeId)));
  },
  storeUpdated: (store: Store) => io?.to(store.id).emit('store_updated', store),
  brandReady: (storeId: string, brand: Brand) => io?.to(storeId).emit('brand_ready', { storeId, brand }),
  /** Tells the merchant's workspace that something in the background failed. */
  storeError: (storeId: string, message: string) => io?.to(storeId).emit('error', { message }),
  returnUpdated: (record: ReturnRecord) => io?.to(`return:${record.id}`).emit('return_updated', record),
};
