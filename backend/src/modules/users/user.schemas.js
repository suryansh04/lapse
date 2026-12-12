import { z } from 'zod';
import { objectIdSchema } from '../../utils/objectIdSchema.js';
import { pageQueryFields } from '../../utils/pagination.js';
import { USER_ROLES } from './user.model.js';

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Must be at least 2 characters')
  .max(80, 'Must be at most 80 characters');
// Trim before the email check: z.email().trim() checks the untrimmed value.
export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
// bcrypt ignores everything after 72 bytes, so limit bytes, not characters.
export const passwordSchema = z
  .string()
  .min(8)
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Must be at most 72 bytes (fewer characters if it has non-English letters)',
  );

export const createUserSchema = z.strictObject({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(USER_ROLES).default('member'),
});

export const listUsersQuerySchema = z.strictObject({
  ...pageQueryFields,
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export const userIdParamsSchema = z.strictObject({ userId: objectIdSchema });

export const updateUserSchema = z
  .strictObject({
    name: nameSchema.optional(),
    role: z.enum(USER_ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field');

export const updateMeSchema = z
  .strictObject({
    name: nameSchema.optional(),
    emailAlerts: z.boolean().optional(),
    currentPassword: z.string().min(1).max(72).optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field')
  .refine((body) => Boolean(body.currentPassword) === Boolean(body.newPassword), {
    message: 'Send currentPassword and newPassword together',
    path: ['newPassword'],
  });
