import { startServer } from './api/server.js';
import { logger } from './utils/logger.js';
import { connectDatabase } from './config/mongoose.js';
import { env } from './config/env.js';

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection:', reason);
});

await connectDatabase();
startServer();

if (env.DEMO_MODE === 'true') {
  logger.info('DEMO MODE: Starting mock queue workers in the main process...');
  const { startWorkers } = await import('./worker.js');
  await startWorkers();
}
