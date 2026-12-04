import { useTranslation } from 'react-i18next';
import { isArchived, levelIn } from '@/features/auth';
import { termVars, useAccess, useSelectedFarm, useTerm } from '@/features/farm-scope';
import { Callout } from '@/shared/ui';
import { landPermissions } from '../permissions';
import { ArchivedParcels } from './ArchivedParcels';
import { LakesCard, type LakeWaterSlot } from './LakesCard';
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
export function LandView({ lakeWater }: { lakeWater?: LakeWaterSlot }) {
  const { t } = useTranslation();
  const access = useAccess();
  const { farm, farmId, farms } = useSelectedFarm();
  const terms = useTerm();
  const { canWrite: roleCanWrite } = landPermissions(access);
  // A parcel is written inside one orchard.
  const canWrite = roleCanWrite && farmId !== null;
  // On an archived farm the shell's notice gives the reason (owner decision 6a), not the role.
  const isViewOnly =
    (levelIn(access, 'orchards') === 'view' || !roleCanWrite) && !isArchived(access);
  const create = useCreateParcelWizard(farmId);
  const onCreate = canWrite ? create.open : undefined;
  const scope = farm ? [farm] : farms;
  const scopeIds = scope.map((item) => item.id);

  return (
    <>
      <LandHeader onCreate={onCreate} />
      {isViewOnly && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {/* Not in the prototype: why a writer finds no write button here (Q109 open, default a applied; as Materials). */}
      {farm === null && roleCanWrite && (
        <Callout tone="info" className="mb-[14px]">
          {t('land.allFarmsViewOnly', termVars(terms))}
        </Callout>
      )}
      <TermToggle farmId={farmId} />
      <ParcelList
        kpis={
          <>
            {/* The sort finder sits right above the KPI row, under the empty-orchard card (P:504 after P:496). */}
            <SortFinder farmId={farmId} farms={scope} />
            <LandKpis farmId={farmId} />
          </>
        }
        farms={scope}
        isAllFarms={farm === null}
        onCreate={onCreate}
      />
      <ArchivedParcels farms={scope} canWrite={canWrite} />
      <LakesCard farmIds={scopeIds} lakeWater={lakeWater} />
      {create.wizard}
    </>
  );
}
