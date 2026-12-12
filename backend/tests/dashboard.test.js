import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Item } from '../src/modules/items/item.model.js';
import { DAY_MS } from '../src/modules/items/item.status.js';

useTestDatabase();

const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS);

describe('GET /api/v1/dashboard', () => {
  it('counts active items by status and lists the next items to expire', async () => {
    const { user, token } = await createTestUser();
    const item = (name, days, fields = {}) =>
      Item.create({
        name,
        type: 'license',
        expiresAt: daysFromNow(days),
        createdBy: user.id,
        ...fields,
      });
    await item('Expired', -3);
    await item('Critical', 2, { owner: user.id });
    await item('Warning', 15, { owner: user.id });
    await item('OK', 60, { owner: user.id });
    await item('Archived', 1, { archivedAt: new Date() });

    const res = await api.get('/api/v1/dashboard').set(authHeader(token));

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.statusCounts, { expired: 1, critical: 1, warning: 1, ok: 1 });
    assert.equal(res.body.data.unownedCount, 1);
    assert.equal(res.body.data.totalCount, 4);
    assert.deepEqual(
      res.body.data.upcoming.map((upcoming) => [upcoming.name, upcoming.status]),
      [
        ['Critical', 'critical'],
        ['Warning', 'warning'],
        ['OK', 'ok'],
      ],
    );
  });

  it('returns zero counts when there are no items', async () => {
    const { token } = await createTestUser();

    const res = await api.get('/api/v1/dashboard').set(authHeader(token));

    assert.deepEqual(res.body.data.statusCounts, { expired: 0, critical: 0, warning: 0, ok: 0 });
    assert.deepEqual(res.body.data.upcoming, []);
  });
});
