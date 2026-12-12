import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { User } from '../src/modules/users/user.model.js';
import { IdempotencyKey } from '../src/middleware/idempotency/idempotencyKey.model.js';

useTestDatabase();

const newUserBody = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'password123' };

describe('authentication', () => {
  it('returns 401 without a token', async () => {
    const res = await api.get('/api/v1/users/me');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHENTICATED');
  });

  it('returns 401 for a token that is not valid', async () => {
    const res = await api.get('/api/v1/users/me').set(authHeader('not-a-real-token'));
    assert.equal(res.status, 401);
  });

  it('locks out a deactivated user whose token is still valid', async () => {
    const { user, token } = await createTestUser();
    await User.updateOne({ _id: user.id }, { isActive: false });

    const res = await api.get('/api/v1/users/me').set(authHeader(token));

    assert.equal(res.status, 401);
  });
});

describe('GET and PATCH /api/v1/users/me', () => {
  it('returns my profile', async () => {
    const { user, token } = await createTestUser();

    const res = await api.get('/api/v1/users/me').set(authHeader(token));

    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, user.id);
    assert.equal(res.body.data.passwordHash, undefined);
  });

  it('changes name and email alerts', async () => {
    const { token } = await createTestUser();

    const res = await api
      .patch('/api/v1/users/me')
      .set(authHeader(token))
      .send({ name: 'New Name', emailAlerts: false });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, 'New Name');
    assert.equal(res.body.data.emailAlerts, false);
  });

  it('rejects a name of only spaces with a plain message', async () => {
    const { token } = await createTestUser();

    const res = await api.patch('/api/v1/users/me').set(authHeader(token)).send({ name: '    ' });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body.error.details, [
      { field: 'body.name', message: 'Must be at least 2 characters' },
    ]);
  });

  it('changes the password only with the right current password', async () => {
    const { user, token, password } = await createTestUser();

    const wrong = await api
      .patch('/api/v1/users/me')
      .set(authHeader(token))
      .send({ currentPassword: 'wrong-password', newPassword: 'brand-new-pass' });
    assert.equal(wrong.status, 400);
    assert.equal(wrong.body.error.code, 'INVALID_CURRENT_PASSWORD');

    const right = await api
      .patch('/api/v1/users/me')
      .set(authHeader(token))
      .send({ currentPassword: password, newPassword: 'brand-new-pass' });
    assert.equal(right.status, 200);

    const login = await api
      .post('/api/v1/sessions')
      .send({ email: user.email, password: 'brand-new-pass' });
    assert.equal(login.status, 200);
  });

  it('rejects a new password without the current password', async () => {
    const { token } = await createTestUser();

    const res = await api
      .patch('/api/v1/users/me')
      .set(authHeader(token))
      .send({ newPassword: 'brand-new-pass' });

    assert.equal(res.status, 400);
  });

  it('does not let users change their own role', async () => {
    const { token } = await createTestUser();

    const res = await api.patch('/api/v1/users/me').set(authHeader(token)).send({ role: 'admin' });

    assert.equal(res.status, 400);
  });
});

describe('GET /api/v1/users', () => {
  it('pages and filters users for any member', async () => {
    const { token } = await createTestUser();
    const { user: inactive } = await createTestUser();
    await User.updateOne({ _id: inactive.id }, { isActive: false });
    await createTestUser();

    const page = await api.get('/api/v1/users?page=1&limit=2').set(authHeader(token));
    assert.equal(page.status, 200);
    assert.equal(page.body.data.length, 2);
    assert.deepEqual(page.body.meta, { page: 1, limit: 2, total: 3, totalPages: 2 });

    const active = await api.get('/api/v1/users?isActive=true').set(authHeader(token));
    assert.equal(active.body.meta.total, 2);
  });

  it('sorts users by name without regard to letter case', async () => {
    await User.deleteMany({});
    const { token } = await createTestUser({ name: 'Zed Upper' });
    await createTestUser({ name: 'alice lower' });

    const res = await api.get('/api/v1/users').set(authHeader(token));

    assert.deepEqual(
      res.body.data.map((user) => user.name),
      ['alice lower', 'Zed Upper'],
    );
  });

  it('rejects unknown query parameters and a limit over 100', async () => {
    const { token } = await createTestUser();

    const unknown = await api.get('/api/v1/users?foo=bar').set(authHeader(token));
    const tooBig = await api.get('/api/v1/users?limit=101').set(authHeader(token));

    assert.equal(unknown.status, 400);
    assert.equal(tooBig.status, 400);
  });
});

