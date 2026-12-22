import mysql from 'mysql2/promise';
import { env } from './env.js';

export type DbPool = Pick<mysql.Pool, 'query' | 'execute' | 'getConnection'>;

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: false,
  allowPublicKeyRetrieval: true,
} as mysql.PoolOptions);

export async function testDbConnection(db: DbPool = pool): Promise<boolean> {
  try {
    await db.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
