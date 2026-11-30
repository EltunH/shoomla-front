import { useTranslation } from 'react-i18next';
import { Callout } from '@/shared/ui';
import { useSelectedFarm } from '../hooks/useSelectedFarm';

/**
 * The header farm is archived: every screen is view only but the settlement writes (owner decision 6a, 2026-11-30; BE
 * farm-scope.guard.ts:90-99, 422 F09-1). One notice in the shell, like the «Bütün bağlar» notices of the modules.
 */
export function ArchivedFarmNotice() {
  const { t } = useTranslation();
  const { farm } = useSelectedFarm();
  if (farm?.status !== 'ARCHIVED') return null;
  return (
    <Callout tone="info" className="mb-[14px]">
      {t('shell.archivedFarmNotice')}
    </Callout>
  );
}
