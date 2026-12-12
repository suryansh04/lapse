import { api, authHeader, createTestUser, useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Activity } from '../src/modules/activities/activity.model.js';
import { Item } from '../src/modules/items/item.model.js';
import { DAY_MS } from '../src/modules/items/item.status.js';

useTestDatabase();

const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS).toISOString();

let admin;
let member;

beforeEach(async () => {
  admin = await createTestUser({ role: 'admin' });
  member = await createTestUser();
});

function createItem(body, token = member.token) {
  return api
    .post('/api/v1/items')
    .set(authHeader(token))
    .send({ name: 'Main site', type: 'domain', expiresAt: daysFromNow(90), ...body });
}

describe('POST /api/v1/items', () => {
  it('creates an item with status, ETag, Location and a "created" activity', async () => {
    const res = await createItem({ identifier: 'Example.COM' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.identifier, 'example.com');
    assert.equal(res.body.data.status, 'ok');
    assert.deepEqual(res.body.data.alertDays, [30, 7, 1]);
    assert.equal(res.headers.etag, '"0"');
    assert.equal(res.headers.location, `/api/v1/items/${res.body.data.id}`);
    assert.equal(await Activity.countDocuments({ item: res.body.data.id, action: 'created' }), 1);
  });

  it('stores a date without a time as the end of that day in UTC', async () => {
    const res = await createItem({ expiresAt: '2027-03-15' });

    assert.equal(res.body.data.expiresAt, '2027-03-15T23:59:59.999Z');
  });

  it('rejects a domain identifier that is not a domain name', async () => {
    const res = await createItem({ identifier: 'not a domain' });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.details[0].field, 'body.identifier');
  });

  it('allows auto-check only for SSL certificates with a domain', async () => {
    const onApiKey = await createItem({
      type: 'api_key',
      identifier: 'prod-key',
      autoCheck: { enabled: true },
    });
    const onSsl = await createItem({
      type: 'ssl_certificate',
      identifier: 'example.com',
      autoCheck: { enabled: true },
    });

    assert.equal(onApiKey.status, 400);
    assert.equal(onSsl.status, 201);
  });

  it('rejects a name of only spaces with a plain message', async () => {
    const res = await createItem({ name: '   ' });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body.error.details, [{ field: 'body.name', message: 'Required' }]);
  });

  it('rejects an owner who is not active, and unknown fields', async () => {
    const inactive = await createTestUser();
    inactive.user.isActive = false;
    await inactive.user.save();

    const badOwner = await createItem({ owner: inactive.user.id });
    const unknownField = await createItem({ secretValue: 'abc' });

    assert.equal(badOwner.status, 400);
    assert.equal(unknownField.status, 400);
  });

  it('rejects repeated or too many alert days', async () => {
    assert.equal((await createItem({ alertDays: [7, 7] })).status, 400);
    assert.equal((await createItem({ alertDays: [60, 30, 14, 7, 3, 1] })).status, 400);
  });

  it('returns 409 DUPLICATE_ITEM for a second active item with the same identifier', async () => {
    await createItem({ identifier: 'example.com' });

    const res = await createItem({ identifier: 'EXAMPLE.com' });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'DUPLICATE_ITEM');
  });
});

