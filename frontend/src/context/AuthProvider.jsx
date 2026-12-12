import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { queryKeys } from '@/api/queryKeys';
import { clearAuthToken, readAuthToken, saveAuthToken } from '@/lib/authToken';
import { httpClient, SESSION_EXPIRED_EVENT } from '@/lib/httpClient';
import { AuthContext } from './authContext';

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(readAuthToken);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => (await httpClient.get('/users/me')).data.data,
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });

  const logOut = useCallback(() => {
    clearAuthToken();
    setToken(null);
    // Don't show the next user the last user's cached data.
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, logOut);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, logOut);
  }, [logOut]);

  const logIn = useCallback(
    async ({ email, password }) => {
      const response = await httpClient.post('/sessions', { email, password });
      const session = response.data.data;
      saveAuthToken(session.token);
      queryClient.setQueryData(queryKeys.me, session.user);
      setToken(session.token);
      return session.user;
    },
    [queryClient],
  );

  const user = meQuery.data;
  // Only a 401 logs out. A network or server error keeps the token and offers a retry.
  const loadError = token && !user && meQuery.isError ? meQuery.error : null;
  const retryLoad = meQuery.refetch;

  const value = useMemo(
    () => ({
      user: token ? user : null,
      isAdmin: user?.role === 'admin',
      isLoading: Boolean(token) && meQuery.isPending,
      loadError,
      isRetrying: meQuery.isFetching,
      retryLoad,
      logIn,
      logOut,
    }),
    [token, user, meQuery.isPending, meQuery.isFetching, loadError, retryLoad, logIn, logOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
