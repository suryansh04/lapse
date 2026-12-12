import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Field } from '@/components/forms/Field';
import { FormError } from '@/components/forms/FormError';
import { LapseLogo } from '@/components/layout/LapseLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { wakeUpApi } from '@/lib/httpClient';

const DEMO_ACCOUNT = {
  email: import.meta.env.VITE_DEMO_EMAIL,
  password: import.meta.env.VITE_DEMO_PASSWORD,
};
const hasDemoAccount = Boolean(DEMO_ACCOUNT.email && DEMO_ACCOUNT.password);
const SLOW_LOGIN_MS = 3000;

function DemoAccount({ disabled, onUse }) {
  return (
    <div className="mt-6 rounded-xl border border-dashed bg-secondary/60 p-4 text-sm">
      <p className="font-medium">Demo account</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">Email</dt>
        <dd className="truncate font-mono">{DEMO_ACCOUNT.email}</dd>
        <dt className="text-muted-foreground">Password</dt>
        <dd className="truncate font-mono">{DEMO_ACCOUNT.password}</dd>
      </dl>
      <Button variant="outline" className="mt-3 h-10 w-full" disabled={disabled} onClick={onUse}>
        Log in as demo user
      </Button>
    </div>
  );
}

export function LoginPage() {
  const { user, logIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    wakeUpApi();
  }, []);

  if (user) return <Navigate to={location.state?.from ?? '/'} replace />;

  async function logInWith(credentials) {
    setIsSubmitting(true);
    setError(null);
    // A normal login takes under a second; longer means the free server is waking up.
    const slowTimer = setTimeout(() => setIsSlow(true), SLOW_LOGIN_MS);
    try {
      await logIn(credentials);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (loginError) {
      setError(loginError);
      setIsSubmitting(false);
    } finally {
      clearTimeout(slowTimer);
      setIsSlow(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    logInWith({ email: form.get('email'), password: form.get('password') });
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-sm md:p-8">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <LapseLogo className="size-10" />
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">Log in to Lapse</h1>
            <p className="text-sm text-muted-foreground">
              Track certificates, domains, keys and licences before they expire.
            </p>
          </div>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <FormError error={error} />
          <Field id="email" label="Email">
            {(fieldProps) => (
              <Input
                {...fieldProps}
                name="email"
                type="email"
                autoComplete="email"
                required
                autoFocus
              />
            )}
          </Field>
          <Field id="password" label="Password">
            {(fieldProps) => (
              <Input
                {...fieldProps}
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            )}
          </Field>
          <Button type="submit" className="h-10" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in…' : 'Log in'}
          </Button>
          {isSlow ? (
            <p role="status" className="text-center text-sm text-muted-foreground">
              Starting the server. On the free plan this can take up to a minute.
            </p>
          ) : null}
        </form>

        {hasDemoAccount ? (
          <DemoAccount disabled={isSubmitting} onUse={() => logInWith(DEMO_ACCOUNT)} />
        ) : null}
      </div>
    </main>
  );
}
