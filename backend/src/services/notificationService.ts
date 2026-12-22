import type { DbPool } from '../config/db.js';
import { emitUserNotification } from './socketService.js';

export async function createNotification(
  db: DbPool,
  params: {
    userId: number;
    type: string;
    title: string;
    body: string;
    link?: string;
  }
): Promise<void> {
  const link = params.link ?? '';
  const [result] = await db.query(
    `INSERT INTO notifications (user_id, type, title, body, link)
     VALUES (?, ?, ?, ?, ?)`,
    [params.userId, params.type, params.title, params.body, link]
  );
  const insertId = (result as { insertId?: number }).insertId;
  emitUserNotification(params.userId, {
    notificationId: insertId ?? Date.now(),
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    link,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}
