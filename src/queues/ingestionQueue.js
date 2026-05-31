import { Queue, Worker } from './bullmqWrapper.js';
import { redisConnection } from './connection.js';
import { logger } from '../utils/logger.js';
import { CampaignService } from '../services/CampaignService.js';

export const ingestionQueue = new Queue('ingestionQueue', { connection: redisConnection });

export function startIngestionWorker() {
  const worker = new Worker('ingestionQueue', async job => {
    logger.info(`Processing ingestion job ${job.id}`);
    await CampaignService.processIngestionJob(job.data);
  }, { connection: redisConnection });

  worker.on('failed', (job, err) => {
    logger.error(`Ingestion job ${job.id} failed:`, err);
  });

  return worker;
}
