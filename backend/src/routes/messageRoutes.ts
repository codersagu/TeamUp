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
import { createNotification } from '../services/notificationService.js';
import { emitDirectMessage, emitTeamMessage } from '../services/socketService.js';

export function createMessageRouter(db: DbPool = pool): Router {
  const router = Router();

  router.get(
    '/team/:teamId',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.teamId, 'Team ID');
      const userId = req.user!.userId;

      const [membership] = await db.query<RowDataPacket[]>(
        "SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ? AND status = 'active'",
        [teamId, userId]
      );
      if (membership.length === 0 && req.user!.role !== 'platform_admin') {
        throw new HttpError(403, 'Only active team members can view team messages');
      }

      const [messages] = await db.query<RowDataPacket[]>(
        `SELECT m.message_id AS messageId, m.team_id AS teamId, m.sender_id AS senderId,
                u.name AS senderName, m.content, m.sent_at AS sentAt
         FROM messages m
         JOIN users u ON u.user_id = m.sender_id
         WHERE m.team_id = ?
         ORDER BY m.sent_at ASC`,
        [teamId]
      );

      res.json({ messages });
    })
  );

  router.post(
    '/team/:teamId',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const teamId = parsePositiveInt(req.params.teamId, 'Team ID');
      const userId = req.user!.userId;
      const content = requireNonEmptyString(req.body.content, 'Message content');

      const [membership] = await db.query<RowDataPacket[]>(
        "SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ? AND status = 'active'",
        [teamId, userId]
      );
      if (membership.length === 0) {
        throw new HttpError(403, 'Only active team members can send team messages');
      }

      const [insertRes] = await db.query<ResultSetHeader>(
        'INSERT INTO messages (team_id, sender_id, content) VALUES (?, ?, ?)',
        [teamId, userId, content]
      );

      const payload = {
        messageId: insertRes.insertId,
        teamId,
        senderId: userId,
        senderName: req.user!.name,
        content,
        sentAt: new Date().toISOString(),
      };
      emitTeamMessage(teamId, payload);

      res.status(201).json({ message: payload });
    })
  );

  router.get(
    '/direct/conversations',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;
      const [rows] = await db.query<RowDataPacket[]>(
        `SELECT DISTINCT
            CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END AS peerId,
            u.name AS peerName, u.usn AS peerUsn, c.short_name AS peerCollege
         FROM messages m
         JOIN users u ON u.user_id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
         JOIN colleges c ON c.college_id = u.college_id
         WHERE m.team_id IS NULL AND (m.sender_id = ? OR m.receiver_id = ?)`,
        [userId, userId, userId, userId]
      );
      res.json({ conversations: rows });
    })
  );

  router.get(
    '/direct/:peerId',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;
      const peerId = parsePositiveInt(req.params.peerId, 'Recipient ID');

      const [messages] = await db.query<RowDataPacket[]>(
        `SELECT m.message_id AS messageId, m.sender_id AS senderId, m.receiver_id AS receiverId,
                u.name AS senderName, m.content, m.sent_at AS sentAt
         FROM messages m
         JOIN users u ON u.user_id = m.sender_id
         WHERE m.team_id IS NULL
           AND ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
         ORDER BY m.sent_at ASC`,
        [userId, peerId, peerId, userId]
      );

      res.json({ messages });
    })
  );

  router.post(
    '/direct/:peerId',
    authenticate,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user!.userId;
      const peerId = parsePositiveInt(req.params.peerId, 'Recipient ID');
      if (peerId === userId) {
        throw new HttpError(400, 'Cannot send a direct message to yourself');
      }
      const content = requireNonEmptyString(req.body.content, 'Message content');

      const [users] = await db.query<RowDataPacket[]>(
        'SELECT user_id, name FROM users WHERE user_id = ?',
        [peerId]
      );
      if (users.length === 0) {
        throw new HttpError(404, 'Recipient not found');
      }

      const [insertRes] = await db.query<ResultSetHeader>(
        'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
        [userId, peerId, content]
      );

      const payload = {
        messageId: insertRes.insertId,
        senderId: userId,
        receiverId: peerId,
        senderName: req.user!.name,
        content,
        sentAt: new Date().toISOString(),
      };
      emitDirectMessage(peerId, payload);
      emitDirectMessage(userId, payload);

      await createNotification(db, {
        userId: peerId,
        type: 'direct_message',
        title: `Message from ${req.user!.name}`,
        body: content.slice(0, 120),
        link: `/messages?peer=${userId}`,
      });

      res.status(201).json({ message: payload });
    })
  );

  return router;
}
