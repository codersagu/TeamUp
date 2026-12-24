import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql, { type RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDbDir(): string {
  // Works from both src/services and dist/src/services
  return path.resolve(__dirname, '../../../db').includes('dist')
    ? path.resolve(__dirname, '../../../../db')
    : path.resolve(__dirname, '../../../db');
}

export function adaptSqlForDatabase(sql: string, targetDatabase: string): string {
  const safeName = targetDatabase.replace(/[^a-zA-Z0-9_]/g, '');
  return sql
    .replace(/CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS\s+`?teamup_db`?[^;]*;/gi, '')
    .replace(/USE\s+`?teamup_db`?\s*;/gi, `USE \`${safeName}\`;`);
}

export async function runSchemaAndSeed(options: { forceReset?: boolean } = {}): Promise<void> {
  const dbDir = resolveDbDir();
  const schemaRaw = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf-8');
  const seedRaw = await fs.readFile(path.join(dbDir, 'seed.sql'), 'utf-8');

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  } as mysql.ConnectionOptions);

  try {
    const safeDb = env.db.database.replace(/[^a-zA-Z0-9_]/g, '');
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${safeDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${safeDb}\`;`);

    let schemaSql = adaptSqlForDatabase(schemaRaw, safeDb);
    if (!options.forceReset) {
      schemaSql = schemaSql.replace(/DROP\s+TABLE\s+IF\s+EXISTS\s+[^;]+;/gi, '');
    }
    const seedSql = adaptSqlForDatabase(seedRaw, safeDb);

    await connection.query(schemaSql);
    await connection.query(seedSql);
  } finally {
    await connection.end();
  }
}

export async function ensureDatabaseInitialized(): Promise<void> {
  try {
    const [tables] = await pool.query<RowDataPacket[]>("SHOW TABLES LIKE 'users'");
    if (tables.length === 0) {
      console.log(`Database '${env.db.database}' has no tables yet — applying schema & seed...`);
      await runSchemaAndSeed({ forceReset: false });
      console.log(`Database '${env.db.database}' initialized with schema & seed data.`);
    }
  } catch (err) {
    console.warn(
      'Database auto-initialization skipped:',
      err instanceof Error ? err.message : String(err)
    );
  }
}
