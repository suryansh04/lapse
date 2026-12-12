import mongoose from 'mongoose';
import { baseSchemaOptions } from '../../utils/schemaOptions.js';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    // Days before expiry that this alert is for; 0 means the item has expired.
    threshold: { type: Number, required: true, min: 0 },
    // Part of the unique key, so a renewed item gets fresh alerts for its new date.
    itemExpiresAt: { type: Date, required: true },
    readAt: { type: Date, default: null },
    emailedAt: { type: Date, default: null },
  },
  { ...baseSchemaOptions, timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ user: 1, item: 1, threshold: 1, itemExpiresAt: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1, _id: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
