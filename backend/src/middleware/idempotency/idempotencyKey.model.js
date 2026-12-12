import mongoose from 'mongoose';

const ONE_DAY_SECONDS = 24 * 60 * 60;

const idempotencyKeySchema = new mongoose.Schema({
  scope: { type: String, required: true },
  key: { type: String, required: true },
  requestHash: { type: String, required: true },
  state: { type: String, enum: ['processing', 'completed'], default: 'processing' },
  responseStatus: Number,
  responseBody: mongoose.Schema.Types.Mixed,
  responseLocation: String,
  responseETag: String,
  createdAt: { type: Date, default: Date.now, expires: ONE_DAY_SECONDS },
});

idempotencyKeySchema.index({ scope: 1, key: 1 }, { unique: true });

export const IdempotencyKey = mongoose.model('IdempotencyKey', idempotencyKeySchema);
