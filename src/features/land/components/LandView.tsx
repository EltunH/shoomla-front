import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { moduleAccess, useCurrentUser } from '@/features/auth';
import { useSelectedFarm, useTerm } from '@/features/farm-scope';
import { ROUTES } from '@/shared/config/routes';
import { Button, Callout, PageHeader } from '@/shared/ui';
import { landPermissions } from '../permissions';
import { ArchivedParcels } from './ArchivedParcels';
import { LandKpis } from './LandKpis';
import { ParcelList } from './ParcelList';
import { ParcelWizard } from './ParcelWizard';

/** Bağlar & Torpaq list screen (LAND_SPEC V1) for the selected orchard. */
export function LandView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { role } = useCurrentUser();
  const { farmId } = useSelectedFarm();
  const { level2, level3 } = useTerm();
  const [isWizardOpen, setWizardOpen] = useState(false);

  const { canWrite: roleCanWrite, canOpenDetail, canSeeRollup } = landPermissions(role);
  // Parcels belong to one orchard; the all-orchards ledger needs a backend list (LAND_SPEC L-40).
  const canWrite = roleCanWrite && farmId !== null;
  const isViewOnly = moduleAccess(role, 'orchards') === 'view' || !roleCanWrite;
  const openWizard = canWrite ? () => setWizardOpen(true) : undefined;

  return (
    <>
      <PageHeader
        title={t('shell.nav.orchards')}
        subtitle={t('land.subtitle', {
          level2: level2.toLocaleLowerCase('az'),
          level3: level3.toLocaleLowerCase('az'),
        })}
        actions={
          openWizard && (
            <Button onClick={openWizard}>
              <Plus aria-hidden className="size-[15px]" />
              {t('land.add', { term: level2 })}
            </Button>
          )
        }
      />
      {isViewOnly && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      {farmId === null ? (
        <Callout tone="info">{t('land.allFarmsNotice')}</Callout>
      ) : (
        <>
          {canSeeRollup && <LandKpis farmId={farmId} />}
          <ParcelList farmId={farmId} canOpenDetail={canOpenDetail} onCreate={openWizard} />
          {canOpenDetail && <ArchivedParcels farmId={farmId} canWrite={canWrite} />}
          {isWizardOpen && (
            <ParcelWizard
              farmId={farmId}
              parcel={null}
              onClose={() => setWizardOpen(false)}
              onSaved={(parcel) => void navigate(ROUTES.parcel(parcel.id))}
            />
          )}
        </>
      )}
    </>
  );
}
