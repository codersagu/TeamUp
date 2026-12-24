import { env } from '../src/config/env.js';
import { runSchemaAndSeed } from '../src/services/dbBootstrap.js';

async function main(): Promise<void> {
  console.log(
    `Connecting to MySQL at ${env.db.host}:${env.db.port} (db: '${env.db.database}') as '${env.db.user}'...`
  );
  await runSchemaAndSeed({ forceReset: true });
  console.log('TeamUp MySQL database initialized successfully.');
}

main().catch((err) => {
  console.error('Failed to initialize MySQL database:', err.message);
  process.exit(1);
});
