import { Plus } from 'lucide-react';
import { useQueries } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { productName, varietyChipName } from '@/features/registry';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { isArchived, levelIn } from '@/features/auth';
import {
  allParcelsQueryOptions,
  parcelLabelOf,
  productsQueryOptions,
  useParcelLabel,
  useProductName,
} from '@/features/land';
import {
  termsOf,
  termVars,
  useAccess,
  useFarmSettingsList,
  useSelectedFarm,
  useTerm,
} from '@/features/farm-scope';
import { Button, Callout, ErrorState, ListSkeleton, PageHeader, Skeleton } from '@/shared/ui';
import { isNoRoute, plantingKeys, plantingsApi } from '../api/plantingsApi';
import { useParcelSummaryQuery } from '../api/usePlantingQueries';
import { matchesParcelSearch } from '../format';
import { usePlantingDrawer } from '../hooks/usePlantingDrawer';
import { usePlantSearchStore } from '../store/usePlantSearchStore';
import { useParcelPlantings } from '../hooks/useParcelPlantings';
import { plantingPermissions } from '../permissions';
import type { Planting, PlantingLoss } from '../types';
import { DeletePlantingDialog } from './DeletePlantingDialog';
import { LossDialog } from './LossDialog';
import { ParcelGroups, ParcelListCard } from './ParcelPlantingList';
import { ParcelPlantingPanel, type PanelTab } from './ParcelPlantingPanel';
import { PlantingKpis } from './PlantingKpis';
import { LossVoidDialog } from './LossVoidDialog';
import { ReplantDialog } from './ReplantDialog';
import { SeasonStrip } from './SeasonStrip';

type PlantingDrawerApi = ReturnType<typeof usePlantingDrawer>;
type Farm = { id: string; name: string };
/** Open planting cards of the screen (prototype `expandedPlantings`, P:8994-8996). */
type Expanded = {
  expandedIds: ReadonlySet<string>;
  onToggleExpanded: (plantingId: string) => void;
};

/** The open parcel, its tab and (in «Bütün bağlar») its orchard live in the URL, so back / reload keep them. */
function usePanelParams() {
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: PanelTab = tabParam === 'history' || tabParam === 'rowMap' ? tabParam : 'varieties';
  const parcelId = params.get('parcel');
  // The URL updates after the click, so a double click would read the old parcel twice; the last pick lives here.
  const lastPick = useRef(parcelId);
  useEffect(() => {
    lastPick.current = parcelId;
  }, [parcelId]);
  const select = (
    nextParcelId: string | null,
    nextTab: PanelTab = 'varieties',
    farmId: string | null = null,
  ) => {
    lastPick.current = nextParcelId;
    setParams(
      nextParcelId
        ? {
            ...(farmId ? { farm: farmId } : {}),
            parcel: nextParcelId,
            ...(nextTab === 'varieties' ? {} : { tab: nextTab }),
          }
        : {},
      { replace: true },
    );
  };
  return {
    parcelId,
    farmId: params.get('farm'),
    tab,
    /** A list row click: opens the parcel, or closes it when it is the open one (P:16677). */
    toggle: (rowParcelId: string, farmId: string | null = null) =>
      select(lastPick.current === rowParcelId ? null : rowParcelId, 'varieties', farmId),
    select,
  };
}

