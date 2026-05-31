import { Queue as BullQueue, Worker as BullWorker } from 'bullmq';
import { env } from '../config/env.js';

class MockQueue {
  constructor(name) { this.name = name; }
  async add(jobName, data) {
    if (global.mockWorkers && global.mockWorkers[this.name]) {
       setTimeout(() => global.mockWorkers[this.name]({ id: Math.random().toString(), data }), 100);
    } else {
       console.warn(`Mock worker for ${this.name} not found`);
    }
  }
  async addBulk(jobs) {
    for (const job of jobs) {
      await this.add(job.name, job.data);
    }
  }
}

class MockWorker {
  constructor(name, processor) {
    if (!global.mockWorkers) global.mockWorkers = {};
    global.mockWorkers[name] = processor;
  }
  on() {}
}

export const Queue = env.DEMO_MODE === 'true' ? MockQueue : BullQueue;
export const Worker = env.DEMO_MODE === 'true' ? MockWorker : BullWorker;
