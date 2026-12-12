import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthContext } from '@/context/authContext';

const defaultAuth = { user: { id: 'u1', name: 'Asha Rao' }, isAdmin: true };

// A fresh query cache per test, so one test's data never leaks into the next.
export function renderWithProviders(element, { path = '/', routePath = '/', auth } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ ...defaultAuth, ...auth }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={routePath} element={element} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}
