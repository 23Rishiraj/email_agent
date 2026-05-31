import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;

export const connectDatabase = async () => {
  try {
    let uri = env.MONGODB_URI;
    const isCloudMongo = uri && uri.startsWith('mongodb+srv');
    
    if (env.DEMO_MODE === 'true' && !isCloudMongo) {
      if (!mongoServer) {
        mongoServer = await MongoMemoryServer.create();
      }
      uri = mongoServer.getUri();
      logger.info('DEMO MODE: Using in-memory MongoDB');
    } else if (isCloudMongo) {
      logger.info('Connecting directly to cloud MongoDB Atlas...');
    }

    await mongoose.connect(uri);
    logger.info('Connected to MongoDB successfully.');

    // Programmatically drop legacy candidates unique index if it exists in MongoDB
    try {
      await mongoose.connection.db.collection('candidates').dropIndex('campaignId_1_email_1');
      logger.info('Successfully dropped legacy unique candidate index campaignId_1_email_1.');
    } catch (indexErr) {
      // index does not exist or has already been dropped
    }
  } catch (error) {
    logger.error('Failed to connect to MongoDB', error);
    process.exit(1);
  }
};
