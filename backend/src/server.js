import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initFirebaseAdmin } from './config/firebase.js';
import { seedCatalogue } from './services/seedService.js';
import { startRetentionCleanupJob } from './jobs/retentionCleanup.js';
import { createApp } from './app.js';

async function bootstrap() {
  initFirebaseAdmin();
  await connectDB();
  await seedCatalogue();
  startRetentionCleanupJob(60);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[server] OmniAI Backend running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
