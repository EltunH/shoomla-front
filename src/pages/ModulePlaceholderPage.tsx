import { Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleId } from '@/shared/config/routes';
import { EmptyState, PageHeader } from '@/shared/ui';

/** Stand-in for modules not built yet, so navigation and role guards can be exercised end to end. */
export function ModulePlaceholderPage({ module }: { module: ModuleId }) {
  const { t } = useTranslation();
  const title = t(`shell.nav.${module}`);
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        icon={<Sprout aria-hidden className="size-[22px]" />}
        title={title}
        description={t('common.comingSoon')}
      />
    </>
  );
}
