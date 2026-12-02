import type { TFunction } from 'i18next';
import { CalendarRange } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { termVars, useTerm } from '@/features/farm-scope';
import { type SeasonMaya, useMayaSeasonViewStore, useSeasonMayaQuery } from '@/features/finance';
import { useParcelLabel, useProductName, type Parcel } from '@/features/land';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatDateTime,
  formatKg,
  formatManat,
  formatPerKg,
  formatWeight,
} from '@/shared/lib/format';
import { ErrorState, LoadingLabel, Skeleton, toast } from '@/shared/ui';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { isNoRoute } from '../api/plantingsApi';
import {
  useSeasonParcelsQuery,
  useSeasonsQuery,
  useSeasonStatusQuery,
} from '../api/usePlantingQueries';
import { useSetBearingYearMutation } from '../api/usePlantingMutations';
import { distinctVarietyIds, seasonStatusText } from '../format';
import { useActiveParcels } from '../hooks/useActiveParcels';
import { usePlantingsByParcel } from '../hooks/useParcelPlantings';
import type { Season, SeasonParcel, SeasonStatusDetail } from '../types';
import { CloseSeasonDialog } from './CloseSeasonDialog';
import { ReopenSeasonDialog } from './ReopenSeasonDialog';
import { SeasonSortDialog, type SortMark } from './SeasonSortDialog';

// Sort table grid of the prototype (P:953).
const GRID =
  'grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.9fr)] gap-2 ps-[33px] pe-3';
// The prototype keeps the six columns on a phone (P:953); real figures are wider than its «0 kq», so they wrap
// inside their cell instead of running into the next one.
const NUMBER = 'tnum [overflow-wrap:anywhere]';
const SMALL_BUTTON =
  'min-h-10 rounded-[8px] border bg-surface px-3 text-label disabled:cursor-not-allowed';
const CHIP = 'rounded-md px-[7px] py-0.5 text-caption font-bold';

export type SeasonFarm = { farmId: string; farmName: string };

// TFunction, not ReturnType<typeof useTranslation>['t']: the latter is too deep for tsc with the full key set.
const rangeOf = (season: Season, t: TFunction) =>
  season.endOn
    ? t('plantings.season.rangeClosed', {
        start: formatDate(season.startOn),
        end: formatDate(season.endOn),
      })
    : t('plantings.season.rangeOpen', { start: formatDate(season.startOn) });

/** «09-25» → «25.09». */
const dayMonth = (monthDay: string) => monthDay.split('-').reverse().join('.');

type MayaRow = SeasonMaya['varieties'][number];

/**
 * The row's harvest, cost (with the R-07g carry suffixes) and maya, shared by the row and its sort modal (P:14482):
 * openapi `GET /v1/finance/maya` (BW8j5, `totalAmount`); the young harvest and the carry out / in are read when the
 * backend sends them (pending BR-64, AN-135).
 */
function figuresOf(row: MayaRow | undefined, t: TFunction) {
  const harvest = formatWeight(row?.harvestGram ?? 0);
  const young = row?.youngHarvestGram ?? 0;
  const deferred = row?.deferredAmount ?? 0;
  const carried = row?.carriedInAmount ?? 0;
  return {
    harvest:
      young > 0
        ? t('plantings.season.harvestYoung', {
            kg: harvest,
            young: formatKg(young, { unit: false }),
          })
        : harvest,
    cost: [
      formatManat(row?.totalAmount ?? 0),
      deferred > 0 ? t('plantings.season.costDeferred', { amount: formatManat(deferred) }) : '',
      carried > 0 ? t('plantings.season.costCarried', { amount: formatManat(carried) }) : '',
    ].join(''),
    maya: row?.costPerKgE4 != null ? formatPerKg(row.costPerKgE4) : '—',
  };
}

const ARCHIVE_FIGURES = { harvest: '—', cost: '—', maya: '—' };

