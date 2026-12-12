import { api, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { User } from '../src/modules/users/user.model.js';

useTestDatabase();

describe('POST /api/v1/sessions', () => {
  it('returns a token and the user without the password hash', async () => {
    const { user, password } = await createTestUser();

    const res = await api.post('/api/v1/sessions').send({ email: user.email, password });

    assert.equal(res.status, 200);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, user.email);
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.equal(res.body.data.user._id, undefined);
  });

  it('upgrades an old, slower password hash at login', async () => {
    const { user, password } = await createTestUser();
    await User.updateOne({ _id: user.id }, { passwordHash: await bcrypt.hash(password, 12) });

    const res = await api.post('/api/v1/sessions').send({ email: user.email, password });

    assert.equal(res.status, 200);
    const { passwordHash } = await User.findById(user.id).select('+passwordHash');
    assert.equal(bcrypt.getRounds(passwordHash), 10);
    assert.ok(await bcrypt.compare(password, passwordHash));
  });

  it('accepts the email in any letter case', async () => {
    const { user, password } = await createTestUser();

    const res = await api
      .post('/api/v1/sessions')
      .send({ email: user.email.toUpperCase(), password });

    assert.equal(res.status, 200);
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

  it('does not count successful logins, so a shared demo account is not locked', async () => {
    const { user, password } = await createTestUser({ email: 'shared@example.com' });

    for (let i = 0; i < 6; i += 1) {
      const res = await api.post('/api/v1/sessions').send({ email: user.email, password });
      assert.equal(res.status, 200);
    }
  });

  it('accepts an email with spaces around it', async () => {
    const { user, password } = await createTestUser({ email: 'spaces@example.com' });

    const res = await api.post('/api/v1/sessions').send({ email: `  ${user.email} `, password });

    assert.equal(res.status, 200);
  });

  it('gives no extra attempts for the same email with spaces or capitals', async () => {
    const attempt = (email) => api.post('/api/v1/sessions').send({ email, password: 'guess' });

    for (let i = 0; i < 5; i += 1) {
      assert.equal((await attempt('victim@example.com')).status, 401);
    }

    assert.equal((await attempt(' Victim@Example.com ')).status, 429);
  });
});