function OrchardPlantings({
  farmId,
  farmName,
  canWrite,
  canManageSeasons,
  drawer,
  expanded,
}: {
  farmId: string;
  farmName: string;
  canWrite: boolean;
  canManageSeasons: boolean;
  expanded: Expanded;
  /** The screen's one planting drawer (also opened from the header). */
  drawer: PlantingDrawerApi;
}) {
  const { t } = useTranslation();
  const panel = usePanelParams();
  const { canDelete } = plantingPermissions(useAccess());
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  const data = useParcelPlantings(farmId);
  const summary = useParcelSummaryQuery(farmId);
  const { search, setSearch } = usePlantSearchStore();
  const [lossFor, setLossFor] = useState<Planting | null>(null);
  const [deleteFor, setDeleteFor] = useState<Planting | null>(null);
  const [replantFor, setReplantFor] = useState<PlantingLoss | null>(null);
  const [voidFor, setVoidFor] = useState<PlantingLoss | null>(null);

  const select = (parcelId: string | null, nextTab?: PanelTab) => panel.select(parcelId, nextTab);
  const selected = data.parcels.find((parcel) => parcel.id === panel.parcelId);
  // An archived parcel's panel is view only: the backend refuses writes on it (owner OQ-28 a, OQ-29 a).
  const canWritePanel = canWrite && selected?.status === 'ACTIVE';
  const replantPlanting =
    replantFor && selected
      ? data.plantingsOf(selected.id).find((planting) => planting.id === replantFor.plantingId)
      : undefined;
  const voidPlanting =
    voidFor && selected
      ? data.plantingsOf(selected.id).find((planting) => planting.id === voidFor.plantingId)
      : undefined;

  if (data.isPending) return <ListSkeleton rows={5} />;
  if (data.error) return <ErrorState error={data.error} onRetry={data.retry} />;

  return (
    <>
      <PlantingKpis farmId={farmId} />
      <SeasonStrip farms={[{ farmId, farmName }]} canManage={canManageSeasons} />
      <div className="flex flex-wrap items-start gap-[14px]">
        <ParcelListCard
          search={search}
          onSearch={setSearch}
          className={selected ? 'max-md:hidden' : undefined}
        >
          {/* The summary is a read the backend lacks (BR-39): its 404 / 422 leaves the cells «—» (BW8f1). */}
          {summary.isError && !isNoRoute(summary.error) && (
            <div className="p-4">
              <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
            </div>
          )}
          <ParcelGroups
            farmId={farmId}
            parcels={data.parcels}
            plantingsOf={data.plantingsOf}
            varietyName={data.varietyName}
            summaryOf={(parcelId) => summary.data?.find((item) => item.parcelId === parcelId)}
            search={search}
            selectedId={selected?.id ?? null}
            // Desktop: clicking the open parcel again closes the panel (P:16469).
            onSelect={(parcelId) => panel.toggle(parcelId)}
            onAdd={canWrite ? (parcelId) => drawer.openCreate(parcelId) : undefined}
            showEmpty
          />
        </ParcelListCard>
        {selected && (
          <ParcelPlantingPanel
            farmId={farmId}
            parcel={selected}
            plantings={data.plantingsOf(selected.id)}
            summary={summary.data?.find((item) => item.parcelId === selected.id)}
            varietyName={data.varietyName}
            varietyColor={data.varietyColor}
            tab={panel.tab}
            onTab={(next) => select(selected.id, next)}
            {...expanded}
            onClose={() => select(null)}
            onAdd={canWritePanel ? () => drawer.openCreate(selected.id) : undefined}
            onEdit={canWritePanel ? drawer.openEdit : undefined}
            onLoss={canWritePanel ? setLossFor : undefined}
            // The delete and a loss's void also need Əkmələr «Silə bilər» (owner Q580 a; BG1b G-31).
            onDelete={canWritePanel && canDelete ? setDeleteFor : undefined}
            onReplant={canWritePanel ? setReplantFor : undefined}
            onVoid={canWritePanel && canDelete ? setVoidFor : undefined}
          />
        )}
      </div>
      {lossFor && selected && (
        <LossDialog
          farmId={farmId}
          planting={lossFor}
          parcel={selected}
          varietyName={data.varietyName(lossFor.varietyId, lossFor.varietyName)}
          // Archived parcels take no new trees (P:13615, backend R-f).
          moveTargets={data.parcels.filter(
            (parcel) => parcel.id !== selected.id && parcel.status === 'ACTIVE',
          )}
          onClose={() => setLossFor(null)}
        />
      )}
      {deleteFor && selected && (
        <DeletePlantingDialog
          farmId={farmId}
          farmName={farmName}
          planting={deleteFor}
          varietyName={data.varietyName(deleteFor.varietyId, deleteFor.varietyName)}
          parcelName={t('plantings.deleteDialog.parcel', {
            product: productName(selected.productId, selected.productName),
            label: parcelLabel(selected),
          })}
          onClose={() => setDeleteFor(null)}
        />
      )}
      {replantFor && selected && replantPlanting && (
        <ReplantDialog
          farmId={farmId}
          loss={replantFor}
          varietyName={data.varietyName(replantPlanting.varietyId, replantPlanting.varietyName)}
          parcelName={t('plantings.drawer.parcelOption', {
            product: productName(selected.productId, selected.productName),
            label: parcelLabel(selected),
          })}
          onClose={() => setReplantFor(null)}
        />
      )}
      {voidFor && selected && (
        <LossVoidDialog
          farmId={farmId}
          loss={voidFor}
          varietyName={data.varietyName(voidPlanting?.varietyId ?? '', voidPlanting?.varietyName)}
          onClose={() => setVoidFor(null)}
        />
      )}
    </>
  );
}

