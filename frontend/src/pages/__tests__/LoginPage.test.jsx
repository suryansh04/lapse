import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/httpClient', () => ({ wakeUpApi: vi.fn() }));

// The demo account is read when the module loads, so each test imports a fresh copy.
async function renderLoginPage(env, logIn = vi.fn(async () => ({}))) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  const { LoginPage } = await import('../LoginPage');
  const { AuthContext } = await import('@/context/authContext');
  const { wakeUpApi } = await import('@/lib/httpClient');
  render(
    <AuthContext.Provider value={{ user: null, logIn }}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { logIn, wakeUpApi };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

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

describe('LoginPage on a sleeping server', () => {
  const demoEnv = { VITE_DEMO_EMAIL: 'demo@lapse.dev', VITE_DEMO_PASSWORD: 'demo-pass' };

  it('wakes the API as soon as the page opens', async () => {
    const { wakeUpApi } = await renderLoginPage(demoEnv);
    expect(wakeUpApi).toHaveBeenCalledTimes(1);
  });

  it('explains a slow login instead of looking stuck', async () => {
    const neverAnswers = vi.fn(() => new Promise(() => {}));
    await renderLoginPage(demoEnv, neverAnswers);
    vi.useFakeTimers();

    fireEvent.click(screen.getByRole('button', { name: 'Log in as demo user' }));
    expect(screen.queryByText(/Starting the server/)).toBeNull();
    act(() => vi.advanceTimersByTime(3000));

    expect(screen.getByText(/Starting the server/)).toBeTruthy();
  });
});
