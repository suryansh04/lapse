import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

const REQUEST_PARTS = ['params', 'query', 'body'];
// A route without query fields still rejects unknown ones (API rule: 400 for unknown parameters).
const NO_QUERY = z.strictObject({});

// Express 5 makes req.query read-only, so parsed values go to req.validated for every part.
export function validateRequest(schemas) {
  const partSchemas = { query: NO_QUERY, ...schemas };
  return (req, _res, next) => {
    const validated = {};
    const details = [];

    for (const part of REQUEST_PARTS) {
      if (!partSchemas[part]) continue;
      const result = partSchemas[part].safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: [part, ...issue.path].join('.'), message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      return next(ApiError.invalidFields(details));
    }
    req.validated = validated;
    next();
  };
}
