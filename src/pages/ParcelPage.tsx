import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { canSee } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { lakeWaterQueryOptions } from '@/features/irrigation';
import { ParcelDetailView, type ParcelRowLoss } from '@/features/land';
import { ParcelFieldMaterials, ParcelRowMaterials } from '@/features/materials';
import {
  LossVoidDialog,
  ParcelVarieties,
  plantingPermissions,
  ReplantDialog,
  usePlantingDrawer,
  usePlantingNames,
} from '@/features/plantings';
import { MODULE_PATHS } from '@/shared/config/routes';

export function ParcelPage() {
  const { t } = useTranslation();
  const { parcelId } = useParams();
  const access = useAccess();
  const { farmId } = useSelectedFarm();
  const plantingDrawer = usePlantingDrawer(farmId);
  const plantingName = usePlantingNames(farmId);
  // The row card's loss buttons open the Əkmələr dialogs (P:722-723, owner Q57 a / OQ-36).
  const [replant, setReplant] = useState<{ loss: ParcelRowLoss; kvartalName: string } | null>(null);
  const [voiding, setVoiding] = useState<ParcelRowLoss | null>(null);
  if (!parcelId) return <Navigate to={MODULE_PATHS.orchards} replace />;

  // The page wires plantings into the land detail, so neither feature imports the other in a cycle.
  // «Sortlar» is read from the parcel's own orchard, also under «Bütün bağlar»; a planting is written inside one.
  // «Sortlar» is a land cell: every role that reads the detail sees it, also without the Əkmələr module (prototype
  // P:545-547, qa-muhasib and qa-aqronom live; AN-178). Adding a planting is the Əkmələr module's.
  const canPlant =
    canSee(access, 'plantings') && farmId !== null && plantingPermissions(access).canWrite;
  return (
    <>
      {/* key: another parcel is another screen (resets open dialogs). */}
      <ParcelDetailView
        key={parcelId}
        parcelId={parcelId}
        plantings={{
          onAddPlanting: canPlant
            ? (id, preset) => plantingDrawer.openCreate(id, preset)
            : undefined,
          onReplant: canPlant
            ? (loss, kvartalName) => setReplant({ loss, kvartalName })
            : undefined,
          // A loss's void also needs Əkmələr «Silə bilər» (owner Q580 a; BG1b G-31).
          onVoid: canPlant && plantingPermissions(access).canDelete ? setVoiding : undefined,
          plantingName,
          varieties: (parcel) => (
            <ParcelVarieties
              farmId={parcel.farmId}
              parcelId={parcel.id}
              emptyText={t('land.detail.noPlanting')}
            />
          ),
        }}
        // A land cell from the materials module: every role that reads the detail sees the list, also without the
        // Materiallar module (prototype P:584-600, qa-aqronom live; AN-182).
        fieldMaterials={({ parcel, farmName, kvartalName, canWrite }) => (
          <ParcelFieldMaterials
            farmId={parcel.farmId}
            parcelId={parcel.id}
            farmName={farmName}
            kvartalName={kvartalName}
            canWrite={canWrite}
          />
        )}
        rowMaterials={({ parcel, row, farmName, kvartalName, canWrite }) => (
          <ParcelRowMaterials
            farmId={parcel.farmId}
            parcelId={parcel.id}
            row={row}
            farmName={farmName}
            kvartalName={kvartalName}
            canWrite={canWrite}
          />
        )}
        // The lake tiles' «Suvarır»: the irrigation read, only for a role that reads the module (AM4-12).
        lakeWater={canSee(access, 'irrigation') ? lakeWaterQueryOptions : undefined}
      />
      {plantingDrawer.drawer}
      {replant && farmId !== null && (
        <ReplantDialog
          farmId={farmId}
          loss={replant.loss}
          varietyName={replant.loss.varietyName}
          parcelName={replant.kvartalName}
          onClose={() => setReplant(null)}
        />
      )}
      {voiding && farmId !== null && (
        <LossVoidDialog
          farmId={farmId}
          loss={voiding}
          varietyName={voiding.varietyName}
          onClose={() => setVoiding(null)}
        />
      )}
    </>
  );
}
