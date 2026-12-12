import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRoutes } from './routes.js';

export const app = express();

// Render sits behind one proxy. Without this, rate limits would see one IP for everyone.
app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
// Our ETag is the item version, so Express's own is off.
app.set('etag', false);

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    exposedHeaders: [
      'ETag',
      'Location',
      'Retry-After',
      'RateLimit-Limit',
      'RateLimit-Remaining',
      'RateLimit-Reset',
      'Idempotent-Replayed',
    ],
  }),
);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (_req, res) => res.json({ data: { status: 'ok' } }));
app.use('/api/v1', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
