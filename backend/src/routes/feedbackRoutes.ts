import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, type DbPool } from '../config/db.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  asyncHandler,
  HttpError,
  parsePositiveInt,
  requireNonEmptyString,
} from '../middleware/validate.js';

export function createFeedbackRouter(db: DbPool = pool): Router {
  const router = Router();

  router.post(
    '/',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const fromUserId = req.user!.userId;
      const teamId = parsePositiveInt(req.body.teamId, 'Team ID');
      const toUserId = parsePositiveInt(req.body.toUserId, 'Teammate ID');
      const rating = Number(req.body.rating);
      const comment = typeof req.body.comment === 'string' ? req.body.comment.trim() : '';

      if (fromUserId === toUserId) {
        throw new HttpError(400, 'You cannot submit feedback for yourself');
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new HttpError(400, 'Rating must be an integer between 1 and 5');
      }

      // Business Rule 9: Feedback limited to eligible collaboration relationships
      const [shared] = await db.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM team_members
         WHERE team_id = ? AND user_id IN (?, ?) AND status = 'active'`,
        [teamId, fromUserId, toUserId]
      );
      if (Number(shared[0]?.cnt ?? 0) < 2) {
        throw new HttpError(
          403,
          'Feedback is restricted to teammates who actively collaborate in the same team'
        );
      }

      await db.query(
        `INSERT INTO feedback (team_id, from_user_id, to_user_id, rating, comment)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
        [teamId, fromUserId, toUserId, rating, comment]
      );

      res.status(201).json({ message: 'Collaboration feedback saved' });
    })
  );

  router.post(
    '/report',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const reporterId = req.user!.userId;
      const reportedUserId = parsePositiveInt(req.body.reportedUserId, 'Reported User ID');
      const reason = requireNonEmptyString(req.body.reason, 'Reason');
      const details = typeof req.body.details === 'string' ? req.body.details.trim() : '';

      if (reporterId === reportedUserId) {
        throw new HttpError(400, 'Cannot report yourself');
      }

      const [resInsert] = await db.query<ResultSetHeader>(
        `INSERT INTO reports (reporter_id, reported_user_id, reason, details, status)
         VALUES (?, ?, ?, ?, 'open')`,
        [reporterId, reportedUserId, reason, details]
      );

      res.status(201).json({
        reportId: resInsert.insertId,
        message: 'Report submitted for administrative review',
      });
    })
  );

  return router;
}
