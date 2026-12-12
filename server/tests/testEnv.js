// Imported first by setup.js, so these values exist before src/config/env.js reads them.
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://not-used-in-tests',
  JWT_SECRET: 'test-jwt-secret-that-is-at-least-32-characters',
  JOB_SECRET: 'test-job-secret-that-is-at-least-32-characters',
  CLIENT_ORIGIN: 'http://localhost:5173',
  SMTP_HOST: '',
});
