import mongoose from 'mongoose';
import { z } from 'zod';
import { ApiError } from './ApiError.js';

const limitSchema = z.coerce.number().int().min(1).max(100).default(20);

export const pageQueryFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: limitSchema,
};

export const cursorQueryFields = {
  cursor: z.string().max(200).optional(),
  limit: limitSchema,
};

export function buildPageMeta({ page, limit, total }) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

export function encodeCursor(doc) {
  const payload = { createdAt: doc.createdAt.toISOString(), id: doc._id.toString() };
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

function decodeCursor(cursor) {
  try {
    const { createdAt, id } = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime()) || !mongoose.isValidObjectId(id)) throw new Error();
    return { createdAt: date, id: new mongoose.Types.ObjectId(id) };
  } catch {
    throw ApiError.badRequest('Cursor is not valid');
  }
}

// Newest first. The _id tie-breaker keeps rows with the same createdAt from being skipped.
export function buildCursorFilter(cursor) {
  if (!cursor) return {};
  const { createdAt, id } = decodeCursor(cursor);
  return {
    $or: [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }],
  };
}

export const newestFirstSort = { createdAt: -1, _id: -1 };

// Callers fetch limit + 1 rows; the extra row only tells us whether another page exists.
export function buildCursorPage(docs, limit) {
  const hasMore = docs.length > limit;
  const pageDocs = hasMore ? docs.slice(0, limit) : docs;
  const nextCursor = hasMore ? encodeCursor(pageDocs.at(-1)) : null;
  return { docs: pageDocs, meta: { nextCursor, hasMore } };
}
