import { describe, expect, it } from 'vitest';
import { daysUntil, formatDaysLeft } from '../itemStatus';

const NOW = new Date('2026-12-12T10:00:00Z');

describe('daysUntil', () => {
  it('counts a part of a day as a full day, so an item due tonight is not "0 days left"', () => {
    expect(daysUntil('2026-12-12T23:59:59.999Z', NOW)).toBe(1);
    expect(daysUntil('2026-12-14T23:59:59.999Z', NOW)).toBe(3);
  });

  it('is negative after the expiry date', () => {
    expect(daysUntil('2026-12-09T23:59:59.999Z', NOW)).toBe(-2);
  });
});

describe('formatDaysLeft', () => {
  it.each([
    [-1, '1 day ago'],
    [-3, '3 days ago'],
    [0, 'Today'],
    [1, '1 day left'],
    [30, '30 days left'],
  ])('%i → %s', (days, text) => {
    expect(formatDaysLeft(days)).toBe(text);
  });
});
