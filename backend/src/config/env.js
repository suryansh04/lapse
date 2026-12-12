import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('1d'),
  JOB_SECRET: z.string().min(32),
  // Browsers send the Origin without a trailing slash; a copied URL often has one.
  CLIENT_ORIGIN: z.url().transform((url) => url.replace(/\/+$/, '')),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('Lapse <alerts@example.com>'),
});

// Empty values in .env come through as "", which should count as "not set".
const definedValues = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== ''),
);

const result = envSchema.safeParse(definedValues);

if (!result.success) {
  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
  );
  throw new Error(`Invalid environment variables:\n${problems.join('\n')}`);
}

export const env = Object.freeze(result.data);
