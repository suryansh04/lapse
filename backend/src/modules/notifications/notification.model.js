import mongoose from 'mongoose';
import { baseSchemaOptions } from '../../utils/schemaOptions.js';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    // 0 means expired.
    threshold: { type: Number, required: true, min: 0 },
    // Part of the unique key, so a renewed item gets new alerts.
    itemExpiresAt: { type: Date, required: true },
    readAt: { type: Date, default: null },
    emailedAt: { type: Date, default: null },
  },
  { ...baseSchemaOptions, timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ user: 1, item: 1, threshold: 1, itemExpiresAt: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1, _id: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
