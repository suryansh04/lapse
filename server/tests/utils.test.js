import './testEnv.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { isPrivateAddress } from '../src/modules/sslCertificates/sslCertificate.service.js';
import { domainSchema } from '../src/utils/domainSchema.js';
import { escapeRegex } from '../src/utils/escapeRegex.js';
import { buildCursorFilter, buildCursorPage, encodeCursor } from '../src/utils/pagination.js';

describe('escapeRegex', () => {
  it('makes regex characters match as plain text', () => {
    const pattern = new RegExp(escapeRegex('a.c(1)*'));
    assert.ok(pattern.test('a.c(1)*'));
    assert.ok(!pattern.test('abc1'));
  });
});

describe('cursor pagination', () => {
  const makeDoc = (iso) => ({ _id: new mongoose.Types.ObjectId(), createdAt: new Date(iso) });

  it('returns the next cursor only when more rows exist', () => {
    const docs = [makeDoc('2026-12-03'), makeDoc('2026-12-02'), makeDoc('2026-12-01')];

    const page = buildCursorPage(docs, 2);
    assert.equal(page.docs.length, 2);
    assert.equal(page.meta.hasMore, true);
    assert.equal(page.meta.nextCursor, encodeCursor(docs[1]));

    const lastPage = buildCursorPage(docs.slice(0, 2), 2);
    assert.deepEqual(lastPage.meta, { nextCursor: null, hasMore: false });
  });

  it('turns a cursor into a createdAt + _id filter', () => {
    const doc = makeDoc('2026-12-02T10:00:00Z');

    const filter = buildCursorFilter(encodeCursor(doc));

    assert.deepEqual(filter.$or[0].createdAt.$lt, doc.createdAt);
    assert.equal(filter.$or[1]._id.$lt.toString(), doc._id.toString());
  });

  it('rejects a cursor that is not valid', () => {
    assert.throws(() => buildCursorFilter('not-a-cursor'), { status: 400 });
  });
});

describe('domainSchema', () => {
  it('accepts and lowercases real domain names', () => {
    assert.equal(domainSchema.parse(' API.Example.COM '), 'api.example.com');
  });

  it('rejects values that are not domain names', () => {
    for (const value of [
      'localhost',
      'http://example.com',
      'exa mple.com',
      '-bad.com',
      '1.2.3.4',
    ]) {
      assert.equal(domainSchema.safeParse(value).success, false, value);
    }
  });
});

describe('isPrivateAddress', () => {
  it('blocks private and local addresses', () => {
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.1',
      '192.168.1.1',
      '169.254.169.254',
    ]) {
      assert.equal(isPrivateAddress(address, 4), true, address);
    }
    assert.equal(isPrivateAddress('::1', 6), true);
  });

  it('allows public addresses', () => {
    assert.equal(isPrivateAddress('93.184.216.34', 4), false);
    assert.equal(isPrivateAddress('2606:4700::1111', 6), false);
  });
});
