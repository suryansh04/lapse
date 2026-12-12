import { z } from 'zod';

export const createSessionSchema = z.strictObject({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(1).max(72),
});
