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

const VALID_CATEGORIES = new Set(['Hackathon', 'Coding', 'Sports', 'Cultural', 'Project']);

export function createEventRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const collegeId = req.query.collegeId ? Number(req.query.collegeId) : null;

      const conditions: string[] = ['1=1'];
      const params: unknown[] = [];

      if (q) {
        conditions.push('(e.title LIKE ? OR e.description LIKE ? OR e.organizer LIKE ? OR e.venue LIKE ?)');
        const like = `%${q}%`;
        params.push(like, like, like, like);
      }
      if (category && VALID_CATEGORIES.has(category)) {
        conditions.push('e.category = ?');
        params.push(category);
      }
      if (status && ['open', 'upcoming', 'closed'].includes(status)) {
        conditions.push('e.status = ?');
        params.push(status);
      }
      if (collegeId && Number.isInteger(collegeId)) {
        conditions.push('(e.college_id = ? OR e.college_id IS NULL)');
        params.push(collegeId);
      }

      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT e.event_id AS eventId, e.title, e.category,
                DATE_FORMAT(e.event_date, '%Y-%m-%d') AS eventDate,
                e.venue, e.description, e.eligibility,
                e.min_team_size AS minTeamSize, e.max_team_size AS maxTeamSize,
                e.organizer, e.college_id AS collegeId, c.short_name AS collegeShortName,
                e.created_by AS createdBy, e.status, e.created_at AS createdAt,
                COUNT(DISTINCT t.team_id) AS teamsCount,
                COALESCE(SUM(CASE WHEN tr.status = 'open' THEN GREATEST(tr.slots_needed - tr.slots_filled, 0) ELSE 0 END), 0) AS openVacanciesCount
         FROM events e
         LEFT JOIN colleges c ON c.college_id = e.college_id
         LEFT JOIN teams t ON t.event_id = e.event_id
         LEFT JOIN team_requirements tr ON tr.team_id = t.team_id
         WHERE ${conditions.join(' AND ')}
         GROUP BY e.event_id
         ORDER BY e.event_date ASC`,
        params
      );

      res.json({ events: rows });
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const eventId = parsePositiveInt(req.params.id, 'Event ID');

      const [events] = await db.query<RowDataPacket[]>(
        `SELECT e.event_id AS eventId, e.title, e.category,
                DATE_FORMAT(e.event_date, '%Y-%m-%d') AS eventDate,
                e.venue, e.description, e.eligibility,
                e.min_team_size AS minTeamSize, e.max_team_size AS maxTeamSize,
                e.organizer, e.college_id AS collegeId, c.name AS collegeName,
                e.created_by AS createdBy, u.name AS createdByName, e.status
         FROM events e
         LEFT JOIN colleges c ON c.college_id = e.college_id
         LEFT JOIN users u ON u.user_id = e.created_by
         WHERE e.event_id = ?`,
        [eventId]
      );

      if (events.length === 0) {
        throw new HttpError(404, 'Event not found');
      }

      const [teams] = await db.query<RowDataPacket[]>(
        `SELECT t.team_id AS teamId, t.team_name AS teamName, t.description, t.max_members AS maxMembers,
                t.status, u.name AS leaderName, t.leader_id AS leaderId, c.short_name AS collegeShortName,
                COUNT(DISTINCT CASE WHEN tm.status = 'active' THEN tm.user_id END) AS currentMembers
         FROM teams t
         JOIN users u ON u.user_id = t.leader_id
         JOIN colleges c ON c.college_id = t.college_id
         LEFT JOIN team_members tm ON tm.team_id = t.team_id
         WHERE t.event_id = ?
         GROUP BY t.team_id
         ORDER BY t.created_at DESC`,
        [eventId]
      );

      const teamIds = teams.map((t) => Number(t.teamId));
      const reqMap = new Map<number, RowDataPacket[]>();
      if (teamIds.length > 0) {
        const placeholders = teamIds.map(() => '?').join(', ');
        const [reqRows] = await db.query<RowDataPacket[]>(
          `SELECT req_id AS reqId, team_id AS teamId, role_title AS roleTitle,
                  skill_name AS skillName, slots_needed AS slotsNeeded,
                  slots_filled AS slotsFilled, is_replacement AS isReplacement, status
           FROM team_requirements
           WHERE team_id IN (${placeholders})`,
          teamIds
        );
        for (const r of reqRows) {
          const list = reqMap.get(Number(r.teamId)) ?? [];
          list.push(r);
          reqMap.set(Number(r.teamId), list);
        }
      }

      const enrichedTeams = teams.map((t) => ({
        ...t,
        requirements: reqMap.get(Number(t.teamId)) ?? [],
      }));

      res.json({ event: events[0], teams: enrichedTeams });
    })
  );

  router.post(
    '/',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const title = requireNonEmptyString(req.body.title, 'Event title');
      const category = requireNonEmptyString(req.body.category, 'Category');
      if (!VALID_CATEGORIES.has(category)) {
        throw new HttpError(400, 'Invalid event category');
      }
      const eventDate = requireNonEmptyString(req.body.eventDate, 'Event date');
      const venue = requireNonEmptyString(req.body.venue, 'Venue');
      const description = requireNonEmptyString(req.body.description, 'Description');
      const eligibility =
        typeof req.body.eligibility === 'string' && req.body.eligibility.trim()
          ? req.body.eligibility.trim()
          : 'Open to all students';
      const organizer =
        typeof req.body.organizer === 'string' && req.body.organizer.trim()
          ? req.body.organizer.trim()
          : req.user!.name;
      const minTeamSize = Math.max(1, Number(req.body.minTeamSize) || 2);
      const maxTeamSize = Math.max(minTeamSize, Number(req.body.maxTeamSize) || 4);
      const collegeId = req.body.isInterCollege ? null : req.user!.collegeId;

      const [result] = await db.query<ResultSetHeader>(
        `INSERT INTO events (title, category, event_date, venue, description, eligibility,
                             min_team_size, max_team_size, organizer, college_id, created_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
        [
          title,
          category,
          eventDate,
          venue,
          description,
          eligibility,
          minTeamSize,
          maxTeamSize,
          organizer,
          collegeId,
          req.user!.userId,
        ]
      );

      res.status(201).json({ eventId: result.insertId, message: 'Event created successfully' });
    })
  );

  return router;
}
