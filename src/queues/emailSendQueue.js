import { Queue, Worker } from './bullmqWrapper.js';
import { redisConnection } from './connection.js';
import { logger } from '../utils/logger.js';
import { EmailService } from '../services/EmailService.js';

export const emailSendQueue = new Queue('emailSendQueue', { 
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  }
});

export function startEmailSendWorker() {
  const worker = new Worker('emailSendQueue', async job => {
    logger.info(`Processing email send job ${job.id}`);
    await EmailService.processEmailSendJob(job.data);
  }, { 
    connection: redisConnection,
    limiter: {
      max: 50,
      duration: 1000,
    }
  });

  worker.on('failed', (job, err) => {
    logger.error(`Email send job ${job.id} failed:`, err);
  });

  return worker;
}
