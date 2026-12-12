import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/httpClient';
import { renderWithProviders } from '@/test/renderWithProviders';
import { EditItemPage } from '../EditItemPage';

vi.mock('@/lib/httpClient', () => ({
  httpClient: { get: vi.fn(), patch: vi.fn() },
}));

const itemNamed = (name) => ({
  id: 'i1',
  name,
  type: 'other',
  identifier: null,
  provider: null,
  expiresAt: '2027-01-01T23:59:59.999Z',
  owner: null,
  alertDays: [30, 7, 1],
  notes: null,
  renewalUrl: null,
  autoCheck: { enabled: false },
  status: 'ok',
});

beforeEach(() => {
  let itemLoads = 0;
  httpClient.get.mockImplementation(async (url) => {
    if (url === '/users') return { data: { data: [], meta: {} } };
    itemLoads += 1;
    // After the first load, someone else has renamed the item.
    return itemLoads === 1
      ? { data: { data: itemNamed('Old name') }, headers: { etag: '"1"' } }
      : { data: { data: itemNamed('Their name') }, headers: { etag: '"2"' } };
  });
  httpClient.patch.mockRejectedValue(
    Object.assign(new Error('Changed'), { status: 412, code: 'PRECONDITION_FAILED' }),
  );
});

async function saveAConflictingEdit() {
  renderWithProviders(<EditItemPage />, {
    path: '/items/i1/edit',
    routePath: '/items/:itemId/edit',
  });
  fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'My new name' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await screen.findByRole('button', { name: 'Load their changes' });
}

describe('EditItemPage', () => {
  it('keeps my edit and explains the conflict when someone else saved first', async () => {
    await saveAConflictingEdit();

    // Give the background reload time to finish: it must not reset the form.
    await waitFor(() => expect(httpClient.get).toHaveBeenCalledTimes(3));
    expect(screen.getByLabelText('Name').value).toBe('My new name');
    expect(screen.getByText(/Someone changed this item/)).toBeTruthy();
  });

  it('scrolls the conflict message into view, since Save is at the bottom of a long form', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');

    await saveAConflictingEdit();

    expect(scrollIntoView.mock.contexts.some((element) => element.role === 'alert')).toBe(true);
    scrollIntoView.mockRestore();
  });

  it('loads the other person’s version on request', async () => {
    await saveAConflictingEdit();

    fireEvent.click(screen.getByRole('button', { name: 'Load their changes' }));

    await waitFor(() => expect(screen.getByLabelText('Name').value).toBe('Their name'));
    expect(screen.queryByText(/Someone changed this item/)).toBeNull();
  });
});
