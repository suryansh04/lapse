import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ItemFilters } from '../ItemFilters';

const emptyFilters = { q: '', status: '', type: '', owner: '', sort: '' };
const statusCounts = { expired: 1, critical: 3, warning: 2, ok: 10 };

function renderFilters(props = {}) {
  const onChange = vi.fn();
  const view = render(
    <MemoryRouter>
      <ItemFilters
        filters={emptyFilters}
        statusCounts={statusCounts}
        onChange={onChange}
        {...props}
      />
    </MemoryRouter>,
  );
  return { onChange, ...view };
}

afterEach(() => vi.useRealTimers());

describe('ItemFilters', () => {
  it('calls onChange with the status when a status button is clicked', () => {
    const { onChange } = renderFilters();

    fireEvent.click(screen.getByRole('button', { name: /^Critical/ }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ status: 'critical' });
  });

  it('marks the active status with aria-pressed and shows counts, All = the sum', () => {
    renderFilters({ filters: { ...emptyFilters, status: 'critical' } });

    const critical = screen.getByRole('button', { name: /^Critical/ });
    const all = screen.getByRole('button', { name: /^All/ });
    expect(critical.getAttribute('aria-pressed')).toBe('true');
    expect(all.getAttribute('aria-pressed')).toBe('false');
    expect(critical.textContent).toBe('Critical3');
    expect(all.textContent).toBe('All16');
  });

  it('calls onChange once, 300 ms after typing stops', () => {
    vi.useFakeTimers();
    const { onChange } = renderFilters();
    const search = screen.getByRole('searchbox', { name: 'Search items' });

    for (const value of ['a', 'ac', 'acme']) fireEvent.change(search, { target: { value } });

    vi.advanceTimersByTime(299);
    expect(onChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ q: 'acme' });
  });

  it('sends the search through the newest onChange, so a filter clicked meanwhile is kept', () => {
    vi.useFakeTimers();
    const { onChange: firstOnChange, rerender } = renderFilters();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search items' }), {
      target: { value: 'cert' },
    });

    // A status click within 300 ms re-renders the page with a new onChange.
    const newestOnChange = vi.fn();
    rerender(
      <MemoryRouter>
        <ItemFilters
          filters={{ ...emptyFilters, status: 'critical' }}
          statusCounts={statusCounts}
          onChange={newestOnChange}
        />
      </MemoryRouter>,
    );
    vi.advanceTimersByTime(300);

    expect(firstOnChange).not.toHaveBeenCalled();
    expect(newestOnChange).toHaveBeenCalledWith({ q: 'cert' });
  });

  it('shows a search that changed from outside, such as the topbar', () => {
    const { onChange, rerender } = renderFilters();

    rerender(
      <MemoryRouter>
        <ItemFilters
          filters={{ ...emptyFilters, q: 'stripe' }}
          statusCounts={statusCounts}
          onChange={onChange}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('searchbox', { name: 'Search items' }).value).toBe('stripe');
  });
});
