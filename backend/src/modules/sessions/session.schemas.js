import { z } from 'zod';
import { emailSchema } from '../users/user.schemas.js';

export const createSessionSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(72),
});
