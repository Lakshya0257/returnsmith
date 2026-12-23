import 'reflect-metadata';
import express from 'express';
import path from 'node:path';
import { createServer } from 'node:http';
import { env } from '@/config/env';
import { dataSource } from '@/config/database';
import { storeRoutes } from '@/routes/store.routes';
import { portalRoutes } from '@/routes/portal.routes';
import { returnRoutes } from '@/routes/return.routes';
import { errorMiddleware } from '@/middleware/error.middleware';
import { createSocketServer } from '@/socket';

const webDist = path.resolve('dist/web');

const app = express();
const server = createServer(app);

app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'success' }));
app.use('/api/stores', storeRoutes());
app.use('/api/portal', portalRoutes());
app.use('/api/returns', returnRoutes());

app.use(express.static(webDist));
app.get(/^\/(?!api|socket\.io).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));

app.use(errorMiddleware);

createSocketServer(server);

// Background work (branding, agent runs) must never take the whole server down.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection', reason);
});

dataSource.initialize().then(() => {
  server.listen(env.port, () => console.log(`Returnsmith listening on http://localhost:${env.port}`));
});
