import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err.type === 'entity.parse.failed') {
    return ApiError.badRequest('Request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  // Other body-parser errors (they set expose): a body it cannot decode (400), or an
  // unknown charset or compression (415).
  if (err.expose && err.status === 400) {
    return ApiError.badRequest('Request body could not be read');
  }
  if (err.expose && err.status === 415) {
    return new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Request body could not be read');
  }
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`${err.path} is not valid`);
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map(({ path, message }) => ({
      field: path,
      message,
    }));
    return ApiError.invalidFields(details);
  }
  // A unique index caught a race that the service-level check missed.
  if (err.code === 11000) {
    return ApiError.conflict('DUPLICATE_KEY', 'A record with these values already exists');
  }
  return null;
}

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.path} not found`));
}

export function errorHandler(err, req, res, _next) {
  const apiError = toApiError(err);

  if (!apiError) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    return res
      .status(500)
      .json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
  }

  const { status, code, message, details } = apiError;
  return res.status(status).json({ error: { code, message, ...(details && { details }) } });
}
