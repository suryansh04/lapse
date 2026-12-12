import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  // A unit is required: jsonwebtoken reads a bare "3600" as 3.6 seconds.
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^[1-9]\d*[smhdw]$/, 'Use a number and a unit (s, m, h, d or w), for example 1d')
    .default('1d'),
  JOB_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.url().transform((url) => url.replace(/\/+$/, '')),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('Lapse <alerts@example.com>'),
});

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
