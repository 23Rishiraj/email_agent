import express from 'express';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { campaignRouter } from './routes/campaign.routes.js';
import { humanOverrideRouter } from './routes/humanOverride.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { verifyToken, requireAdmin } from './middlewares/auth.middleware.js';

import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/campaigns', verifyToken, campaignRouter);
app.use('/api/human-override', verifyToken, humanOverrideRouter);
app.use('/api/admin', verifyToken, requireAdmin, adminRouter);

export function startServer() {
  app.listen(env.PORT, () => {
    logger.info(`Server is running on port ${env.PORT}`);
  });
}

export default app;
