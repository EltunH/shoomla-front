import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { canSee, useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { ParcelDetailView } from '@/features/land';
import { ParcelVarieties, plantingPermissions, usePlantingDrawer } from '@/features/plantings';
import { MODULE_PATHS } from '@/shared/config/routes';

export function ParcelPage() {
  const { t } = useTranslation();
  const { parcelId } = useParams();
  const { role } = useCurrentUser();
  const { farmId } = useSelectedFarm();
  const plantingDrawer = usePlantingDrawer(farmId);
  if (!parcelId) return <Navigate to={MODULE_PATHS.orchards} replace />;

  // The page wires plantings into the land detail, so neither feature imports the other in a cycle.
  const seesPlantings = canSee(role, 'plantings') && farmId !== null;
  const canPlant = seesPlantings && plantingPermissions(role).canWrite;
  return (
    <>
      {/* key: another parcel is another screen (resets open dialogs). */}
      <ParcelDetailView
        key={parcelId}
        parcelId={parcelId}
        plantings={{
          onAddPlanting: canPlant ? (id) => plantingDrawer.openCreate(id) : undefined,
          varieties:
            seesPlantings && farmId
              ? (parcel) => (
                  <ParcelVarieties
                    farmId={farmId}
                    parcelId={parcel.id}
                    emptyText={t('land.detail.noPlanting')}
                  />
                )
              : undefined,
        }}
      />
      {plantingDrawer.drawer}
    </>
  );
}
