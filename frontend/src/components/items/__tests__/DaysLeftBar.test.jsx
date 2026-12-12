import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DaysLeftBar } from '../DaysLeftBar';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-12T10:00:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('DaysLeftBar', () => {
  it('shows the days left as text next to the bar', () => {
    render(<DaysLeftBar expiresAt="2027-01-03T23:59:59.999Z" status="warning" />);
    expect(screen.getByText('23 days left')).toBeTruthy();
  });

  it('says how long ago an expired item expired', () => {
    render(<DaysLeftBar expiresAt="2026-12-09T23:59:59.999Z" status="expired" />);
    expect(screen.getByText('2 days ago')).toBeTruthy();
  });
});
