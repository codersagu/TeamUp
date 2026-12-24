import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool, testDbConnection, type DbPool } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler } from './middleware/validate.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createStudentRouter } from './routes/studentRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createTeamRouter } from './routes/teamRoutes.js';
import { createMessageRouter } from './routes/messageRoutes.js';
import { createNotificationRouter } from './routes/notificationRoutes.js';
import { createFeedbackRouter } from './routes/feedbackRoutes.js';
import { createCollegeRouter } from './routes/collegeRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveFrontendDist(): string | null {
  const candidates = [
    path.resolve(__dirname, '../../../frontend/dist'),
    path.resolve(__dirname, '../../../../frontend/dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

export function createApp(db: DbPool = pool) {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.allowedOrigins.includes(origin) || env.nodeEnv === 'production') {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    const dbConnected = await testDbConnection(db);
    res.json({
      status: 'ok',
      service: 'TeamUp API',
      sdg: 'SDG 4 — Quality Education',
      database: dbConnected ? 'connected' : 'disconnected',
    });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/students', createStudentRouter(db));
  app.use('/api/events', createEventRouter(db));
  app.use('/api/teams', createTeamRouter(db));
  app.use('/api/messages', createMessageRouter(db));
  app.use('/api/notifications', createNotificationRouter(db));
  app.use('/api/feedback', createFeedbackRouter(db));
  app.use('/api/colleges', createCollegeRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const frontendDist = resolveFrontendDist();
  if (frontendDist) {
    app.use(express.static(frontendDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ error: 'API route not found' });
    });
  }

  app.use(errorHandler);

  return app;
}