function VarietyRows({
  ids,
  maya,
  markOf,
  varietyName,
  onOpen,
  isArchiveViewed,
}: {
  ids: string[];
  maya: SeasonMaya;
  /** The Maya tab shows a closed season of this orchard · product: no figures here (P:14445). */
  isArchiveViewed: boolean;
  markOf: (varietyId: string) => SortMark;
  varietyName: (varietyId: string) => string;
  /** A row click opens its sort modal (P:14445). */
  onOpen: (varietyId: string) => void;
}) {
  const { t } = useTranslation();
  return ids.map((varietyId) => {
    const row = maya.varieties.find((item) => item.varietyId === varietyId);
    const mark = markOf(varietyId);
    const figures = isArchiveViewed ? ARCHIVE_FIGURES : figuresOf(row, t);
    // One status per row, by priority: done › window ended › harvest outside the window › ongoing (P:14443).
    const state = mark.doneOn
      ? {
          text: t('plantings.season.state.done', { date: formatDate(mark.doneOn) }),
          tone: 'text-ink-3',
        }
      : mark.windowEnded
        ? { text: t('plantings.season.state.windowEnded'), tone: 'text-warning-strong' }
        : mark.outOfWindowCount
          ? {
              text: t('plantings.season.state.outOfWindow', { count: mark.outOfWindowCount }),
              tone: 'text-warning-strong',
            }
          : { text: t('plantings.season.state.ongoing'), tone: 'text-brand-700' };
    return (
      <button
        type="button"
        key={varietyId}
        data-season-sort-row
        onClick={() => onOpen(varietyId)}
        // `.agri-row:hover` (P:30).
        className={cn(
          GRID,
          'min-h-11 w-full items-center border-t border-hairline py-2 text-start text-compact hover:bg-canvas',
        )}
      >
        <span className="font-semibold [overflow-wrap:anywhere]">{varietyName(varietyId)}</span>
        {/* A window needs both sides (P:14442 `W`); one side alone is «— təyin edin» in #94a3b8. */}
        <span
          className={cn(
            'text-label tnum',
            mark.windowFrom && mark.windowTo ? 'text-ink-3' : 'text-subtle',
          )}
        >
          {mark.windowFrom && mark.windowTo
            ? t('plantings.season.window', {
                from: dayMonth(mark.windowFrom),
                to: dayMonth(mark.windowTo),
              })
            : t('plantings.season.windowUnset')}
        </span>
        <span className={cn('text-badge font-bold [overflow-wrap:anywhere]', state.tone)}>
          {state.text}
        </span>
        <span className={NUMBER}>{figures.harvest}</span>
        <span className={cn(NUMBER, 'text-ink-3')}>{figures.cost}</span>
        <span className={cn(NUMBER, 'font-bold')}>{figures.maya}</span>
      </button>
    );
  });
}

/**
 * «▸ Kvartallar (4) · 1 cavan — 41 ₼ sərmayə» and the bearing-year rows (P:964-980, P:14459-14476): the rows from
 * `GET /seasons/{id}/parcels` (Z-09 b), the young count and cost from the pending status read, left out when it failed
 * (owner Q534 a).
 */
