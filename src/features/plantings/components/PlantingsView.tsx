import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { moduleAccess, useCurrentUser } from '@/features/auth';
import { useParcelLabel, useProductName } from '@/features/land';
import { useSelectedFarm } from '@/features/farm-scope';
import { Button, Callout, ErrorState, ListSkeleton, PageHeader } from '@/shared/ui';
import { distinctVarietyIds } from '../format';
import { usePlantingDrawer } from '../hooks/usePlantingDrawer';
import { useParcelPlantings } from '../hooks/useParcelPlantings';
import { plantingPermissions } from '../permissions';
import type { Planting, PlantingLoss } from '../types';
import { LossDialog } from './LossDialog';
import { ParcelPlantingList } from './ParcelPlantingList';
import { ParcelPlantingPanel, type PanelTab } from './ParcelPlantingPanel';
import { PlantingKpis } from './PlantingKpis';
import { ReplantDialog } from './ReplantDialog';
import { SeasonStrip } from './SeasonStrip';

type PlantingDrawerApi = ReturnType<typeof usePlantingDrawer>;

function OrchardPlantings({
  farmId,
  farmName,
  canWrite,
  canManageSeasons,
  drawer,
}: {
  farmId: string;
  farmName: string;
  canWrite: boolean;
  canManageSeasons: boolean;
  /** The screen's one planting drawer (also opened from the header). */
  drawer: PlantingDrawerApi;
}) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  const data = useParcelPlantings(farmId);
  const [lossFor, setLossFor] = useState<Planting | null>(null);
  const [replantFor, setReplantFor] = useState<PlantingLoss | null>(null);

  // The open parcel and tab live in the URL (PLANTINGS_SPEC 1.3), so back / reload keep them.
  const selectedId = params.get('parcel');
  const tab: PanelTab = params.get('tab') === 'history' ? 'history' : 'varieties';
  const select = (parcelId: string | null, nextTab: PanelTab = 'varieties') =>
    setParams(
      parcelId ? { parcel: parcelId, ...(nextTab === 'history' ? { tab: nextTab } : {}) } : {},
      {
        replace: true,
      },
    );
  const selected = data.parcels.find((parcel) => parcel.id === selectedId);
  // Varieties planted on a product's parcels, by name (grouping for the season panel, no arithmetic).
  const varietiesOf = (productId: string) =>
    distinctVarietyIds(
      data.parcels
        .filter((parcel) => parcel.productId === productId)
        .flatMap((parcel) => data.plantingsOf(parcel.id)),
    ).sort((a, b) => data.varietyName(a).localeCompare(data.varietyName(b), 'az'));
  const replantPlanting =
    replantFor && selected
      ? data.plantingsOf(selected.id).find((planting) => planting.id === replantFor.plantingId)
      : undefined;

  if (data.isPending) return <ListSkeleton rows={5} />;
  if (data.error) return <ErrorState error={data.error} onRetry={data.retry} />;

  return (
    <>
      <PlantingKpis />
      <SeasonStrip
        farmId={farmId}
        farmName={farmName}
        varietiesOf={varietiesOf}
        varietyName={data.varietyName}
        canManage={canManageSeasons}
      />
      <div className="flex flex-wrap items-start gap-[14px]">
        <ParcelPlantingList
          farmId={farmId}
          parcels={data.parcels}
          plantingsOf={data.plantingsOf}
          varietyName={data.varietyName}
          selectedId={selected?.id ?? null}
          // Desktop: clicking the open parcel again closes the panel (P:16469).
          onSelect={(parcelId) => select(parcelId === selected?.id ? null : parcelId)}
          onAdd={canWrite ? (parcelId) => drawer.openCreate(parcelId) : undefined}
          className={selected ? 'max-md:hidden' : undefined}
        />
        {selected && (
          <ParcelPlantingPanel
            farmId={farmId}
            parcel={selected}
            plantings={data.plantingsOf(selected.id)}
            varietyName={data.varietyName}
            tab={tab}
            onTab={(next) => select(selected.id, next)}
            onClose={() => select(null)}
            onAdd={canWrite ? () => drawer.openCreate(selected.id) : undefined}
            onEdit={canWrite ? drawer.openEdit : undefined}
            onLoss={canWrite ? setLossFor : undefined}
            onReplant={canWrite ? setReplantFor : undefined}
          />
        )}
      </div>
      {lossFor && selected && (
        <LossDialog
          farmId={farmId}
          planting={lossFor}
          parcelName={`${productName(selected.productId)} · ${parcelLabel(selected)}`}
          varietyName={data.varietyName(lossFor.varietyId)}
          onClose={() => setLossFor(null)}
        />
      )}
      {replantFor && selected && replantPlanting && (
        <ReplantDialog
          farmId={farmId}
          loss={replantFor}
          varietyName={data.varietyName(replantPlanting.varietyId)}
          parcelName={t('plantings.drawer.parcelOption', {
            product: productName(selected.productId),
            label: parcelLabel(selected),
          })}
          onClose={() => setReplantFor(null)}
        />
      )}
    </>
  );
}

/** «Əkmələr & Mövsümlər» screen (PLANTINGS_SPEC section 8.1, iteration 1) for the selected orchard. */
export function PlantingsView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm, farmId } = useSelectedFarm();
  const { canWrite: roleCanWrite, canManageSeasons } = plantingPermissions(role);
  // Plantings belong to one orchard's parcels; "all orchards" is read-only, like land.
  const canWrite = roleCanWrite && farmId !== null;
  const isViewOnly = moduleAccess(role, 'plantings') === 'view' || !roleCanWrite;
  const drawer = usePlantingDrawer(farmId);

  return (
    <>
      <PageHeader
        title={t('shell.nav.plantings')}
        subtitle={t('plantings.subtitle')}
        actions={
          canWrite ? (
            // Header create: first parcel, no variety preselected (P:16442-16444).
            <Button size="page" onClick={() => drawer.openCreate(null, false)}>
              <Plus aria-hidden className="size-[15px]" />
              {t('plantings.add')}
            </Button>
          ) : undefined
        }
      />
      {isViewOnly && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      {farm === null ? (
        <Callout tone="info">{t('plantings.allFarmsNotice')}</Callout>
      ) : (
        <OrchardPlantings
          farmId={farm.id}
          farmName={farm.name}
          canWrite={canWrite}
          canManageSeasons={canManageSeasons}
          drawer={drawer}
        />
      )}
      {drawer.drawer}
    </>
  );
}
