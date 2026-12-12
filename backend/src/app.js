import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRoutes } from './routes.js';

export const app = express();

// Render runs the app behind one proxy; without this every user shares the proxy's IP
// and rate limits would apply to everyone at once.
app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
// Express adds its own ETag to every response; ours carries the item version instead.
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
