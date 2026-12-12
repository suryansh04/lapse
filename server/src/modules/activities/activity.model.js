import mongoose from 'mongoose';
import { baseSchemaOptions } from '../../utils/schemaOptions.js';

export const ACTIVITY_ACTIONS = [
  'created',
  'updated',
  'renewed',
  'owner_changed',
  'archived',
  'restored',
  'auto_detected',
];

const activitySchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    // null means the system made the change (for example the daily SSL check).
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    changes: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  // History is never edited, so there is no updatedAt.
  { ...baseSchemaOptions, timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ item: 1, createdAt: -1, _id: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