/** One orchard's groups of one product in the merged «Bütün bağlar» list. */
function FarmGroups({
  farm,
  search,
  selectedId,
  onSelect,
  productName,
  showSummaryError,
}: {
  farm: Farm;
  search: string;
  selectedId: string | null;
  onSelect: (parcelId: string) => void;
  productName: string;
  showSummaryError: boolean;
}) {
  const data = useParcelPlantings(farm.id);
  const summary = useParcelSummaryQuery(farm.id);
  if (data.isPending) return null;
  if (data.error) return <ErrorState error={data.error} onRetry={data.retry} />;
  return (
    <>
      {/* Once per orchard, on its first group (gate G-2). */}
      {showSummaryError && summary.isError && !isNoRoute(summary.error) && (
        <div className="p-4">
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        </div>
      )}
      <ParcelGroups
        farmId={farm.id}
        farmName={farm.name}
        parcels={data.parcels}
        plantingsOf={data.plantingsOf}
        varietyName={data.varietyName}
        summaryOf={(parcelId) => summary.data?.find((item) => item.parcelId === parcelId)}
        search={search}
        selectedId={selectedId}
        onSelect={onSelect}
        onAdd={undefined}
        productName={productName}
      />
    </>
  );
}

/**
 * Rows of «Bütün bağlar» (P:16680-16686), from every page of every orchard: the prototype sorts the parcels that match
 * the search by product, then label, and groups them «farm · product» in that order. Labels come from the position
 * here, so within a product an orchard comes first by its lowest matching position, then by its place in the list.
 */
function useMergedGroups(farms: Farm[], search: string) {
  const { t } = useTranslation();
  // Each orchard's rows carry its own term (owner Q146 c), so the search reads that label; base while loading.
  const settings = useFarmSettingsList(farms.map((farm) => farm.id));
  const queriesOf = <T,>(make: (farmId: string) => T) => farms.map((farm) => make(farm.id));
  const products = useQueries({ queries: queriesOf(productsQueryOptions) });
  const parcels = useQueries({
    queries: queriesOf((farmId) => allParcelsQueryOptions(farmId, 'ACTIVE')),
  });
  // Archived parcels are listed too (owner OQ-27 b, P:16680).
  const archived = useQueries({
    queries: queriesOf((farmId) => allParcelsQueryOptions(farmId, 'ARCHIVED')),
  });
  const plantings = useQueries({
    queries: queriesOf((farmId) => ({
      queryKey: plantingKeys.list(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => plantingsApi.list(farmId, signal),
    })),
  });
  const varieties = useQueries({
    queries: queriesOf((farmId) => ({
      queryKey: plantingKeys.varieties(farmId),
      queryFn: ({ signal }: { signal: AbortSignal }) => plantingsApi.varieties(farmId, signal),
    })),
  });
  const all = [...products, ...parcels, ...archived, ...plantings, ...varieties];
  const failed = all.filter((query) => query.isError);
  const rows = farms.flatMap((farm, farmIndex) => {
    // An orchard with a failed read lists nothing: its groups would mount, refetch the failed query and loop.
    const reads = [products, parcels, archived, plantings, varieties].map(
      (list) => list[farmIndex],
    );
    if (reads.some((query) => query?.isError)) return [];
    const productNames = new Map(
      products[farmIndex]?.data?.items.map((item) => [item.id, productName(item, t)]),
    );
    const varietyNames = new Map(
      varieties[farmIndex]?.data?.map((item) => [item.id, varietyChipName(item, t)]),
    );
    const parcelLabel = parcelLabelOf(t, termsOf(settings?.[farmIndex], t).level2);
    return [...(parcels[farmIndex]?.data ?? []), ...(archived[farmIndex]?.data ?? [])].flatMap(
      (parcel) => {
        // The current name of a listed product, the stored one after a delete (owner Q463 b).
        const productName = productNames.get(parcel.productId) ?? parcel.productName ?? '—';
        const names = (plantings[farmIndex]?.data ?? [])
          .filter((planting) => planting.parcelId === parcel.id)
          // The label the row shows: a system sort by its key (FF-b-4, gate G-6).
          .map((planting) =>
            varietyChipName(
              {
                name: planting.varietyName ?? varietyNames.get(planting.varietyId) ?? '',
                systemKey: planting.varietySystemKey,
              },
              t,
            ),
          );
        const varieties = names.length
          ? [...new Set(names)].join(' · ')
          : t('plantings.list.noPlanting');
        return matchesParcelSearch(search, [parcelLabel(parcel), productName, varieties])
          ? [{ farm, farmIndex, productName, position: parcel.position ?? Infinity }]
          : [];
      },
    );
  });
  const groups = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const key = `${row.farm.id}|${row.productName}`;
    const seen = groups.get(key);
    if (!seen || row.position < seen.position) groups.set(key, row);
  }
  return {
    groups: [...groups.values()].sort(
      (a, b) =>
        a.productName.localeCompare(b.productName, 'az') ||
        a.position - b.position ||
        a.farmIndex - b.farmIndex,
    ),
    isPending: all.some((query) => query.isPending),
    failed,
    retry: () => {
      for (const query of failed) void query.refetch();
    },
  };
}

