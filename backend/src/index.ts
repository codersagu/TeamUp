import http from 'node:http';
import { createApp } from './app.js';
import { testDbConnection } from './config/db.js';
import { env } from './config/env.js';
import { ensureDatabaseInitialized } from './services/dbBootstrap.js';
import { initSocketServer } from './services/socketService.js';

const app = createApp();
const server = http.createServer(app);
initSocketServer(server);

server.listen(env.port, '0.0.0.0', async () => {
  const dbOk = await testDbConnection();
  console.log(`TeamUp backend listening on http://localhost:${env.port}`);
  console.log(
    `MySQL status: ${dbOk ? 'connected' : 'not connected (check MySQL service and env vars)'}`
  );
  if (dbOk) {
    await ensureDatabaseInitialized();
  }
});
