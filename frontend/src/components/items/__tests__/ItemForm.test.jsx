import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { ItemForm } from '../ItemForm';

vi.mock('@/lib/httpClient', () => ({
  httpClient: { get: vi.fn(async () => ({ data: { data: [], meta: {} } })) },
}));

function renderForm() {
  const onSubmit = vi.fn();
  renderWithProviders(
    <ItemForm currentUserId="u1" submitLabel="Add item" onSubmit={onSubmit} onCancel={vi.fn()} />,
  );
  return onSubmit;
}

describe('ItemForm', () => {
  it('lets the browser stop a form with no name or expiry date', () => {
    const onSubmit = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends a filled-in form', () => {
    const onSubmit = renderForm();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Main site' } });
    fireEvent.change(screen.getByLabelText('Expiry date'), { target: { value: '2027-01-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Main site', expiresAt: '2027-01-31' }),
    );
  });
});
