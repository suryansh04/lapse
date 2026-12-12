import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ItemTable } from '../ItemTable';

const items = [
  {
    id: 'item-1',
    name: 'Main site',
    type: 'domain',
    identifier: 'example.com',
    owner: { id: 'user-1', name: 'Asha Rao' },
    expiresAt: '2027-03-15T23:59:59.999Z',
    status: 'ok',
  },
  {
    id: 'item-2',
    name: 'Stripe key',
    type: 'api_key',
    identifier: 'prod-key',
    owner: null,
    expiresAt: '2026-12-01T23:59:59.999Z',
    status: 'expired',
  },
];

function renderTable(props) {
  return render(
    <MemoryRouter>
      <ItemTable emptyMessage="No items yet." {...props} />
    </MemoryRouter>,
  );
}

describe('ItemTable', () => {
  it('renders one row per item with a link, owner and status', () => {
    renderTable({ items, isLoading: false });

    expect(screen.getByRole('link', { name: 'Main site' }).getAttribute('href')).toBe(
      '/items/item-1',
    );
    expect(screen.getByRole('link', { name: 'Stripe key' }).getAttribute('href')).toBe(
      '/items/item-2',
    );
    expect(screen.getByText('example.com')).toBeTruthy();
    // A non-domain item shows its type, not its identifier.
    expect(screen.getByText('API key')).toBeTruthy();
    expect(screen.queryByText('prod-key')).toBeNull();
    expect(screen.getByText('Asha Rao')).toBeTruthy();
    expect(screen.getByText('No owner')).toBeTruthy();
    expect(screen.getByText('OK')).toBeTruthy();
    expect(screen.getByText('Expired')).toBeTruthy();
  });

  it('shows the empty message when there are no items', () => {
    renderTable({ items: [], isLoading: false });

    expect(screen.getByRole('status').textContent).toContain('No items yet.');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows 5 skeleton rows while loading', () => {
    const { container } = renderTable({ items: [], isLoading: true });

    expect(container.querySelectorAll('tbody tr')).toHaveLength(5);
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
