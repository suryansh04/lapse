import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Activity } from '../src/modules/activities/activity.model.js';
import { Item } from '../src/modules/items/item.model.js';

useTestDatabase();

const DAY_MS = 24 * 60 * 60 * 1000;
const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS).toISOString();

let admin;
let member;
let itemId;
let currentExpiresAt;

beforeEach(async () => {
  admin = await createTestUser({ role: 'admin' });
  member = await createTestUser();
  currentExpiresAt = daysFromNow(5);
  const created = await api
    .post('/api/v1/items')
    .set(authHeader(member.token))
    .send({ name: 'Main site', type: 'domain', expiresAt: currentExpiresAt });
  itemId = created.body.data.id;
});

const renew = (body, headers = {}, id = itemId) =>
  api.post(`/api/v1/items/${id}/renewals`).set(authHeader(member.token)).set(headers).send(body);

describe('POST /api/v1/items/:itemId/renewals', () => {
  it('sets the new date and returns 201 with ETag, Location and a "renewed" activity', async () => {
    const newExpiresAt = daysFromNow(365);

    const res = await renew({ newExpiresAt, note: '  Paid for one year  ' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.expiresAt, newExpiresAt);
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.headers.etag, '"1"');
    assert.equal(res.headers.location, `/api/v1/items/${itemId}`);

    const activities = await Activity.find({ item: itemId, action: 'renewed' }).lean();
    assert.equal(activities.length, 1);
    assert.equal(activities[0].actor.toString(), member.user.id);
    assert.equal(activities[0].changes.expiresAt.from.toISOString(), currentExpiresAt);
    assert.equal(activities[0].changes.expiresAt.to.toISOString(), newExpiresAt);
    assert.equal(activities[0].changes.note, 'Paid for one year');
  });

  it('stores a date without a time as the end of that day in UTC', async () => {
    const res = await renew({ newExpiresAt: '2099-03-15' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.expiresAt, '2099-03-15T23:59:59.999Z');
  });

  it('returns 400 when the new date is not later than the current one', async () => {
    const same = await renew({ newExpiresAt: currentExpiresAt });
    const earlier = await renew({ newExpiresAt: daysFromNow(1) });

    for (const res of [same, earlier]) {
      assert.equal(res.status, 400);
      assert.equal(res.body.error.details[0].field, 'body.newExpiresAt');
    }
    assert.equal(await Activity.countDocuments({ item: itemId, action: 'renewed' }), 0);
  });

  it('returns 400 for a note over 500 characters and for unknown fields', async () => {
    const longNote = await renew({ newExpiresAt: daysFromNow(30), note: 'a'.repeat(501) });
    const unknownField = await renew({ newExpiresAt: daysFromNow(30), expiresAt: daysFromNow(30) });

    assert.equal(longNote.status, 400);
    assert.equal(unknownField.status, 400);
  });

  it('returns 409 ITEM_ARCHIVED for an archived item', async () => {
    await api.delete(`/api/v1/items/${itemId}`).set(authHeader(admin.token));

    const res = await renew({ newExpiresAt: daysFromNow(30) });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'ITEM_ARCHIVED');
  });

  it('returns 412 when If-Match does not match, and renews when it does', async () => {
    const stale = await renew({ newExpiresAt: daysFromNow(30) }, { 'If-Match': '"5"' });
    const fresh = await renew({ newExpiresAt: daysFromNow(30) }, { 'If-Match': '"0"' });

    assert.equal(stale.status, 412);
    assert.equal(stale.body.error.code, 'PRECONDITION_FAILED');
    assert.equal(fresh.status, 201);
  });

  it('replays the first response for the same Idempotency-Key and renews only once', async () => {
    const body = { newExpiresAt: daysFromNow(30) };
    const headers = { 'Idempotency-Key': 'renew-key-0001' };

    const first = await renew(body, headers);
    const second = await renew(body, headers);

    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(second.headers['idempotent-replayed'], 'true');
    assert.equal(second.headers.etag, first.headers.etag);
    assert.deepEqual(second.body, first.body);
    assert.equal(await Activity.countDocuments({ item: itemId, action: 'renewed' }), 1);
    assert.equal((await Item.findById(itemId)).version, 1);
  });

  it('returns 404 for an unknown item and 400 for a bad id', async () => {
    const body = { newExpiresAt: daysFromNow(30) };

    assert.equal((await renew(body, {}, '64b7f0c2a1b2c3d4e5f60718')).status, 404);
    assert.equal((await renew(body, {}, 'abc')).status, 400);
  });
});
