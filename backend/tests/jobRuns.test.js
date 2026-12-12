import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { jobRunLimiter } from '../src/middleware/rateLimiters.js';
import { dailyJobKey } from '../src/utils/dailyJobKey.js';
import { Activity } from '../src/modules/activities/activity.model.js';
import { Item } from '../src/modules/items/item.model.js';
import { findDueThreshold, runDailyJob } from '../src/modules/jobRuns/jobRun.service.js';
import { Notification } from '../src/modules/notifications/notification.model.js';
import { DAY_MS } from '../src/modules/items/item.status.js';

useTestDatabase();

const NOW = new Date('2026-12-12T09:00:00Z');
const daysAfterNow = (days) => new Date(NOW.getTime() + days * DAY_MS);
const JOB_SECRET = process.env.JOB_SECRET;

let admin;
let member;

beforeEach(async () => {
  jobRunLimiter.resetKey(dailyJobKey());
  admin = await createTestUser({ role: 'admin' });
  member = await createTestUser();
});

function createItem(fields) {
  return Item.create({
    name: 'Item',
    type: 'license',
    createdBy: admin.user.id,
    ...fields,
  });
}

describe('findDueThreshold', () => {
  const item = (days, alertDays = [30, 7, 1]) => ({ expiresAt: daysAfterNow(days), alertDays });

  it('returns the most urgent alert level reached', () => {
    assert.equal(findDueThreshold(item(40), NOW), null);
    assert.equal(findDueThreshold(item(30), NOW), 30);
    assert.equal(findDueThreshold(item(3), NOW), 7);
    assert.equal(findDueThreshold(item(0.5), NOW), 1);
    assert.equal(findDueThreshold(item(-1), NOW), 0);
  });

  it('uses the custom alert days of each item', () => {
    assert.equal(findDueThreshold(item(50, [60]), NOW), 60);
  });
});

describe('runDailyJob notifications', () => {
  it('alerts the owner, or every admin when the item has no owner', async () => {
    const owned = await createItem({ owner: member.user.id, expiresAt: daysAfterNow(5) });
    const unowned = await createItem({ expiresAt: daysAfterNow(-1) });
    await createItem({ owner: member.user.id, expiresAt: daysAfterNow(100) });
    const secondAdmin = await createTestUser({ role: 'admin' });

    const summary = await runDailyJob({ now: NOW });

    assert.equal(summary.notificationsCreated, 3);
    const ownedAlert = await Notification.findOne({ item: owned._id });
    assert.equal(String(ownedAlert.user), member.user.id);
    assert.equal(ownedAlert.threshold, 7);
    const unownedRecipients = await Notification.find({ item: unowned._id }).distinct('user');
    assert.deepEqual(
      unownedRecipients.map(String).sort(),
      [admin.user.id, secondAdmin.user.id].sort(),
    );
  });

  it('does not create the same alert twice', async () => {
    await createItem({ owner: member.user.id, expiresAt: daysAfterNow(5) });

    await runDailyJob({ now: NOW });
    const second = await runDailyJob({ now: NOW });

    assert.equal(second.notificationsCreated, 0);
    assert.equal(await Notification.countDocuments(), 1);
  });

  it('creates a new alert when a lower threshold is reached', async () => {
    await createItem({ owner: member.user.id, expiresAt: daysAfterNow(10) });

    await runDailyJob({ now: NOW });
    await runDailyJob({ now: daysAfterNow(4) });

    const thresholds = await Notification.find().distinct('threshold');
    assert.deepEqual(
      thresholds.sort((a, b) => a - b),
      [7, 30],
    );
  });

  it('skips archived items and skips email when SMTP is not set up', async () => {
    await createItem({ expiresAt: daysAfterNow(2), archivedAt: NOW });
    await createItem({ owner: member.user.id, expiresAt: daysAfterNow(2) });

    const summary = await runDailyJob({ now: NOW });

    assert.equal(summary.notificationsCreated, 1);
    assert.deepEqual(summary.emails, { sent: 0, skipped: 1, failed: 0 });
  });
});

describe('runDailyJob SSL auto-check', () => {
  const sslItem = (fields) =>
    createItem({
      type: 'ssl_certificate',
      identifier: 'example.com',
      expiresAt: daysAfterNow(5),
      autoCheck: { enabled: true },
      ...fields,
    });

  it('updates the date when the live certificate changed, and logs it', async () => {
    const item = await sslItem();
    const renewedTo = daysAfterNow(90);

    const summary = await runDailyJob({
      now: NOW,
      checkCertificate: async () => ({ validTo: renewedTo.toISOString() }),
    });

    assert.deepEqual(summary.ssl, { checked: 1, updated: 1, failed: 0 });
    const saved = await Item.findById(item._id);
    assert.equal(saved.expiresAt.getTime(), renewedTo.getTime());
    assert.equal(saved.autoCheck.lastError, null);
    assert.equal(await Activity.countDocuments({ item: item._id, action: 'auto_detected' }), 1);
    // The renewed item is no longer due, so no alert is created.
    assert.equal(summary.notificationsCreated, 0);
  });

  it('records the error and keeps going when a lookup fails', async () => {
    const failing = await sslItem({ identifier: 'down.example.com' });
    await sslItem({ identifier: 'up.example.com' });

    const summary = await runDailyJob({
      now: NOW,
      checkCertificate: async (domain) => {
        if (domain === 'down.example.com') throw new Error('No response');
        return { validTo: daysAfterNow(5).toISOString() };
      },
    });

    assert.deepEqual(summary.ssl, { checked: 2, updated: 0, failed: 1 });
    assert.equal((await Item.findById(failing._id)).autoCheck.lastError, 'No response');
  });
});

describe('POST /api/v1/job-runs', () => {
  const runJob = (secret = JOB_SECRET) =>
    api.post('/api/v1/job-runs').set('X-Job-Secret', secret).send({});

  it('returns 401 without the right secret', async () => {
    assert.equal((await runJob('wrong-secret')).status, 401);
    assert.equal((await api.post('/api/v1/job-runs')).status, 401);
  });

  it('runs once per day: a second call replays the first result', async () => {
    const first = await runJob();
    const second = await runJob();

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(second.headers['idempotent-replayed'], 'true');
    assert.deepEqual(second.body, first.body);
  });

  it('allows only 2 calls per day', async () => {
    await runJob();
    await runJob();

    const third = await runJob();

    assert.equal(third.status, 429);
  });

  it('is not reachable with a user token instead of the secret', async () => {
    const res = await api.post('/api/v1/job-runs').set(authHeader(admin.token)).send({});
    assert.equal(res.status, 401);
  });
});
