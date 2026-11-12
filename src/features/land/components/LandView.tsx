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
import { TermToggle } from './TermToggle';

/** Bağlar & Torpaq list screen (LAND_SPEC V1) for the selected orchard. */
export function LandView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm, farmId } = useSelectedFarm();
  const { canWrite: roleCanWrite, canOpenDetail, canSeeRollup } = landPermissions(role);
  // Parcels belong to one orchard; the all-orchards ledger needs a backend list (LAND_SPEC L-40).
  const canWrite = roleCanWrite && farmId !== null;
  const isViewOnly = moduleAccess(role, 'orchards') === 'view' || !roleCanWrite;
  const create = useCreateParcelWizard(farmId);
  const onCreate = canWrite ? create.open : undefined;

  return (
    <>
      <LandHeader onCreate={onCreate} />
      {isViewOnly && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      {farm === null ? (
        <Callout tone="info">{t('land.allFarmsNotice')}</Callout>
      ) : (
        <>
          <TermToggle />
          <ParcelList
            kpis={canSeeRollup && <LandKpis farmId={farm.id} />}
            farmId={farm.id}
            farmName={farm.name}
            canSeeRollup={canSeeRollup}
            canOpenDetail={canOpenDetail}
            onCreate={onCreate}
          />
          {canOpenDetail && <ArchivedParcels farmId={farm.id} canWrite={canWrite} />}
          {canOpenDetail && <LakesCard farmId={farm.id} />}
        </>
      )}
      {create.wizard}
    </>
  );
}
