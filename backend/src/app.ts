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

export function createApp(db: DbPool = pool) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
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

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  app.use(errorHandler);

  return app;
}
