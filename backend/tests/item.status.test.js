import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ITEM_STATUSES,
  buildStatusFilter,
  getItemStatus,
} from '../src/modules/items/item.status.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2027-01-15T12:00:00.000Z');
const at = (ms) => new Date(NOW.getTime() + ms);

// Same comparisons MongoDB makes for a date range filter.
function matchesRange(date, range) {
  const time = date.getTime();
  if (range.$lt && !(time < range.$lt.getTime())) return false;
  if (range.$lte && !(time <= range.$lte.getTime())) return false;
  if (range.$gt && !(time > range.$gt.getTime())) return false;
  if (range.$gte && !(time >= range.$gte.getTime())) return false;
  return true;
}

describe('getItemStatus', () => {
  const boundaries = [
    ['1 ms before now', at(-1), 'expired'],
    ['exactly now', at(0), 'critical'],
    ['now + 7 days', at(7 * DAY_MS), 'critical'],
    ['now + 7 days + 1 ms', at(7 * DAY_MS + 1), 'warning'],
    ['now + 30 days', at(30 * DAY_MS), 'warning'],
    ['now + 30 days + 1 ms', at(30 * DAY_MS + 1), 'ok'],
  ];

  for (const [label, expiresAt, expected] of boundaries) {
    it(`returns ${expected} at ${label}`, () => {
      assert.equal(getItemStatus(expiresAt, NOW), expected);
    });
  }
});

describe('buildStatusFilter', () => {
  it('matches each date only to the range of its own status', () => {
    const boundaryOffsets = [0, 7 * DAY_MS, 30 * DAY_MS];
    const offsets = [
      ...boundaryOffsets.flatMap((offset) => [offset - 1, offset, offset + 1]),
      -365 * DAY_MS,
      15 * DAY_MS,
      365 * DAY_MS,
    ];

    for (const offset of offsets) {
      const date = at(offset);
      const ownStatus = getItemStatus(date, NOW);
      for (const status of ITEM_STATUSES) {
        const range = buildStatusFilter([status], NOW).$or[0].expiresAt;
        assert.equal(
          matchesRange(date, range),
          status === ownStatus,
          `${date.toISOString()} (${ownStatus}) vs the ${status} range`,
        );
      }
    }
  });

  it('gives one $or entry per status, in the same order', () => {
    const filter = buildStatusFilter(['expired', 'warning', 'ok'], NOW);

    assert.equal(filter.$or.length, 3);
    for (const entry of filter.$or) assert.deepEqual(Object.keys(entry), ['expiresAt']);
    assert.deepEqual(filter.$or[0].expiresAt, { $lt: NOW });
    assert.deepEqual(filter.$or[2].expiresAt, { $gt: at(30 * DAY_MS) });
    assert.equal(buildStatusFilter(ITEM_STATUSES, NOW).$or.length, 4);
  });
});
