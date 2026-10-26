import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useMeQuery } from '../api/useMeQuery';
import { useSessionStore } from '../store/useSessionStore';

/** Route guard: without a session goes to the login page and remembers where the user wanted to go. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const hasSession = useSessionStore((state) => state.accessToken !== null);
  const me = useMeQuery();

  if (!hasSession)
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname }} />;
  if (me.isPending) return <ListSkeleton rows={6} />;
  if (me.isError) {
    return (
      <div className="p-6">
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      </div>
    );
  }
  return children;
}
