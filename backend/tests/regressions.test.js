import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { IdempotencyKey } from '../src/middleware/idempotency/idempotencyKey.model.js';
import { jobRunLimiter } from '../src/middleware/rateLimiters.js';
import { Activity } from '../src/modules/activities/activity.model.js';
import { Item } from '../src/modules/items/item.model.js';
import { DAY_MS } from '../src/modules/items/item.status.js';
import { runDailyJob } from '../src/modules/jobRuns/jobRun.service.js';
import { Notification } from '../src/modules/notifications/notification.model.js';
import { isPrivateAddress } from '../src/modules/sslCertificates/sslCertificate.service.js';

// One test for each bug found in the backend review, so none of them can come back.

useTestDatabase();

const ITEM_BODY = { name: 'Main site', type: 'other', expiresAt: '2030-01-01' };
// The hash the idempotency middleware makes for POST /items with ITEM_BODY.
const ITEM_BODY_HASH = createHash('sha256')
  .update(`POST /api/v1/items ${JSON.stringify(ITEM_BODY)}`)
  .digest('hex');

let admin;
let member;

beforeEach(async () => {
  admin = await createTestUser({ role: 'admin' });
  member = await createTestUser();
});

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

function createItem(body, { token = member.token, headers = {} } = {}) {
  return api
    .post('/api/v1/items')
    .set({ ...authHeader(token), ...headers })
    .send({ ...ITEM_BODY, ...body });
}

describe('ids', () => {
  it('stops an admin from demoting their own account with an upper-case id', async () => {
    const res = await api
      .patch(`/api/v1/users/${admin.user.id.toUpperCase()}`)
      .set(authHeader(admin.token))
      .send({ role: 'member' });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'SELF_UPDATE_NOT_ALLOWED');
  });
});

describe('SSL lookups', () => {
  it('blocks reserved addresses that can reach the server or a private network', () => {
    for (const [address, family] of [
      ['::', 6],
      ['2002:7f00:1::', 6],
      ['64:ff9b::7f00:1', 6],
      ['64:ff9b:1::7f00:1', 6],
      ['224.0.0.1', 4],
      ['240.0.0.1', 4],
      ['198.18.0.1', 4],
      ['192.0.0.1', 4],
    ]) {
      assert.equal(isPrivateAddress(address, family), true, address);
    }
  });
});

describe('passwords', () => {
  it('rejects a password longer than 72 bytes, even when it has fewer characters', async () => {
    const res = await api
      .post('/api/v1/users')
      .set(authHeader(admin.token))
      .send({ name: 'Olga', email: 'olga@example.com', password: 'ж'.repeat(50) });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.details[0].field, 'body.password');
  });
});

describe('history writes', () => {
  it('returns the saved item when the history entry cannot be written', async () => {
    mock.method(Activity, 'create', async () => {
      throw new Error('history is down');
    });
    mock.method(console, 'error', () => {});

    const res = await createItem({}, { headers: { 'Idempotency-Key': 'retry-key-1' } });
    const retry = await createItem({}, { headers: { 'Idempotency-Key': 'retry-key-1' } });

    assert.equal(res.status, 201);
    assert.equal(retry.headers['idempotent-replayed'], 'true');
    assert.equal(await Item.countDocuments(), 1);
  });
});

describe('item identifiers', () => {
  it('lowercases the stored identifier when only the type changes to a domain type', async () => {
    const created = await createItem({ identifier: 'Example.com' });

    const res = await api
      .patch(`/api/v1/items/${created.body.data.id}`)
      .set(authHeader(member.token))
      .send({ type: 'ssl_certificate' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.identifier, 'example.com');
  });
});

describe('idempotency', () => {
  it('returns 409 while a request with the same key is running', async () => {
    await IdempotencyKey.create({
      scope: member.user.id,
      key: 'busy-key-1',
      requestHash: ITEM_BODY_HASH,
    });

    const res = await createItem({}, { headers: { 'Idempotency-Key': 'busy-key-1' } });

    assert.equal(res.status, 409);
  });
});

describe('daily job', () => {
  const runJob = () =>
    api.post('/api/v1/job-runs').set('X-Job-Secret', process.env.JOB_SECRET).send({});

  it('runs the next UTC day even when yesterday used both calls less than 24 hours ago', async () => {
    const firstDay = new Date('2026-12-12T00:05:00Z');
    mock.timers.enable({ apis: ['Date'], now: firstDay });
    jobRunLimiter.resetKey('daily-2026-12-12');
    jobRunLimiter.resetKey('daily-2026-12-13');

    await runJob();
    await runJob();
    mock.timers.setTime(firstDay.getTime() + DAY_MS - 60_000);
    const nextDay = await runJob();

    assert.equal(nextDay.status, 200);
    assert.equal(nextDay.headers['idempotent-replayed'], undefined);
  });

  it('does not email an alert for an item that was renewed after the alert was made', async () => {
    const now = new Date('2026-12-12T09:00:00Z');
    const item = await Item.create({
      name: 'Renewed licence',
      type: 'license',
      owner: member.user.id,
      expiresAt: new Date(now.getTime() + 365 * DAY_MS),
      createdBy: admin.user.id,
    });
    await Notification.create({
      user: member.user.id,
      item: item._id,
      threshold: 7,
      itemExpiresAt: new Date(now.getTime() + 5 * DAY_MS),
      createdAt: now,
    });
    const sendAlertEmail = mock.fn(async () => ({ sent: true }));

    const summary = await runDailyJob({ now, checkCertificate: null, sendAlertEmail });

    assert.equal(sendAlertEmail.mock.callCount(), 0);
    assert.equal(summary.emails.sent, 0);
  });

  it('emails an alert whose expiry date is still current', async () => {
    const now = new Date('2026-12-12T09:00:00Z');
    await Item.create({
      name: 'Licence',
      type: 'license',
      owner: member.user.id,
      expiresAt: new Date(now.getTime() + 5 * DAY_MS),
      createdBy: admin.user.id,
    });
    const sendAlertEmail = mock.fn(async () => ({ sent: true }));

    const summary = await runDailyJob({ now, checkCertificate: null, sendAlertEmail });

    assert.equal(sendAlertEmail.mock.callCount(), 1);
    assert.equal(sendAlertEmail.mock.calls[0].arguments[0].to, member.user.email);
    assert.equal(summary.emails.sent, 1);
  });
});

describe('request errors', () => {
  it('returns 400, not 500, for a body that cannot be decompressed', async () => {
    const res = await api
      .post('/api/v1/sessions')
      .set('Content-Type', 'application/json')
      .set('Content-Encoding', 'br')
      .send('not compressed');

    assert.equal(res.status, 400);
  });

  it('returns 400 for an unknown query parameter on routes without query fields', async () => {
    const created = await createItem({});

    const me = await api.get('/api/v1/users/me?foo=1').set(authHeader(member.token));
    const patch = await api
      .patch(`/api/v1/items/${created.body.data.id}?foo=1`)
      .set(authHeader(member.token))
      .send({ name: 'New name' });

    assert.equal(me.status, 400);
    assert.equal(patch.status, 400);
  });
});