describe('GET /api/v1/items', () => {
  beforeEach(async () => {
    await createItem({ name: 'Expired cert', type: 'ssl_certificate', expiresAt: daysFromNow(-2) });
    await createItem({ name: 'Critical key', type: 'api_key', expiresAt: daysFromNow(3) });
    await createItem({ name: 'Warning licence', type: 'license', expiresAt: daysFromNow(20) });
    await createItem({
      name: 'Acme domain',
      type: 'domain',
      identifier: 'acme.com',
      expiresAt: daysFromNow(200),
      owner: member.user.id,
    });
  });

  const list = (query = '') => api.get(`/api/v1/items${query}`).set(authHeader(member.token));
  const names = (res) => res.body.data.map((item) => item.name);

  it('sorts by expiry date by default and adds a status to each item', async () => {
    const res = await list();

    assert.equal(res.status, 200);
    assert.deepEqual(names(res), [
      'Expired cert',
      'Critical key',
      'Warning licence',
      'Acme domain',
    ]);
    assert.deepEqual(
      res.body.data.map((item) => item.status),
      ['expired', 'critical', 'warning', 'ok'],
    );
  });

  it('filters by status and type with comma lists', async () => {
    assert.deepEqual(names(await list('?status=critical,warning')), [
      'Critical key',
      'Warning licence',
    ]);
    assert.deepEqual(names(await list('?type=domain,license')), ['Warning licence', 'Acme domain']);
  });

  it('filters by owner and searches name, identifier and provider', async () => {
    assert.deepEqual(names(await list('?owner=me')), ['Acme domain']);
    assert.equal((await list('?owner=unowned')).body.meta.total, 3);
    assert.deepEqual(names(await list('?q=ACME')), ['Acme domain']);
    assert.deepEqual(names(await list('?q=.*')), []);
  });

  it('sorts descending with a minus sign and pages the results', async () => {
    const res = await list('?sort=-expiresAt&page=2&limit=3');

    assert.deepEqual(names(res), ['Expired cert']);
    assert.deepEqual(res.body.meta, { page: 2, limit: 3, total: 4, totalPages: 2 });
  });

  it('sorts by name without regard to letter case, and numbers by value', async () => {
    await Item.deleteMany({});
    for (const name of ['Zoom', 'apple', 'Item 10', 'Item 2']) {
      await createItem({ name, type: 'other' });
    }

    const res = await list('?sort=name');

    assert.deepEqual(names(res), ['apple', 'Item 2', 'Item 10', 'Zoom']);
  });

  it('returns 400 for an unknown parameter or value', async () => {
    assert.equal((await list('?color=red')).status, 400);
    assert.equal((await list('?status=soon')).status, 400);
    assert.equal((await list('?sort=owner')).status, 400);
  });
});

describe('GET /api/v1/items/:itemId', () => {
  it('returns the item with its owner name and an ETag', async () => {
    const created = await createItem({ owner: member.user.id });

    const res = await api
      .get(`/api/v1/items/${created.body.data.id}`)
      .set(authHeader(member.token));

    assert.equal(res.status, 200);
    assert.equal(res.body.data.owner.name, member.user.name);
    assert.equal(res.body.data.owner.passwordHash, undefined);
    assert.equal(res.headers.etag, '"0"');
  });

  it('returns 404 for an unknown item and 400 for a bad id', async () => {
    const unknown = await api
      .get('/api/v1/items/64b7f0c2a1b2c3d4e5f60718')
      .set(authHeader(member.token));
    const badId = await api.get('/api/v1/items/abc').set(authHeader(member.token));

    assert.equal(unknown.status, 404);
    assert.equal(badId.status, 400);
  });
});

