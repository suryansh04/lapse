import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/httpClient';
import { renderWithProviders } from '@/test/renderWithProviders';
import { DashboardPage } from '../DashboardPage';

vi.mock('@/lib/httpClient', () => ({ httpClient: { get: vi.fn() } }));

describe('DashboardPage', () => {
  it('shows errors, not "nothing expires", when the API fails', async () => {
    httpClient.get.mockRejectedValue(
      Object.assign(new Error('Cannot reach the server.'), { status: 0 }),
    );

    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('Could not load the runway')).toBeTruthy();
    expect(await screen.findByText('Could not load upcoming items')).toBeTruthy();
    expect(screen.queryByText(/Nothing expires/)).toBeNull();
    expect(screen.queryByText(/No upcoming expiries/)).toBeNull();
  });
});
