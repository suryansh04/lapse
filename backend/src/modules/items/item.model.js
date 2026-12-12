import mongoose from 'mongoose';
import { baseSchemaOptions } from '../../utils/schemaOptions.js';

export const ITEM_TYPES = [
  'ssl_certificate',
  'domain',
  'api_key',
  'license',
  'cloud_credit',
  'other',
];

const MAX_ALERT_DAYS = 5;

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    type: { type: String, required: true, enum: ITEM_TYPES },
    identifier: { type: String, trim: true, maxlength: 253 },
    provider: { type: String, trim: true, maxlength: 80 },
    expiresAt: { type: Date, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    alertDays: {
      type: [{ type: Number, min: 1, max: 365 }],
      default: () => [30, 7, 1],
      validate: {
        validator: (days) => days.length <= MAX_ALERT_DAYS,
        message: `alertDays can have at most ${MAX_ALERT_DAYS} values`,
      },
    },
    notes: { type: String, maxlength: 1000 },
    renewalUrl: { type: String, trim: true, maxlength: 2048 },
    autoCheck: {
      enabled: { type: Boolean, default: false },
      lastCheckedAt: Date,
      lastError: String,
    },
    archivedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  // `version` drives the ETag / If-Match check on updates.
  { ...baseSchemaOptions, versionKey: 'version' },
);

itemSchema.index({ archivedAt: 1, expiresAt: 1 });
itemSchema.index({ archivedAt: 1, owner: 1, expiresAt: 1 });
// One active item per type + identifier. Archived items and items without one are exempt.
itemSchema.index(
  { type: 1, identifier: 1 },
  {
    unique: true,
    partialFilterExpression: { archivedAt: null, identifier: { $type: 'string' } },
  },
);

export const Item = mongoose.model('Item', itemSchema);
