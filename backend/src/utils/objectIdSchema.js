import { z } from 'zod';

// Lowercased, so an id compares equal to the stored one as a plain string.
export const objectIdSchema = z
  .string()
  .toLowerCase()
  .regex(/^[a-f\d]{24}$/, 'Must be a valid id');
