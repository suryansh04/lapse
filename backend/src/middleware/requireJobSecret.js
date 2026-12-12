import { createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const sha256 = (text) => createHash('sha256').update(text).digest();
const expectedSecretHash = sha256(env.JOB_SECRET);

// Hash both sides: timingSafeEqual needs buffers of the same length.
export function requireJobSecret(req, _res, next) {
  const sentSecret = req.get('X-Job-Secret') ?? '';
  if (!timingSafeEqual(sha256(sentSecret), expectedSecretHash)) {
    throw ApiError.unauthenticated('Job secret is missing or wrong');
  }
  next();
}
