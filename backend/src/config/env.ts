import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function resolveDbConfig() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  if (connectionUrl) {
    try {
      const parsed = new URL(connectionUrl);
      return {
        host: parsed.hostname || 'localhost',
        port: Number(parsed.port || 3306),
        user: decodeURIComponent(parsed.username || 'root'),
        password: decodeURIComponent(parsed.password || ''),
        database: parsed.pathname.replace(/^\//, '') || 'teamup_db',
      };
    } catch {
      // Fall back to individual env variables
    }
  }

  return {
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'teamup_db',
  };
}

function resolveClientOrigins(): string[] {
  const origins = new Set<string>();
  const raw = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  for (const item of raw.split(',')) {
    const trimmed = item.trim();
    if (trimmed) origins.add(trimmed);
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    origins.add(`https://${process.env.RAILWAY_PUBLIC_DOMAIN}`);
  }
  return Array.from(origins);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientOrigin: resolveClientOrigins()[0] || 'http://localhost:5173',
  allowedOrigins: resolveClientOrigins(),
  db: resolveDbConfig(),
  jwtSecret: process.env.JWT_SECRET || 'teamup_kle_tech_dev_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};
