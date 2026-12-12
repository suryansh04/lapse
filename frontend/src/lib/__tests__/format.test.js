import { describe, expect, it } from 'vitest';
import { formatDate, formatRelativeTime, initialsOf, toDateInputValue } from '../format';

describe('formatDate', () => {
  it('shows an end-of-day UTC expiry on its own day in every time zone', () => {
    expect(formatDate('2027-12-14T23:59:59.999Z')).toBe('14 Dec 2027');
  });
});

describe('toDateInputValue', () => {
  it('gives the YYYY-MM-DD value that <input type="date"> needs', () => {
    expect(toDateInputValue('2027-03-15T23:59:59.999Z')).toBe('2027-03-15');
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-12T12:00:00Z');
  it.each([
    ['2026-12-12T11:59:40Z', 'just now'],
    ['2026-12-12T11:30:00Z', '30 minutes ago'],
    ['2026-12-11T12:00:00Z', 'yesterday'],
  ])('%s → %s', (value, text) => {
    expect(formatRelativeTime(value, now)).toBe(text);
  });
});

describe('initialsOf', () => {
  it('uses the first letters of the first two names', () => {
    expect(initialsOf('priya anand sharma')).toBe('PA');
    expect(initialsOf('Ana')).toBe('A');
  });
});
