import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@shared/types';
import { bindSocketServer, emitter } from '@/socket/emitter';
import { policyAgent } from '@/agents/policy-agent';
import { agentSession } from '@/agents/session';

export const createSocketServer = (httpServer: HttpServer) => {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, { cors: { origin: '*' } });
  bindSocketServer(io);

  io.on('connection', (socket) => {
    socket.on('join-agent', (storeId) => {
      socket.join(storeId);
      emitter.replay(socket.id, storeId);
    });

    socket.on('join-return', (returnId) => socket.join(`return:${returnId}`));

    socket.on('query', ({ storeId, prompt }) => {
      if (!prompt?.trim()) return;
      if (agentSession.isRunning(storeId)) {
        socket.emit('error', { message: 'The agent is still working on your last message' });
        return;
      }
      socket.join(storeId);
      policyAgent.run(storeId, prompt.trim()).catch((error: unknown) => {
        console.error(`[store ${storeId}] agent run failed`, error);
        socket.emit('error', { message: error instanceof Error ? error.message : 'The agent could not run' });
      });
    });
  });

  return io;
};