/** The selected parcel's panel in «Bütün bağlar»: read only (owner OQ-2 c). */
function FarmPanel({
  farmId,
  parcelId,
  tab,
  onTab,
  onClose,
  expanded,
}: {
  farmId: string;
  parcelId: string;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
  expanded: Expanded;
}) {
  const data = useParcelPlantings(farmId);
  const summary = useParcelSummaryQuery(farmId);
  const parcel = data.parcels.find((item) => item.id === parcelId);
  if (!parcel) return null;
  return (
    <ParcelPlantingPanel
      farmId={farmId}
      parcel={parcel}
      plantings={data.plantingsOf(parcel.id)}
      summary={summary.data?.find((item) => item.parcelId === parcel.id)}
      varietyName={data.varietyName}
      varietyColor={data.varietyColor}
      tab={tab}
      onTab={onTab}
      {...expanded}
      onClose={onClose}
      onAdd={undefined}
      onEdit={undefined}
      onLoss={undefined}
      onDelete={undefined}
      onReplant={undefined}
      onVoid={undefined}
    />
  );
}

/**
 * «Bütün bağlar» (P:16683-16685, P:14420): every orchard's parcels in one list grouped «farm · product», its seasons in
 * one strip, a parcel opens in the panel. View only (owner OQ-2 c, 2026-11-03): no write and no season close here.
 */
