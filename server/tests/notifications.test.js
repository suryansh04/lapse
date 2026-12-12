import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Item } from '../src/modules/items/item.model.js';
import { Notification } from '../src/modules/notifications/notification.model.js';

useTestDatabase();

let member;
let other;
let item;

beforeEach(async () => {
  member = await createTestUser();
  other = await createTestUser();
  item = await Item.create({
    name: 'Licence',
    type: 'license',
    expiresAt: new Date('2027-01-01'),
    createdBy: member.user.id,
  });
});

function createNotifications(user, count) {
  return Notification.insertMany(
    Array.from({ length: count }, (_, index) => ({
      user: user.user.id,
      item: item._id,
      threshold: index + 1,
      itemExpiresAt: item.expiresAt,
    })),
  );
}

const listMine = (query = '') =>
  api.get(`/api/v1/users/me/notifications${query}`).set(authHeader(member.token));

describe('GET /api/v1/users/me/notifications', () => {
  it('returns only my alerts, with the item and the unread count', async () => {
    await createNotifications(member, 2);
    await createNotifications(other, 1);

    const res = await listMine();

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 2);
    assert.equal(res.body.data[0].item.name, 'Licence');
    assert.equal(res.body.meta.unreadCount, 2);
  });

  it('pages with a cursor', async () => {
    await createNotifications(member, 3);

    const first = await listMine('?limit=2');
    const second = await listMine(`?limit=2&cursor=${first.body.meta.nextCursor}`);

    assert.equal(first.body.data.length, 2);
    assert.equal(first.body.meta.hasMore, true);
    assert.equal(second.body.data.length, 1);
    assert.equal(second.body.meta.hasMore, false);
    const ids = [...first.body.data, ...second.body.data].map((notification) => notification.id);
    assert.equal(new Set(ids).size, 3);
  });

  it('filters unread alerts', async () => {
    const [read] = await createNotifications(member, 2);
    await Notification.updateOne({ _id: read._id }, { readAt: new Date() });

    const res = await listMine('?unread=true');

    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.meta.unreadCount, 1);
  });
});

describe('PATCH /api/v1/users/me/notifications/:notificationId', () => {
  it('marks an alert as read, and a repeat keeps the first readAt', async () => {
    const [notification] = await createNotifications(member, 1);
    const markRead = () =>
      api
        .patch(`/api/v1/users/me/notifications/${notification.id}`)
        .set(authHeader(member.token))
        .send({ read: true });

    const first = await markRead();
    const second = await markRead();

    assert.equal(first.status, 200);
    assert.ok(first.body.data.readAt);
    assert.equal(second.body.data.readAt, first.body.data.readAt);
  });

  it("returns 404 for another user's alert", async () => {
    const [notification] = await createNotifications(other, 1);

    const res = await api
      .patch(`/api/v1/users/me/notifications/${notification.id}`)
      .set(authHeader(member.token))
      .send({ read: true });

    assert.equal(res.status, 404);
  });

  it('accepts only { read: true }', async () => {
    const [notification] = await createNotifications(member, 1);

    const res = await api
      .patch(`/api/v1/users/me/notifications/${notification.id}`)
      .set(authHeader(member.token))
      .send({ read: false });

    assert.equal(res.status, 400);
  });
});
