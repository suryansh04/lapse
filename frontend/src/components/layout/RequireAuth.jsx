import { Navigate, Outlet, useLocation } from 'react-router';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { LapseLogo } from './LapseLogo';

export function RequireAuth() {
  const { user, isLoading, loadError, isRetrying, retryLoad, logOut } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-svh items-center justify-center" role="status" aria-label="Loading">
        <LapseLogo className="size-10 animate-pulse" />
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="flex h-svh items-center justify-center p-4">
        <StatusMessage
          tone="error"
          title="Could not reach Lapse"
          description={loadError.message}
          action={
            <div className="flex gap-2">
              <Button disabled={isRetrying} onClick={() => retryLoad()}>
                {isRetrying ? 'Trying…' : 'Try again'}
              </Button>
              <Button variant="outline" onClick={logOut}>
                Log out
              </Button>
            </div>
          }
        />
      </div>
    );
  }
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
