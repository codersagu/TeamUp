import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool, type DbPool } from '../config/db.js';
import {
  authenticate,
  authorizeRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { asyncHandler, HttpError, parsePositiveInt } from '../middleware/validate.js';

export function createAdminRouter(db: DbPool = pool): Router {
  const router = Router();

  router.use(authenticate, authorizeRoles('college_admin', 'platform_admin'));

  router.get(
    '/overview',
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const isPlatformAdmin = req.user!.role === 'platform_admin';
      const userFilter = isPlatformAdmin ? '' : 'WHERE u.college_id = ?';
      const userParams = isPlatformAdmin ? [] : [req.user!.collegeId];

      const [users] = await db.query<RowDataPacket[]>(
        `SELECT u.user_id AS userId, u.name, u.email, u.usn, u.role,
                u.account_status AS accountStatus, u.college_id AS collegeId,
                c.short_name AS collegeShortName, u.created_at AS createdAt
         FROM users u
         JOIN colleges c ON c.college_id = u.college_id
         ${userFilter}
         ORDER BY u.created_at DESC`,
        userParams
      );

      const [reports] = await db.query<RowDataPacket[]>(
        `SELECT r.report_id AS reportId, r.reason, r.details, r.status, r.created_at AS createdAt,
                u1.name AS reporterName, u2.name AS reportedUserName, u2.user_id AS reportedUserId,
                u2.college_id AS reportedCollegeId
         FROM reports r
         JOIN users u1 ON u1.user_id = r.reporter_id
         JOIN users u2 ON u2.user_id = r.reported_user_id
         ${isPlatformAdmin ? '' : 'WHERE u2.college_id = ?'}
         ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.created_at DESC`,
        userParams
      );

      res.json({ users, reports });
    })
  );

  router.patch(
    '/users/:userId/status',
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const targetUserId = parsePositiveInt(req.params.userId, 'User ID');
      const status = req.body.status;
      if (!['active', 'suspended', 'pending'].includes(status)) {
        throw new HttpError(400, 'Invalid account status');
      }

      const [rows] = await db.query<RowDataPacket[]>(
        'SELECT college_id, role FROM users WHERE user_id = ?',
        [targetUserId]
      );
      if (rows.length === 0) {
        throw new HttpError(404, 'User not found');
      }
      if (
        req.user!.role === 'college_admin' &&
        Number(rows[0].college_id) !== req.user!.collegeId
      ) {
        throw new HttpError(403, 'College admins can only moderate students in their own college');
      }
      if (rows[0].role === 'platform_admin') {
        throw new HttpError(403, 'Cannot change platform admin account status');
      }

      await db.query('UPDATE users SET account_status = ? WHERE user_id = ?', [
        status,
        targetUserId,
      ]);

      res.json({ message: `User status updated to ${status}` });
    })
  );

  router.patch(
    '/reports/:reportId',
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const reportId = parsePositiveInt(req.params.reportId, 'Report ID');
      const status = req.body.status;
      if (!['reviewed', 'resolved', 'dismissed'].includes(status)) {
        throw new HttpError(400, 'Invalid report status');
      }

      await db.query('UPDATE reports SET status = ?, reviewed_by = ? WHERE report_id = ?', [
        status,
        req.user!.userId,
        reportId,
      ]);

      res.json({ message: `Report marked as ${status}` });
    })
  );

  return router;
}
