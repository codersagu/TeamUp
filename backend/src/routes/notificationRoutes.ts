import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool, type DbPool } from '../config/db.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler, parsePositiveInt } from '../middleware/validate.js';

export function createNotificationRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;
      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT notification_id AS notificationId, type, title, body, link,
                is_read AS isRead, created_at AS createdAt
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 30`,
        [userId]
      );
      res.json({ notifications: rows });
    })
  );

  router.patch(
    '/:id/read',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const notificationId = parsePositiveInt(req.params.id, 'Notification ID');
      await db.query(
        'UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?',
        [notificationId, req.user!.userId]
      );
      res.json({ message: 'Notification marked as read' });
    })
  );

  router.patch(
    '/read-all',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [
        req.user!.userId,
      ]);
      res.json({ message: 'All notifications marked as read' });
    })
  );

  return router;
}
