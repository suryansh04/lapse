import { useTestDatabase } from './setup.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Item } from '../src/modules/items/item.model.js';

useTestDatabase();

const DUPLICATE_KEY = 11000;

const itemFields = (overrides = {}) => ({
  name: 'Main website',
  type: 'domain',
  identifier: 'example.com',
  expiresAt: new Date('2027-01-01'),
  createdBy: new mongoose.Types.ObjectId(),
  ...overrides,
});

describe('Item unique type + identifier index', () => {
  it('rejects a second active item with the same type and identifier', async () => {
    await Item.create(itemFields());
    await assert.rejects(Item.create(itemFields()), { code: DUPLICATE_KEY });
  });

  it('allows the same identifier again after the first item is archived', async () => {
    const first = await Item.create(itemFields());
    first.archivedAt = new Date();
    await first.save();

    await Item.create(itemFields());
    assert.equal(await Item.countDocuments({ identifier: 'example.com' }), 2);
  });

  it('does not treat items without an identifier as duplicates', async () => {
    await Item.create(itemFields({ identifier: undefined }));
    await Item.create(itemFields({ identifier: undefined }));
    assert.equal(await Item.countDocuments(), 2);
  });
});

describe('Item alertDays', () => {
  it('defaults to 30, 7 and 1 days', () => {
    assert.deepEqual([...new Item(itemFields()).alertDays], [30, 7, 1]);
  });

  for (const alertDays of [[0], [366], [60, 30, 14, 7, 3, 1]]) {
    it(`rejects ${JSON.stringify(alertDays)}`, async () => {
      await assert.rejects(
        new Item(itemFields({ alertDays })).validate(),
        mongoose.Error.ValidationError,
      );
    });
  }
});
