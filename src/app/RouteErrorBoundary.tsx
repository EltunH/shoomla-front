import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';
import { Button } from '@/shared/ui';

/** Route-level error boundary: a user-facing message instead of a blank screen; the error goes to the console. */
export function RouteErrorBoundary() {
  const { t } = useTranslation();
  const error = useRouteError();

  useEffect(() => {
    console.error('[route] Unhandled error', error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto mt-20 flex max-w-md flex-col items-center gap-3 px-4 text-center"
    >
      <h1 className="text-page-title font-bold text-ink">{t('common.boundary.title')}</h1>
      <p className="text-control text-muted">{t('common.boundary.text')}</p>
      <Button onClick={() => window.location.reload()}>{t('common.actions.reload')}</Button>
    </div>
  );
}
