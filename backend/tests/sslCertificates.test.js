import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

useTestDatabase();

// Live lookups need the internet, so these tests cover only the checks done before connecting.
describe('GET /api/v1/ssl-certificates/:domain', () => {
  it('requires login', async () => {
    const res = await api.get('/api/v1/ssl-certificates/example.com');
    assert.equal(res.status, 401);
  });

  it('returns 400 for a value that is not a domain', async () => {
    const { token } = await createTestUser();

    const res = await api.get('/api/v1/ssl-certificates/not_a_domain').set(authHeader(token));

    assert.equal(res.status, 400);
    assert.equal(res.body.error.details[0].field, 'params.domain');
  });
});