describe('PATCH /api/v1/items/:itemId', () => {
  let itemId;

  beforeEach(async () => {
    itemId = (await createItem({ identifier: 'example.com' })).body.data.id;
  });

  const patch = (body, headers = {}) =>
    api.patch(`/api/v1/items/${itemId}`).set(authHeader(member.token)).set(headers).send(body);

  it('changes fields, bumps the version and logs the change', async () => {
    const res = await patch({ name: 'Renamed', provider: 'GoDaddy' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, 'Renamed');
    assert.equal(res.headers.etag, '"1"');

    const activity = await Activity.findOne({ item: itemId, action: 'updated' }).lean();
    assert.deepEqual(activity.changes.name, { from: 'Main site', to: 'Renamed' });
  });

  it('logs an owner-only change as owner_changed', async () => {
    await patch({ owner: member.user.id });

    assert.equal(await Activity.countDocuments({ item: itemId, action: 'owner_changed' }), 1);
  });

  it('does not save or bump the version when nothing changes', async () => {
    const res = await patch({ name: 'Main site' });

    assert.equal(res.headers.etag, '"0"');
    assert.equal(await Activity.countDocuments({ item: itemId, action: 'updated' }), 0);
  });

  it('returns 412 when If-Match does not match, and saves when it does', async () => {
    const stale = await patch({ name: 'A' }, { 'If-Match': '"5"' });
    const fresh = await patch({ name: 'B' }, { 'If-Match': '"0"' });

    assert.equal(stale.status, 412);
    assert.equal(stale.body.error.code, 'PRECONDITION_FAILED');
    assert.equal(fresh.status, 200);
  });

  it('returns 400 for an If-Match that is not an ETag', async () => {
    const res = await patch({ name: 'A' }, { 'If-Match': 'version-3' });
    assert.equal(res.status, 400);
  });

  it('checks cross-field rules against the stored type', async () => {
    const res = await patch({ identifier: 'not a domain' });
    assert.equal(res.status, 400);
  });
});

describe('DELETE and restore', () => {
  let itemId;

  beforeEach(async () => {
    itemId = (await createItem({ identifier: 'example.com' })).body.data.id;
  });

  const remove = (token) => api.delete(`/api/v1/items/${itemId}`).set(authHeader(token));
  const restore = (token) =>
    api.patch(`/api/v1/items/${itemId}`).set(authHeader(token)).send({ archived: false });

  it('archives for admins only, and a second DELETE is also 204', async () => {
    assert.equal((await remove(member.token)).status, 403);
    assert.equal((await remove(admin.token)).status, 204);
    assert.equal((await remove(admin.token)).status, 204);
    assert.equal(await Activity.countDocuments({ item: itemId, action: 'archived' }), 1);
  });

  it('hides archived items unless includeArchived=true', async () => {
    await remove(admin.token);
    const list = (query) => api.get(`/api/v1/items${query}`).set(authHeader(member.token));

    assert.equal((await list('')).body.meta.total, 0);
    assert.equal((await list('?includeArchived=true')).body.meta.total, 1);
  });

  it('returns 409 ITEM_ARCHIVED when an archived item is edited', async () => {
    await remove(admin.token);

    const res = await api
      .patch(`/api/v1/items/${itemId}`)
      .set(authHeader(member.token))
      .send({ name: 'New' });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'ITEM_ARCHIVED');
  });

  it('restores for admins only', async () => {
    await remove(admin.token);

    assert.equal((await restore(member.token)).status, 403);
    const restored = await restore(admin.token);
    assert.equal(restored.status, 200);
    assert.equal(restored.body.data.archivedAt, null);
  });

  it('blocks a restore that would create a duplicate active item', async () => {
    await remove(admin.token);
    await createItem({ identifier: 'example.com' });

    const res = await restore(admin.token);

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'DUPLICATE_ITEM');
  });

  it('returns 404 when archiving an unknown item', async () => {
    const res = await api
      .delete('/api/v1/items/64b7f0c2a1b2c3d4e5f60718')
      .set(authHeader(admin.token));
    assert.equal(res.status, 404);
  });
});

describe('GET /api/v1/items/:itemId/activities', () => {
  it('pages the history newest first with a cursor', async () => {
    const itemId = (await createItem({})).body.data.id;
    for (const name of ['One', 'Two', 'Three']) {
      await api.patch(`/api/v1/items/${itemId}`).set(authHeader(member.token)).send({ name });
    }
    const history = (query) =>
      api.get(`/api/v1/items/${itemId}/activities${query}`).set(authHeader(member.token));

    const first = await history('?limit=3');
    assert.equal(first.status, 200);
    assert.deepEqual(
      first.body.data.map((activity) => activity.changes?.name?.to ?? activity.action),
      ['Three', 'Two', 'One'],
    );
    assert.equal(first.body.data[0].actor.name, member.user.name);
    assert.equal(first.body.meta.hasMore, true);

    const second = await history(`?limit=3&cursor=${first.body.meta.nextCursor}`);
    assert.deepEqual(
      second.body.data.map((activity) => activity.action),
      ['created'],
    );
    assert.equal(second.body.meta.hasMore, false);
  });

  it('returns 404 for an unknown item', async () => {
    const res = await api
      .get('/api/v1/items/64b7f0c2a1b2c3d4e5f60718/activities')
      .set(authHeader(member.token));
    assert.equal(res.status, 404);
  });
});

describe('deactivating a user', () => {
  it('makes their items unowned and logs it', async () => {
    const itemId = (await createItem({ owner: member.user.id })).body.data.id;

    await api
      .patch(`/api/v1/users/${member.user.id}`)
      .set(authHeader(admin.token))
      .send({ isActive: false });

    const item = await Item.findById(itemId);
    assert.equal(item.owner, null);
    assert.equal(item.version, 1);
    assert.equal(await Activity.countDocuments({ item: itemId, action: 'owner_changed' }), 1);
  });
});
