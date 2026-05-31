import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3000'),
  MONGODB_URI: z.string().default(process.env.DATABASE_URL || 'mongodb://localhost:27017/email_agent'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().default('6379'),
  OPENAI_API_KEY: z.string().default('mock_key_for_testing'),
  SENDGRID_API_KEY: z.string().default('mock_sendgrid_key'),
  JWT_SECRET: z.string().default('super-secret-agent-key-12345'),
  DEMO_MODE: z.string().default('false'),
  NODE_ENV: z.string().default('development'),
  GMAIL_USER: z.string().optional(),
  GMAIL_APP_PASSWORD: z.string().optional(),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Invalid environment variables:', _env.error.format());
  throw new Error('Invalid environment variables');
}

export const env = _env.data;
