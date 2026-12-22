import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function runSqlFile(connection: mysql.Connection, filePath: string): Promise<void> {
  const sql = await fs.readFile(filePath, 'utf-8');
  await connection.query(sql);
}

async function main(): Promise<void> {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';

  console.log(`Connecting to MySQL at ${host}:${port} as '${user}'...`);
  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  } as mysql.ConnectionOptions);

  try {
    const dbDir = path.resolve(__dirname, '../../db');
    await runSqlFile(connection, path.join(dbDir, 'schema.sql'));
    console.log('Applied db/schema.sql');
    await runSqlFile(connection, path.join(dbDir, 'seed.sql'));
    console.log('Applied db/seed.sql');
    console.log('TeamUp MySQL database initialized successfully.');
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Failed to initialize MySQL database:', err.message);
  process.exit(1);
});