function ParcelMaturity({
  farmId,
  season,
  rows,
  status,
  parcels,
  canManage,
}: {
  farmId: string;
  season: Season;
  rows: SeasonParcel[];
  status: SeasonStatusDetail | null;
  parcels: Parcel[];
  canManage: boolean;
}) {
  const { t } = useTranslation();
  const terms = termVars(useTerm(farmId));
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  const setYear = useSetBearingYearMutation(farmId);
  // The «Avtomatik» / «Bu sezondan məhsuldar» buttons: one write at a time (owner rule 2026-11-09).
  const inFlight = useInFlight();
  const [isOpen, setOpen] = useState(false);
  const seasonYear = Number(season.startOn.slice(0, 4));
  // A failed save puts the saved year back in the field (a 409 also reads the rows again).
  const save = (row: SeasonParcel, bearingYear: number | null, input?: HTMLInputElement) =>
    setYear.mutateAsync({ seasonId: season.id, row, bearingYear }).then(
      () => toast.success(t('plantings.season.parcels.saved')),
      (error: unknown) => {
        toast.error(t(errorMessageKey(error)));
        if (input) input.value = String(row.bearingYear ?? '');
      },
    );
  if (rows.length === 0) return null;
  const youngOf = (parcelId: string) => status?.parcels.find((item) => item.parcelId === parcelId);
  const hasYoungHarvest = rows.some(
    (row) => row.young && (youngOf(row.parcelId)?.youngHarvestGram ?? 0) > 0,
  );
  // Without the status read only «hamısı məhsuldar» can be said (no count, no cost).
  const youngText = status
    ? status.youngCount > 0
      ? t('plantings.season.parcels.young', {
          count: status.youngCount,
          cost: status.youngCostQepik === null ? '—' : formatManat(status.youngCostQepik),
        })
      : t('plantings.season.parcels.allMature')
    : rows.some((row) => row.young)
      ? ''
      : t('plantings.season.parcels.allMature');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex min-h-11 w-full items-center gap-2 border-t border-hairline bg-[#fcfcfd] px-3 text-start text-label font-semibold text-ink-3"
      >
        <span>
          ▸ {t('plantings.season.parcels.toggle', { count: rows.length, ...terms })}
          {youngText}
        </span>
        {hasYoungHarvest && (
          <span className="font-bold text-warning-strong">
            {t('plantings.season.parcels.harvestWarn', terms)}
          </span>
        )}
      </button>
      {isOpen && (
        <div className="flex flex-col gap-1.5 bg-[#fcfcfd] px-3 pt-1.5 pb-[10px]">
          {rows.map((row) => {
            const parcel = parcels.find((item) => item.id === row.parcelId);
            const isYoung = row.young;
            const youngCostQepik = isYoung ? (youngOf(row.parcelId)?.youngCostQepik ?? 0) : 0;
            const youngHarvestGram = isYoung ? (youngOf(row.parcelId)?.youngHarvestGram ?? 0) : 0;
            return (
              <div
                key={row.parcelId}
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-compact"
              >
                <span className="flex-[1_1_150px] font-semibold">
                  {parcel
                    ? t('plantings.season.parcels.name', {
                        product: productName(parcel.productId, parcel.productName),
                        label: parcelLabel(parcel),
                      })
                    : '—'}
                </span>
                <span className="text-badge text-muted">
                  {row.plantYear === null
                    ? t('plantings.season.parcels.noPlantYear')
                    : t('plantings.season.parcels.plantYear', { year: row.plantYear })}
                </span>
                <span
                  className={cn(
                    CHIP,
                    'border',
                    isYoung
                      ? 'border-forecast-border bg-export-soft text-export'
                      : 'border-brand-200 bg-brand-50 text-brand-700',
                  )}
                >
                  {t(
                    isYoung ? 'plantings.season.parcels.YOUNG' : 'plantings.season.parcels.MATURE',
                  )}
                </span>
                {youngCostQepik > 0 && (
                  <span className="text-badge font-bold text-export tnum">
                    {t('plantings.season.parcels.capital', {
                      amount: formatManat(youngCostQepik),
                    })}
                  </span>
                )}
                <label className="flex items-center gap-1.5 text-badge text-ink-3">
                  {t('plantings.season.parcels.matureYear')}
                  <input
                    // Re-mounts on a saved change so the field shows the backend's year.
                    key={`${row.parcelId}-${String(row.bearingYear)}-${String(row.ownerSet)}`}
                    type="number"
                    min={1990}
                    max={2100}
                    defaultValue={row.bearingYear ?? ''}
                    disabled={!canManage}
                    onBlur={(event) => {
                      // Like the prototype's change event (P:974): text left as it was is no change at all.
                      if (event.target.value === event.target.defaultValue) return;
                      // Prototype `_kvMatureSet` (P:7289-7290): a year 1901–2199 is kept; anything else (empty, 0,
                      // 1800) drops the override, so the parcel is automatic again.
                      // Like the prototype's parseInt: «2027.5» is 2027.
                      const year = Number.parseInt(event.target.value, 10);
                      const isYear = year > 1900 && year < 2200;
                      if (isYear) event.target.value = String(year);
                      // P:7290 returns early when neither the year nor the «əl ilə» flag changes: a manual year
                      // typed again saves nothing; a year typed on an automatic row makes it manual.
                      const isManual = row.ownerSet;
                      if (isYear && !(isManual && year === row.bearingYear))
                        void save(row, year, event.target);
                      else if (!isYear && isManual) void save(row, null, event.target);
                      else if (!isYear) event.target.value = String(row.bearingYear ?? '');
                    }}
                    className="min-h-10 w-[84px] rounded-[8px] border border-border bg-surface px-2 text-compact text-ink outline-none focus-visible:border-brand-400 disabled:text-ink"
                  />
                  <span className="text-subtle">
                    {t(
                      row.ownerSet
                        ? 'plantings.season.parcels.MANUAL'
                        : 'plantings.season.parcels.AUTO',
                    )}
                  </span>
                </label>
                {canManage && row.ownerSet && (
                  <button
                    type="button"
                    disabled={inFlight.pending}
                    aria-busy={inFlight.pending || undefined}
                    onClick={() => inFlight.run(() => save(row, null))}
                    className="relative min-h-10 rounded-[8px] border border-border bg-surface px-[10px] text-badge font-semibold text-ink-2 hover:brightness-[0.97] disabled:cursor-not-allowed"
                  >
                    <LoadingLabel loading={inFlight.pending}>
                      {t('plantings.season.parcels.reset')}
                    </LoadingLabel>
                  </button>
                )}
                {youngHarvestGram > 0 && (
                  <span className="flex flex-[1_1_100%] flex-wrap items-center gap-2 rounded-[8px] border border-warning-border bg-warning-tint px-[9px] py-1.5 text-badge text-warning-strong">
                    {t('plantings.season.parcels.harvestAsk', {
                      kg: formatWeight(youngHarvestGram),
                      ...terms,
                    })}
                    {canManage && (
                      <button
                        type="button"
                        disabled={inFlight.pending}
                        aria-busy={inFlight.pending || undefined}
                        onClick={() => inFlight.run(() => save(row, seasonYear))}
                        className="relative min-h-9 rounded-chip border border-warning-border bg-surface px-[10px] text-badge font-bold text-warning-strong hover:brightness-[0.97] disabled:cursor-not-allowed"
                      >
                        <LoadingLabel loading={inFlight.pending}>
                          {t('plantings.season.parcels.harvestAction')}
                        </LoadingLabel>
                      </button>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function SeasonBlock({
  farmId,
  label,
  product,
  season,
  closed,
  parcels,
  plantedIds,
  varietyName,
  canManage,
  onClose,
  onReopen,
}: {
  farmId: string;
  label: string;
  /** The product name, for the sort modal title «Alma · Fuji». */
  product: string;
  season: Season;
  /** Closed seasons of the same product, newest first. */
  closed: Season[];
  parcels: Parcel[];
  /** The varieties planted on the product's kvartals: the rows while the status read is missing. */
  plantedIds: string[];
  varietyName: (varietyId: string) => string;
  canManage: boolean;
  onClose: () => void;
  onReopen: (season: Season) => void;
}) {
  const { t } = useTranslation();
  const terms = termVars(useTerm(farmId));
  const maya = useSeasonMayaQuery(farmId, season.id);
  const status = useSeasonStatusQuery(farmId, season.id);
  const seasonParcels = useSeasonParcelsQuery(farmId, season.id);
  const [isOpen, setOpen] = useState(true);
  const [isArchiveOpen, setArchiveOpen] = useState(false);
  const [sortId, setSortId] = useState<string | null>(null);
  // The pending read (BR-39): its 404 leaves out the windows, the warnings and «hazır N / M» (owner Q534 a).
  const statusGone = status.isError && isNoRoute(status.error);
  const windows = status.data?.varieties;
  // Planted varieties, plus any variety the backend reports figures for (harvested, then removed), so the rows add up
  // to the header totals; without the status read, the planted ones and the marked ones, by name.
  const ids = windows
    ? [
        ...new Set([
          ...windows.map((row) => row.varietyId),
          ...(maya.data?.varieties ?? []).map((row) => row.varietyId),
        ]),
      ]
    : [
        ...new Set([
          ...plantedIds,
          ...(maya.data?.varieties ?? []).map((row) => row.varietyId),
          ...season.harvestDone.map((mark) => mark.varietyId),
        ]),
      ].toSorted((a, b) => varietyName(a).localeCompare(varietyName(b), 'az'));
  // The mark from the season row, the window from the status read; a sort with figures but no planting has no window
  // (P:14423, P:14445).
  const markOf = (varietyId: string): SortMark => {
    const window = windows?.find((item) => item.varietyId === varietyId);
    return {
      varietyId,
      doneOn: season.harvestDone.find((mark) => mark.varietyId === varietyId)?.doneOn ?? null,
      windowFrom: window?.windowFrom ?? null,
      windowTo: window?.windowTo ?? null,
      windowEnded: window?.windowEnded ?? false,
      outOfWindowCount: window?.outOfWindowCount ?? 0,
    };
  };
  // Shown while its row exists (P:14484): a closed season or a removed variety closes it.
  const sortMark = sortId && ids.includes(sortId) ? markOf(sortId) : undefined;
  const totals = maya.data?.fruit;
  // Only a closed season of this block is an archive view (`szViewId`, P:7277-7278): a view reopened meanwhile is not.
  const viewedId = useMayaSeasonViewStore(
    (state) => state.views[`${season.farmId}|${season.productId}`],
  );
  const isArchiveViewed = closed.some((item) => item.id === viewedId);
  const isReady = status.data?.readyToClose ?? false;
  const failed = maya.isError
    ? maya
    : status.isError && !statusGone
      ? status
      : seasonParcels.isError
        ? seasonParcels
        : null;
  const isStatusSettled = status.isSuccess || statusGone;

  return (
    <div className="overflow-hidden rounded-[11px] border border-border">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-canvas px-3 py-[10px]">
        <button
          type="button"
          onClick={() => setOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex min-h-10 flex-[1_1_180px] items-center gap-[7px] text-start text-control font-bold text-ink"
        >
          <span aria-hidden className="w-[14px] text-muted">
            {isOpen ? '▾' : '▸'}
          </span>
          {label}
        </button>
        <span className="text-compact text-ink-3 tnum">{rangeOf(season, t)}</span>
        {status.data && (
          <span
            className={cn(
              'rounded-md border px-2 py-0.5 text-[11px] font-bold',
              isReady
                ? 'border-view-border bg-selected text-progress'
                : 'border-brand-200 bg-brand-50 text-brand-700',
            )}
          >
            {seasonStatusText(status.data, t)}
          </span>
        )}
        {isArchiveViewed ? (
          <span className="text-compact font-semibold text-ink">
            {t('plantings.season.archiveViewed')}
          </span>
        ) : (
          totals && (
            <span className="text-compact font-semibold text-ink tnum">
              {t('plantings.season.totals', {
                kg: formatWeight(totals.harvestGram),
                cost: formatManat(totals.totalAmount),
              })}
              {(totals.youngHarvestGram ?? 0) > 0 &&
                t('plantings.season.totalsYoung', {
                  kg: formatWeight(totals.youngHarvestGram ?? 0),
                  ...terms,
                })}
            </span>
          )
        )}
        {canManage && (
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'inline-flex min-h-10 items-center justify-center rounded-control px-[14px] text-compact font-bold',
              isReady
                ? 'bg-brand-600 text-white hover:bg-brand-700'
                : 'border border-disabled bg-surface text-ink hover:brightness-[0.955]',
            )}
          >
            {t('plantings.season.close')}
          </button>
        )}
      </div>

      {isOpen && (
        <>
          <div
            className={cn(
              GRID,
              'border-t border-hairline py-[7px] text-caption font-bold tracking-[0.03em] text-muted',
            )}
          >
            <span>{t('plantings.season.columns.variety')}</span>
            <span>{t('plantings.season.columns.window')}</span>
            <span>{t('plantings.season.columns.status')}</span>
            <span>{t('plantings.season.columns.harvest')}</span>
            <span>{t('plantings.season.columns.cost')}</span>
            <span>{t('plantings.season.columns.maya')}</span>
          </div>
          {(maya.isPending || status.isPending || seasonParcels.isPending) && (
            <Skeleton className="mx-3 my-2 h-8" />
          )}
          {failed && (
            <div className="border-t border-hairline p-3">
              <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
            </div>
          )}
          {maya.isSuccess && isStatusSettled && (
            <>
              <VarietyRows
                ids={ids}
                maya={maya.data}
                markOf={markOf}
                varietyName={varietyName}
                onOpen={setSortId}
                isArchiveViewed={isArchiveViewed}
              />
              {sortMark && (
                <SeasonSortDialog
                  farmId={farmId}
                  season={season}
                  title={t('plantings.sortDialog.title', {
                    product,
                    variety: varietyName(sortMark.varietyId),
                  })}
                  // The row's own strings: «—» while the Maya shows an archive (P:14445, P:14482).
                  figures={
                    isArchiveViewed
                      ? ARCHIVE_FIGURES
                      : figuresOf(
                          maya.data.varieties.find((item) => item.varietyId === sortMark.varietyId),
                          t,
                        )
                  }
                  mark={sortMark}
                  canManage={canManage}
                  onClose={() => setSortId(null)}
                />
              )}
              {seasonParcels.isSuccess && (
                <ParcelMaturity
                  farmId={farmId}
                  season={season}
                  rows={seasonParcels.data.toSorted((a, b) => a.position - b.position)}
                  status={status.data ?? null}
                  parcels={parcels}
                  canManage={canManage}
                />
              )}
            </>
          )}
          {closed.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-hairline bg-[#fcfcfd] px-3 py-[10px]">
              <button
                type="button"
                onClick={() => setArchiveOpen(!isArchiveOpen)}
                aria-expanded={isArchiveOpen}
                className="min-h-9 text-start text-badge font-bold text-muted"
              >
                ▸ {t('plantings.season.archive', { count: closed.length })}
              </button>
              {isArchiveOpen &&
                closed.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-compact"
                  >
                    <span className="font-semibold tnum">{rangeOf(item, t)}</span>
                    <span className={cn(CHIP, 'bg-divider text-ink-3')}>
                      {t('plantings.season.statusClosed')}
                    </span>
                    {item.denominatorSuspect && (
                      <span className={cn(CHIP, 'bg-warning-soft text-warning-strong')}>
                        {t('plantings.season.suspect')}
                      </span>
                    )}
                    <span className="flex-[1_1_200px] text-badge text-muted tnum">
                      {t('plantings.season.closedBy', {
                        who: item.closedBy ?? '—',
                        // The backend has no who / when yet (AN-42, BR-39): «—».
                        when: item.closedAt ? formatDateTime(item.closedAt) : '—',
                      })}
                    </span>
                    {/* The Maya tab then shows this orchard · product on its closed season (P:14455, AN-173). */}
                    <Link
                      to={`${MODULE_PATHS.finance}?tab=cost-price`}
                      onClick={() =>
                        useMayaSeasonViewStore
                          .getState()
                          .view(`${item.farmId}|${item.productId}`, item.id)
                      }
                      className={cn(
                        SMALL_BUTTON,
                        'inline-flex items-center border-border font-semibold text-ink-2 hover:bg-canvas',
                      )}
                    >
                      {t('plantings.season.viewMaya')}
                    </Link>
                    {/* Only the last closed season can be reopened (PM:241). */}
                    {canManage && index === 0 && (
                      <button
                        type="button"
                        onClick={() => onReopen(item)}
                        className={cn(
                          SMALL_BUTTON,
                          'border-warning-border bg-warning-tint font-bold text-warning-strong hover:brightness-[0.97]',
                        )}
                      >
                        {t('plantings.season.reopen')}
                      </button>
                    )}
                    {item.closeReason && (
                      <span className="flex-[1_1_100%] text-badge text-warning-strong">
                        {t('plantings.season.closeReason', { reason: item.closeReason })}
                      </span>
                    )}
                  </div>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** One orchard's blocks inside the panel, with its own season read and its close / reopen dialogs. */
function FarmSeasonBlocks({ farmId, farmName, canManage }: SeasonFarm & { canManage: boolean }) {
  const { t } = useTranslation();
  const productName = useProductName(farmId);
  const seasons = useSeasonsQuery(farmId);
  const { parcels } = useActiveParcels(farmId);
  const { varietyName, plantingsOf } = usePlantingsByParcel(farmId);
  const [closing, setClosing] = useState<Season | null>(null);
  const [reopening, setReopening] = useState<Season | null>(null);
  if (seasons.isPending) return <Skeleton className="h-12" />;
  if (seasons.isError) {
    return <ErrorState error={seasons.error} onRetry={() => void seasons.refetch()} />;
  }
  const open = seasons.data.filter((season) => season.status === 'OPEN');
  const labelOf = (season: Season) =>
    t('plantings.season.label', {
      farm: farmName,
      product: productName(season.productId, season.productName),
    });
  const reopenNext = reopening && open.find((item) => item.productId === reopening.productId);

  return (
    <>
      {open.map((season) => (
        <SeasonBlock
          key={season.id}
          farmId={farmId}
          label={labelOf(season)}
          product={productName(season.productId, season.productName)}
          season={season}
          closed={seasons.data
            .filter((item) => item.status === 'CLOSED' && item.productId === season.productId)
            .sort((a, b) => b.startOn.localeCompare(a.startOn))}
          parcels={parcels}
          plantedIds={distinctVarietyIds(
            parcels
              .filter((parcel) => parcel.productId === season.productId)
              .flatMap((parcel) => plantingsOf(parcel.id)),
          )}
          varietyName={varietyName}
          canManage={canManage}
          onClose={() => setClosing(season)}
          onReopen={setReopening}
        />
      ))}
      {closing && (
        <CloseSeasonDialog
          farmId={farmId}
          season={closing}
          name={labelOf(closing)}
          onClose={() => setClosing(null)}
        />
      )}
      {reopening && reopenNext && (
        <ReopenSeasonDialog
          farmId={farmId}
          season={reopening}
          next={reopenNext}
          name={labelOf(reopening)}
          onClose={() => setReopening(null)}
        />
      )}
    </>
  );
}

/**
 * «Sezonlar» panel V3 (P:935-1005, P:14416-14486): one block per (orchard, product) with the variety marks and
 * windows (AN-43), the orchard × variety maya, the parcels' maturity (AN-44) and the closed-season archive (AN-42);
 * close / reopen and the maturity year for the Sahib. «Bütün bağlar» lists every orchard's blocks (P:14420).
 */
export function SeasonsPanel({ farms, canManage }: { farms: SeasonFarm[]; canManage: boolean }) {
  const { t } = useTranslation();
  return (
    <section
      aria-label={t('plantings.season.panelTitle')}
      className="mb-4 flex flex-col gap-3 rounded-card border border-border bg-surface px-4 py-[14px]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <CalendarRange aria-hidden className="size-[17px] flex-none text-brand-600" />
        <h2 className="text-card-title font-semibold">{t('plantings.season.panelTitle')}</h2>
        <p className="flex-[1_1_240px] text-badge leading-normal text-muted">
          {t('plantings.season.panelNote')}
        </p>
      </div>
      {farms.map((farm) => (
        <FarmSeasonBlocks key={farm.farmId} {...farm} canManage={canManage} />
      ))}
    </section>
  );
}