function AllFarmsPlantings({ farms, expanded }: { farms: Farm[]; expanded: Expanded }) {
  const { t } = useTranslation();
  const panel = usePanelParams();
  const { search, setSearch } = usePlantSearchStore();
  const merged = useMergedGroups(farms, search);
  // «Bütün bağlar»: the base term (owner Q137 a).
  const terms = termVars(useTerm());
  const isOpen = panel.farmId !== null && panel.parcelId !== null;
  return (
    <>
      <PlantingKpis farmId={null} />
      <SeasonStrip
        farms={farms.map((farm) => ({ farmId: farm.id, farmName: farm.name }))}
        canManage={false}
      />
      <div className="flex flex-wrap items-start gap-[14px]">
        <ParcelListCard
          search={search}
          onSearch={setSearch}
          className={isOpen ? 'max-md:hidden' : undefined}
        >
          {merged.isPending && <Skeleton className="mx-4 my-3 h-10" />}
          {!merged.isPending && merged.failed[0] && (
            <div className="p-4">
              <ErrorState error={merged.failed[0].error} onRetry={merged.retry} />
            </div>
          )}
          {/* No active parcel anywhere, or none matches the search: «T tapılmadı.» (P:1078, P:16686). */}
          {!merged.isPending && merged.failed.length === 0 && merged.groups.length === 0 && (
            <p className="px-4 py-[22px] text-center text-compact text-muted">
              {t('plantings.list.noResults', terms)}
            </p>
          )}
          {/* In the DOM in screen order, so Tab and screen readers follow it; a failed orchard does not hide the rest. */}
          {!merged.isPending &&
            merged.groups.map(({ farm, productName }, index) => (
              <FarmGroups
                key={`${productName}-${farm.id}`}
                productName={productName}
                farm={farm}
                showSummaryError={
                  merged.groups.findIndex((group) => group.farm.id === farm.id) === index
                }
                search={search}
                selectedId={panel.farmId === farm.id ? panel.parcelId : null}
                onSelect={(parcelId) => panel.toggle(parcelId, farm.id)}
              />
            ))}
        </ParcelListCard>
        {panel.farmId && panel.parcelId && (
          <FarmPanel
            farmId={panel.farmId}
            parcelId={panel.parcelId}
            tab={panel.tab}
            onTab={(next) => panel.select(panel.parcelId, next, panel.farmId)}
            onClose={() => panel.select(null)}
            expanded={expanded}
          />
        )}
      </div>
    </>
  );
}

/** The navigation state of a header search planting hit (`features/search`, AU5). */
const arrivalSchema = z.object({ plantSearch: z.string() });

/** A header search planting hit: «Kvartallar» searched by its sort (`plantSearch:e.sort`, P:14331), read once. */
function useSearchArrival() {
  const location = useLocation();
  const navigate = useNavigate();
  const sort = arrivalSchema.safeParse(location.state).data?.plantSearch ?? null;
  useEffect(() => {
    if (sort === null) return;
    usePlantSearchStore.getState().setSearch(sort);
    void navigate({ search: location.search }, { replace: true, state: null });
  }, [sort, location.search, navigate]);
}

/** «Əkmələr & Mövsümlər» screen (PLANTINGS_SPEC section 8.1) for the selected orchard or all of them. */
export function PlantingsView() {
  const { t } = useTranslation();
  useSearchArrival();
  const access = useAccess();
  const { farm, farmId, farms } = useSelectedFarm();
  const { canWrite: roleCanWrite, canManageSeasons } = plantingPermissions(access);
  // Plantings belong to one orchard's parcels; "all orchards" is read-only, like land.
  const canWrite = roleCanWrite && farmId !== null;
  // On an archived farm the shell's notice gives the reason (owner decision 6a), not the role.
  const isViewOnly =
    (levelIn(access, 'plantings') === 'view' || !roleCanWrite) && !isArchived(access);
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(new Set());
  // After a save the record is expanded; no panel opens, so it shows where its kvartal panel is open (P:13544, gate G-1).
  const drawer = usePlantingDrawer(farmId, (planting) =>
    setExpandedIds((ids) => new Set(ids).add(planting.id)),
  );
  const expanded: Expanded = {
    expandedIds,
    onToggleExpanded: (plantingId) =>
      setExpandedIds((ids) => {
        const next = new Set(ids);
        if (!next.delete(plantingId)) next.add(plantingId);
        return next;
      }),
  };

  return (
    <>
      <PageHeader
        title={t('shell.nav.plantings')}
        subtitle={t('plantings.subtitle')}
        actions={
          canWrite ? (
            // Header create: the kept draft, else the first parcel with no variety (P:16651-16652, OQ-30 a).
            <Button size="page" onClick={() => drawer.openCreate(null)}>
              <Plus aria-hidden className="size-[15px]" />
              {t('plantings.add')}
            </Button>
          ) : undefined
        }
      />
      {isViewOnly && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      {farm === null ? (
        <AllFarmsPlantings farms={farms} expanded={expanded} />
      ) : (
        <OrchardPlantings
          farmId={farm.id}
          farmName={farm.name}
          canWrite={canWrite}
          canManageSeasons={canManageSeasons}
          drawer={drawer}
          expanded={expanded}
        />
      )}
      {drawer.drawer}
    </>
  );
}
