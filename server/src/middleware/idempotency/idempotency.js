import { createHash } from 'node:crypto';
import { ApiError } from '../../utils/ApiError.js';
import { IdempotencyKey } from './idempotencyKey.model.js';

const KEY_PATTERN = /^[\w-]{8,100}$/;

function hashRequest(req) {
  const fingerprint = `${req.method} ${req.originalUrl} ${JSON.stringify(req.body ?? {})}`;
  return createHash('sha256').update(fingerprint).digest('hex');
}

async function findExistingRecord(scope, key, requestHash) {
  const existing = await IdempotencyKey.findOne({ scope, key });
  // The record can expire between our insert attempt and this read; then just run the request.
  if (!existing) return null;
  if (existing.requestHash !== requestHash) {
    throw new ApiError(
      422,
      'IDEMPOTENCY_KEY_REUSED',
      'Idempotency-Key was used with a different request',
    );
  }
  if (existing.state === 'processing') {
    throw ApiError.conflict(
      'REQUEST_IN_PROGRESS',
      'A request with this Idempotency-Key is still running',
    );
  }
  return existing;
}

// Only successful responses are saved. After an error the key is freed, so the client
// can fix the request and retry with the same key.
function captureResponse(res, record) {
  const sendJson = res.json.bind(res);

  async function saveThenSend(body) {
    // Save what the client gets: toJSON (id, no passwordHash) runs only when serialized.
    const sentBody = JSON.parse(JSON.stringify(body));
    const succeeded = res.statusCode >= 200 && res.statusCode < 300;
    try {
      if (succeeded) {
        await IdempotencyKey.updateOne(
          { _id: record._id },
          {
            state: 'completed',
            responseStatus: res.statusCode,
            responseBody: sentBody,
            responseLocation: res.get('Location'),
            responseETag: res.get('ETag'),
          },
        );
      } else {
        await IdempotencyKey.deleteOne({ _id: record._id });
      }
    } catch (err) {
      console.error('Failed to update idempotency key', err);
    }
    sendJson(sentBody);
  }

  res.json = (body) => {
    saveThenSend(body);
    return res;
  };
}

export async function idempotency(req, res, next) {
  const key = req.get('Idempotency-Key');
  if (!key) return next();
  if (!KEY_PATTERN.test(key)) {
    throw ApiError.badRequest('Idempotency-Key must be 8-100 letters, digits, "-" or "_"');
  }

  const scope = req.user?.id ?? 'job';
  const requestHash = hashRequest(req);

  try {
    const record = await IdempotencyKey.create({ scope, key, requestHash });
    captureResponse(res, record);
    return next();
  } catch (err) {
    if (err.code !== 11000) throw err;
  }

  const existing = await findExistingRecord(scope, key, requestHash);
  if (!existing) return idempotency(req, res, next);

  res.set('Idempotent-Replayed', 'true');
  if (existing.responseLocation) res.location(existing.responseLocation);
  if (existing.responseETag) res.set('ETag', existing.responseETag);
  return res.status(existing.responseStatus).json(existing.responseBody);
}
