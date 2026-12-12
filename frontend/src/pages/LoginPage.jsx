import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Field } from '@/components/forms/Field';
import { FormError } from '@/components/forms/FormError';
import { LapseLogo } from '@/components/layout/LapseLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';

export function LoginPage() {
  const { user, logIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) return <Navigate to={location.state?.from ?? '/'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setError(null);
    try {
      await logIn({ email: form.get('email'), password: form.get('password') });
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (loginError) {
      setError(loginError);
      setIsSubmitting(false);
    }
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
        </form>
      </div>
    </main>
  );
}
