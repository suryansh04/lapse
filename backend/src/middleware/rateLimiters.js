import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { dailyJobKey } from '../utils/dailyJobKey.js';

const MINUTE_MS = 60_000;

function createLimiter({ windowMs, limit, keyGenerator }) {
  return rateLimit({
    windowMs,
    limit,
    keyGenerator,
    standardHeaders: 'draft-6',
    legacyHeaders: false,
    handler(req, res) {
      const retryAfterSeconds = Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000);
      res.set('Retry-After', String(Math.max(retryAfterSeconds, 1)));
      res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Too many requests, try again later' },
      });
    },
  });
}

const byUser = (req) => req.user.id;

// IP + email, so one IP can't lock out every account.
export const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.email).toLowerCase()}`,
});

export const sslLookupLimiter = createLimiter({
  windowMs: MINUTE_MS,
  limit: 10,
  keyGenerator: byUser,
});

// Keyed by UTC day so yesterday's calls never block today's run.
export const jobRunLimiter = createLimiter({
  windowMs: 24 * 60 * MINUTE_MS,
  limit: 2,
  keyGenerator: dailyJobKey,
});

const readLimiter = createLimiter({ windowMs: MINUTE_MS, limit: 300, keyGenerator: byUser });
const writeLimiter = createLimiter({ windowMs: MINUTE_MS, limit: 60, keyGenerator: byUser });

export function userLimiter(req, res, next) {
  const limiter = req.method === 'GET' ? readLimiter : writeLimiter;
  return limiter(req, res, next);
}
