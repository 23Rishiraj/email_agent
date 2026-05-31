import { startIngestionWorker } from './queues/ingestionQueue.js';
import { startEmailSendWorker } from './queues/emailSendQueue.js';
import { startReplyWorker } from './queues/replyQueue.js';
import { logger } from './utils/logger.js';
import { connectDatabase } from './config/mongoose.js';
import { env } from './config/env.js';
import { ImapListenerService } from './services/ImapListenerService.js';

export const startWorkers = async () => {
  logger.info('Starting up background workers...');
  startIngestionWorker();
  startEmailSendWorker();
  startReplyWorker();
  ImapListenerService.start();
  logger.info('Workers started successfully.');
};

// Only connect and start if run directly (e.g. not imported by index.js in DEMO_MODE)
if (process.argv[1] && process.argv[1].endsWith('worker.js')) {
  if (env.DEMO_MODE !== 'true') {
    await connectDatabase();
  }
  await startWorkers();
}
