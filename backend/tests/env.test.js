import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';

// env.js checks process.env once at import, so each case needs a fresh process.
function loadEnvWith(overrides) {
  return spawnSync(
    process.execPath,
    ['--input-type=module', '-e', "import './src/config/env.js'"],
    {
      env: {
        ...process.env,
        MONGODB_URI: 'mongodb://localhost/lapse',
        JWT_SECRET: 'test-jwt-secret-that-is-at-least-32-characters',
        JOB_SECRET: 'test-job-secret-that-is-at-least-32-characters',
        CLIENT_ORIGIN: 'http://localhost:5173',
        ...overrides,
      },
      encoding: 'utf8',
    },
  );
}

describe('JWT_EXPIRES_IN', () => {
  it('accepts a number with a unit', () => {
    for (const value of ['1d', '12h', '30m']) {
      assert.equal(loadEnvWith({ JWT_EXPIRES_IN: value }).status, 0, value);
    }
  });

  it('stops the server at start for a value jsonwebtoken would misread or reject', () => {
    // "3600" would mean 3.6 seconds to jsonwebtoken, not an hour.
    for (const value of ['3600', '1 dayz', '0d', 'forever']) {
      const result = loadEnvWith({ JWT_EXPIRES_IN: value });
      assert.notEqual(result.status, 0, value);
      assert.match(result.stderr, /JWT_EXPIRES_IN/);
    }
  });
});
