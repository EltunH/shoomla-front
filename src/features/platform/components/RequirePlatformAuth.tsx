import { useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import { restorePlatformSession } from '../api/platformClient';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

export function RequirePlatformAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const hasSession = usePlatformAuthStore((s) => s.accessToken !== null);
  const [restoring, setRestoring] = useState(!hasSession);

  useEffect(() => {
    if (usePlatformAuthStore.getState().accessToken !== null) return;
    let active = true;
    void restorePlatformSession().finally(() => {
      if (active) setRestoring(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const me = useQuery({
    queryKey: platformKeys.me,
    queryFn: ({ signal }) => platformApi.me(signal),
    enabled: hasSession,
  });

  if (!hasSession && restoring) return <ListSkeleton rows={6} />;

  if (!hasSession) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={PLATFORM_ROUTES.login} replace state={{ from }} />;
  }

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
