import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, type DbPool } from '../config/db.js';
import {
  authenticate,
  authorizeRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { asyncHandler, HttpError, requireNonEmptyString } from '../middleware/validate.js';

export function createCollegeRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const [colleges] = await db.query<RowDataPacket[]>(
        `SELECT c.college_id AS collegeId, c.name, c.short_name AS shortName,
                c.email_domain AS emailDomain, c.city, c.description,
                c.allow_cross_college AS allowCrossCollege,
                COUNT(DISTINCT u.user_id) AS studentCount,
                COUNT(DISTINCT t.team_id) AS teamCount
         FROM colleges c
         LEFT JOIN users u ON u.college_id = c.college_id AND u.account_status = 'active'
         LEFT JOIN teams t ON t.college_id = c.college_id
         GROUP BY c.college_id
         ORDER BY c.name ASC`
      );
      res.json({ colleges });
    })
  );

  router.get(
    '/announcements',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const collegeId = req.query.collegeId
        ? Number(req.query.collegeId)
        : req.user!.collegeId;

      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT a.announcement_id AS announcementId, a.college_id AS collegeId,
                c.short_name AS collegeShortName, a.title, a.content,
                u.name AS authorName, a.created_at AS createdAt
         FROM announcements a
         JOIN colleges c ON c.college_id = a.college_id
         JOIN users u ON u.user_id = a.author_id
         WHERE a.college_id = ?
         ORDER BY a.created_at DESC`,
        [collegeId]
      );

      res.json({ announcements: rows });
    })
  );

  router.post(
    '/announcements',
    authenticate,
    authorizeRoles('college_admin', 'platform_admin'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const title = requireNonEmptyString(req.body.title, 'Announcement title');
      const content = requireNonEmptyString(req.body.content, 'Announcement content');
      const collegeId =
        req.user!.role === 'platform_admin' && req.body.collegeId
          ? Number(req.body.collegeId)
          : req.user!.collegeId;

      if (!Number.isInteger(collegeId) || collegeId <= 0) {
        throw new HttpError(400, 'Invalid college ID');
      }

      const [result] = await db.query<ResultSetHeader>(
        'INSERT INTO announcements (college_id, author_id, title, content) VALUES (?, ?, ?, ?)',
        [collegeId, req.user!.userId, title, content]
      );

      res.status(201).json({
        announcementId: result.insertId,
        message: 'College announcement published',
      });
    })
  );

  return router;
}
