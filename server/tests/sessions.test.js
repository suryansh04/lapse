import { api, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

useTestDatabase();

describe('POST /api/v1/sessions', () => {
  it('returns a token and the user without the password hash', async () => {
    const { user, password } = await createTestUser();

    const res = await api.post('/api/v1/sessions').send({ email: user.email, password });

    assert.equal(res.status, 201);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, user.email);
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.equal(res.body.data.user._id, undefined);
  });

  it('accepts the email in any letter case', async () => {
    const { user, password } = await createTestUser();

    const res = await api
      .post('/api/v1/sessions')
      .send({ email: user.email.toUpperCase(), password });

    assert.equal(res.status, 201);
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const { user } = await createTestUser();

    const wrongPassword = await api
      .post('/api/v1/sessions')
      .send({ email: user.email, password: 'wrong-password' });
    const unknownEmail = await api
      .post('/api/v1/sessions')
      .send({ email: 'nobody@example.com', password: 'wrong-password' });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(wrongPassword.body, unknownEmail.body);
  });

  it('rejects a deactivated user', async () => {
    const { user, password } = await createTestUser({ email: 'inactive@example.com' });
    user.isActive = false;
    await user.save();

    const res = await api.post('/api/v1/sessions').send({ email: user.email, password });

    assert.equal(res.status, 401);
  });

  it('returns 400 with field details for a bad body', async () => {
    const res = await api.post('/api/v1/sessions').send({ email: 'not-an-email', extra: 1 });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const fields = res.body.error.details.map((detail) => detail.field);
    assert.ok(fields.includes('body.email'));
    assert.ok(fields.includes('body.password'));
  });

  it('limits login attempts to 5 per 15 minutes for one email', async () => {
    const attempt = () =>
      api.post('/api/v1/sessions').send({ email: 'target@example.com', password: 'guess' });

    for (let i = 0; i < 5; i += 1) {
      assert.equal((await attempt()).status, 401);
    }
    const blocked = await attempt();

    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.code, 'RATE_LIMITED');
    assert.ok(Number(blocked.headers['retry-after']) > 0);
    assert.equal(blocked.headers['ratelimit-remaining'], '0');
  });
});
