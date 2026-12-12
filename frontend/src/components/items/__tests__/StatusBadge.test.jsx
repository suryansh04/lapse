import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  it.each([
    ['expired', 'Expired'],
    ['critical', 'Critical'],
    ['warning', 'Warning'],
    ['ok', 'OK'],
  ])('shows a word for %s, so the status never depends on colour alone', (status, word) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(word)).toBeTruthy();
  });
});
