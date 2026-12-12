import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { dailyJobKey } from '../utils/dailyJobKey.js';

const MINUTE_MS = 60_000;

function createLimiter({ windowMs, limit, keyGenerator, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs,
    limit,
    keyGenerator,
    skipSuccessfulRequests,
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

// Runs before validation, so normalize the email the same way the schema does:
// otherwise " a@b.com" would get its own 5 tries.
const loginEmail = (req) => String(req.body?.email).trim().toLowerCase();

// IP + email, so one IP can't lock out every account. Only failures count,
// so people who share an office IP and the demo account are not locked out.
export const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${loginEmail(req)}`,
  skipSuccessfulRequests: true,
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
