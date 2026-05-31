import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { jest } from '@jest/globals';

let mongoServer;

// Mock BullMQ so we don't need Redis
jest.mock('bullmq', () => {
  return {
    Queue: jest.fn().mockImplementation(() => ({
      add: jest.fn(),
      addBulk: jest.fn(),
    })),
    Worker: jest.fn(),
  };
});

// Mock Redis connection
jest.mock('../src/queues/connection.js', () => ({
  redisConnection: {}
}));

beforeAll(async () => {
  const isDemo = process.env.DEMO_MODE !== 'false';
  const baseUri = process.env.DATABASE_URL || process.env.MONGODB_URI;
  const isLocalhost = baseUri && (baseUri.includes('localhost') || baseUri.includes('127.0.0.1'));
  
  if (!isDemo && baseUri && !isLocalhost) {
    let testUri = baseUri;
    if (testUri.endsWith('/')) {
      testUri += 'email_agent_test';
    } else {
      try {
        const urlObj = new URL(testUri);
        urlObj.pathname = '/email_agent_test';
        testUri = urlObj.toString();
      } catch (e) {
        testUri += '/email_agent_test';
      }
    }
    await mongoose.connect(testUri);
    console.log('Connected to cloud MongoDB Atlas test database successfully.');
  } else {
    // If in demo mode or using local MongoDB, use MongoMemoryServer to run tests completely in-memory
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});
