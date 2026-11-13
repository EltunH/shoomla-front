import { useTranslation } from 'react-i18next';
import { moduleAccess, useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { Callout } from '@/shared/ui';
import { landPermissions } from '../permissions';
import { ArchivedParcels } from './ArchivedParcels';
import { LakesCard } from './LakesCard';
import { useCreateParcelWizard } from '../hooks/useCreateParcelWizard';
import { LandHeader } from './LandHeader';
import { LandKpis } from './LandKpis';
import { ParcelList } from './ParcelList';
import { SortFinder } from './SortFinder';
import { TermToggle } from './TermToggle';

/**
 * Bağlar & Torpaq list screen (LAND_SPEC V1) for the selected orchard, or every orchard of the user under «Bütün
 * bağlar» (P:10598), which is view only (owner OQ-2 c).
 */
export function LandView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm, farmId, farms } = useSelectedFarm();
  const { canWrite: roleCanWrite, canOpenDetail, canSeeRollup } = landPermissions(role);
  // A parcel is written inside one orchard.
  const canWrite = roleCanWrite && farmId !== null;
  const isViewOnly = moduleAccess(role, 'orchards') === 'view' || !roleCanWrite;
  const create = useCreateParcelWizard(farmId);
  const onCreate = canWrite ? create.open : undefined;
  const scope = farm ? [farm] : farms;
  const scopeIds = scope.map((item) => item.id);

  return (
    <>
      <LandHeader onCreate={onCreate} hasFinder={farmId !== null} />
      {isViewOnly && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      {/* Not in the prototype: why a writer finds no write button here (Q109 open, default a applied; as Materials). */}
      {farm === null && roleCanWrite && (
        <Callout tone="info" className="mb-[14px]">
          {t('land.allFarmsViewOnly')}
        </Callout>
      )}
      <TermToggle />
      <ParcelList
        kpis={
          <>
            {/* The sort finder sits right above the KPI row, under the empty-orchard card (P:504 after P:496). */}
            {farmId !== null && <SortFinder farmId={farmId} />}
            {canSeeRollup && <LandKpis farmId={farmId} />}
          </>
        }
        farms={scope}
        isAllFarms={farm === null}
        canSeeRollup={canSeeRollup}
        canOpenDetail={canOpenDetail}
        onCreate={onCreate}
      />
      {canOpenDetail && (
        <ArchivedParcels farms={scope} isAllFarms={farm === null} canWrite={canWrite} />
      )}
      {canOpenDetail && <LakesCard farmIds={scopeIds} />}
      {create.wizard}
    </>
  );
}
