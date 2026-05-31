import { Queue, Worker } from './bullmqWrapper.js';
import { redisConnection } from './connection.js';
import { logger } from '../utils/logger.js';
import { ReplyService } from '../services/ReplyService.js';

export const replyQueue = new Queue('replyQueue', { connection: redisConnection });

export function startReplyWorker() {
  const worker = new Worker('replyQueue', async job => {
    logger.info(`Processing reply job ${job.id}`);
    await ReplyService.processReplyJob(job.data);
  }, { connection: redisConnection });

  worker.on('failed', (job, err) => {
    logger.error(`Reply job ${job.id} failed:`, err);
  });

  return worker;
}
