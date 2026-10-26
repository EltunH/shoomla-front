import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MODULE_PATHS } from '@/shared/config/routes';
import { Button, EmptyState } from '@/shared/ui';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t('common.notFoundPage.title')}
      action={
        <Button asChild variant="secondary">
          <Link to={MODULE_PATHS.dashboard}>{t('common.notFoundPage.back')}</Link>
        </Button>
      }
    />
  );
}
