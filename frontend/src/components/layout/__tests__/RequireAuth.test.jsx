import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/context/authContext';
import { RequireAuth } from '../RequireAuth';

function renderWithAuth(auth) {
  const value = { user: null, isLoading: false, loadError: null, isRetrying: false, ...auth };
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/items']}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<RequireAuth />}>
            <Route path="/items" element={<p>Items page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('RequireAuth', () => {
  it('offers a retry, not the login page, when the server cannot be reached', () => {
    const retryLoad = vi.fn();
    renderWithAuth({ loadError: { message: 'Cannot reach the server.' }, retryLoad });

    expect(screen.getByText('Could not reach Lapse')).toBeTruthy();
    expect(screen.queryByText('Login page')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
  });

  it('sends a logged-out user to the login page', () => {
    renderWithAuth({});
    expect(screen.getByText('Login page')).toBeTruthy();
  });

  it('shows the page to a logged-in user', () => {
    renderWithAuth({ user: { id: '1', name: 'Asha' } });
    expect(screen.getByText('Items page')).toBeTruthy();
  });
});