describe('POST /api/v1/users', () => {
  it('is admin only', async () => {
    const { token } = await createTestUser();

    const res = await api.post('/api/v1/users').set(authHeader(token)).send(newUserBody);

    assert.equal(res.status, 403);
  });

  it('creates a user with a lowercase email and a Location header', async () => {
    const { token } = await createTestUser({ role: 'admin' });

    const res = await api.post('/api/v1/users').set(authHeader(token)).send(newUserBody);

    assert.equal(res.status, 201);
    assert.equal(res.body.data.email, 'asha@example.com');
    assert.equal(res.body.data.role, 'member');
    assert.equal(res.headers.location, `/api/v1/users/${res.body.data.id}`);
  });

  it('trims spaces around the email', async () => {
    const { token } = await createTestUser({ role: 'admin' });

    const res = await api
      .post('/api/v1/users')
      .set(authHeader(token))
      .send({ ...newUserBody, email: '  Asha@Example.com ' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.email, 'asha@example.com');
  });

  it('returns 409 for an email that is taken', async () => {
    const { token } = await createTestUser({ role: 'admin' });
    await api.post('/api/v1/users').set(authHeader(token)).send(newUserBody);

    const res = await api.post('/api/v1/users').set(authHeader(token)).send(newUserBody);

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'EMAIL_TAKEN');
  });
});

describe('Idempotency-Key on POST /api/v1/users', () => {
  const key = 'create-asha-0001';

  it('replays the first response and creates only one user', async () => {
    const { token } = await createTestUser({ role: 'admin' });
    const send = () =>
      api
        .post('/api/v1/users')
        .set(authHeader(token))
        .set('Idempotency-Key', key)
        .send(newUserBody);

    const first = await send();
    const second = await send();

    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(second.body.data.id, first.body.data.id);
    assert.equal(second.headers['idempotent-replayed'], 'true');
    assert.equal(second.headers.location, first.headers.location);
    assert.equal(await User.countDocuments({ email: 'asha@example.com' }), 1);

    assert.equal(second.body.data.passwordHash, undefined);
    const savedKey = await IdempotencyKey.findOne().lean();
    assert.equal(savedKey.responseBody.data.passwordHash, undefined);
  });

  it('returns 422 when the key is reused with a different body', async () => {
    const { token } = await createTestUser({ role: 'admin' });
    await api
      .post('/api/v1/users')
      .set(authHeader(token))
      .set('Idempotency-Key', key)
      .send(newUserBody);

    const res = await api
      .post('/api/v1/users')
      .set(authHeader(token))
      .set('Idempotency-Key', key)
      .send({ ...newUserBody, email: 'other@example.com' });

    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, 'IDEMPOTENCY_KEY_REUSED');
  });

  it('frees the key after an error, so a retry can succeed', async () => {
    const { token } = await createTestUser({ role: 'admin' });
    const taken = await createTestUser();
    const send = () =>
      api
        .post('/api/v1/users')
        .set(authHeader(token))
        .set('Idempotency-Key', key)
        .send({ ...newUserBody, email: taken.user.email });

    assert.equal((await send()).status, 409);
    await User.deleteOne({ _id: taken.user.id });
    assert.equal((await send()).status, 201);
  });

  it('rejects a key in a bad format', async () => {
    const { token } = await createTestUser({ role: 'admin' });

    const res = await api
      .post('/api/v1/users')
      .set(authHeader(token))
      .set('Idempotency-Key', 'bad key!')
      .send(newUserBody);

    assert.equal(res.status, 400);
  });
});

describe('PATCH /api/v1/users/:userId', () => {
  it('deactivates and reactivates a user', async () => {
    const { token } = await createTestUser({ role: 'admin' });
    const member = await createTestUser();

    const off = await api
      .patch(`/api/v1/users/${member.user.id}`)
      .set(authHeader(token))
      .send({ isActive: false });
    assert.equal(off.status, 200);
    assert.equal(off.body.data.isActive, false);
    assert.equal((await api.get('/api/v1/users/me').set(authHeader(member.token))).status, 401);

    const on = await api
      .patch(`/api/v1/users/${member.user.id}`)
      .set(authHeader(token))
      .send({ isActive: true });
    assert.equal(on.body.data.isActive, true);
  });

  it('does not let an admin deactivate or demote themselves', async () => {
    const { user, token } = await createTestUser({ role: 'admin' });

    const res = await api
      .patch(`/api/v1/users/${user.id}`)
      .set(authHeader(token))
      .send({ isActive: false });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'SELF_UPDATE_NOT_ALLOWED');
  });

  it('returns 400 for a bad id and 404 for an unknown id', async () => {
    const { token } = await createTestUser({ role: 'admin' });

    const badId = await api
      .patch('/api/v1/users/123')
      .set(authHeader(token))
      .send({ isActive: false });
    const unknownId = await api
      .patch('/api/v1/users/64b7f0c2a1b2c3d4e5f60718')
      .set(authHeader(token))
      .send({ isActive: false });

    assert.equal(badId.status, 400);
    assert.equal(unknownId.status, 404);
  });
});

describe('general errors', () => {
  it('returns 400 for a body that is not valid JSON', async () => {
    const res = await api
      .post('/api/v1/sessions')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('returns 404 in the standard format for an unknown route', async () => {
    const { token } = await createTestUser();

    const res = await api.get('/api/v1/nothing-here').set(authHeader(token));

    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });
});
