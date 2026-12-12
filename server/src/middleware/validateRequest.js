import { ApiError } from '../utils/ApiError.js';

const REQUEST_PARTS = ['params', 'query', 'body'];

// Express 5 makes req.query read-only, so parsed values go to req.validated for every part.
export function validateRequest(schemas) {
  return (req, _res, next) => {
    const validated = {};
    const details = [];

    for (const part of REQUEST_PARTS) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: [part, ...issue.path].join('.'), message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      return next(ApiError.badRequest('Request data is not valid', 'VALIDATION_ERROR', details));
    }
    req.validated = validated;
    next();
  };
}
