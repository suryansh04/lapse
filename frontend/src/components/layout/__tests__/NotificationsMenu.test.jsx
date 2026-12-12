import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/httpClient';
import { renderWithProviders } from '@/test/renderWithProviders';
import { NotificationsMenu } from '../NotificationsMenu';

vi.mock('@/lib/httpClient', () => ({ httpClient: { get: vi.fn(), patch: vi.fn() } }));

async function openMenu() {
  renderWithProviders(<NotificationsMenu />);
  // Radix opens its menu from the keyboard in jsdom; a click needs real pointer events.
  fireEvent.keyDown(screen.getByRole('button', { name: /Notifications/ }), { key: 'Enter' });
}

describe('NotificationsMenu', () => {
  it('says the alerts could not load, not "No alerts yet", when the request fails', async () => {
    httpClient.get.mockRejectedValue(Object.assign(new Error('Server down'), { status: 500 }));

    await openMenu();

    expect(await screen.findByText('Could not load alerts.')).toBeTruthy();
    expect(screen.queryByText('No alerts yet.')).toBeNull();
  });

  it('says "No alerts yet" once an empty list has loaded', async () => {
    httpClient.get.mockResolvedValue({
      data: { data: [], meta: { nextCursor: null, hasMore: false, unreadCount: 0 } },
    });

    await openMenu();

    expect(await screen.findByText('No alerts yet.')).toBeTruthy();
  });
});
