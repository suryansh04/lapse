import mongoose from 'mongoose';
import { baseSchemaOptions } from '../../utils/schemaOptions.js';

export const USER_ROLES = ['admin', 'member'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'member' },
    isActive: { type: Boolean, default: true },
    emailAlerts: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

export const User = mongoose.model('User', userSchema);
