import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The demo account is read when the module loads, so each test imports a fresh copy.
async function renderLoginPage(env) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  const { LoginPage } = await import('../LoginPage');
  const { AuthContext } = await import('@/context/authContext');
  const logIn = vi.fn(async () => ({}));
  render(
    <AuthContext.Provider value={{ user: null, logIn }}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { logIn };
}

afterEach(() => vi.unstubAllEnvs());

describe('LoginPage demo account', () => {
  it('shows the demo account and logs in with it in one click', async () => {
    const { logIn } = await renderLoginPage({
      VITE_DEMO_EMAIL: 'demo@lapse.dev',
      VITE_DEMO_PASSWORD: 'demo-pass',
    });

    expect(screen.getByText('demo@lapse.dev')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Log in as demo user' }));
    expect(logIn).toHaveBeenCalledWith({ email: 'demo@lapse.dev', password: 'demo-pass' });
  });

  it('hides the box when no demo account is set', async () => {
    await renderLoginPage({ VITE_DEMO_EMAIL: '', VITE_DEMO_PASSWORD: '' });
    expect(screen.queryByText('Demo account')).toBeNull();
  });
});
