import { ApiError } from './ApiError.js';

const IF_MATCH_PATTERN = /^(?:W\/)?"(\d+)"$/;

export function setItemETag(res, item) {
  res.set('ETag', `"${item.version}"`);
}

// Returns the version the client last saw, or undefined when it sent no If-Match.
export function readExpectedVersion(req) {
  const header = req.get('If-Match');
  if (!header || header === '*') return undefined;

  const match = IF_MATCH_PATTERN.exec(header.trim());
  if (!match) throw ApiError.badRequest('If-Match must be an ETag from this API, for example "3"');
  return Number(match[1]);
}
