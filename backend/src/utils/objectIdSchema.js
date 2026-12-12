import { z } from 'zod';

// Lowercase, so it compares equal to stored ids as a plain string.
export const objectIdSchema = z
  .string()
  .toLowerCase()
  .regex(/^[a-f\d]{24}$/, 'Must be a valid id');
