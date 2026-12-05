import type { TFunction } from 'i18next';
import { CalendarRange, Calculator, ChevronRight, TrendingUp } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueries } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { canSee, useCurrentUser } from '@/features/auth';
import { termVars, type TermVars, useAccess, useTerm } from '@/features/farm-scope';
import { allParcelsQueryOptions, parcelLabelOf } from '@/features/land';
import { useVarietyNames } from '@/features/plantings';
import { MODULE_PATHS } from '@/shared/config/routes';
import { useToggleSet } from '@/shared/hooks/useToggleSet';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKg, formatManat, formatMoney, formatPerKg } from '@/shared/lib/format';
import { Callout, ErrorState, ListSkeleton, Select } from '@/shared/ui';
import {
  useMayaForecastQueries,
  useMayaOverviewQuery,
  useMayaScope,
  useSeasonMayaQueries,
} from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { EMPTY_MAYA_FILTERS } from '../records';
import { useMayaSeasonViewStore } from '../store/useMayaSeasonViewStore';
import type { MayaFilters, MayaFruit, MayaParcel, MayaScopeSeason, SeasonMaya } from '../types';
import { MayaAttention } from './MayaAttention';
import { MayaExplain, type MayaFigure } from './MayaExplain';
import { ForecastCells, type ForecastDraft } from './MayaForecast';

const FORECAST_GRID =
  'grid grid-cols-[minmax(170px,1.4fr)_minmax(110px,1fr)_90px_110px_165px_250px_130px_150px_110px] items-center';
const FRUIT_GRID =
  'grid grid-cols-[minmax(0,1.7fr)_repeat(5,minmax(0,1fr))] items-center gap-[10px]';
const PARCEL_GRID =
  'grid grid-cols-[minmax(185px,1.5fr)_minmax(130px,1fr)_100px_120px_175px_130px] items-center';
const FORECAST_HEAD = 'px-[10px] py-2 text-badge font-bold text-export uppercase';
const NOTE =
  'mt-[9px] rounded-control border border-warning-border bg-warning-tint px-3 py-[9px] text-badge text-warning-strong';
const PAGE = 20;

type SortKey = 'parcel' | 'harvest' | 'cost' | 'maya';
const HEADS = [
  { key: 'parcel', label: 'finance.maya.colParcel', className: 'ps-[15px]' },
  { key: 'harvest', label: 'finance.maya.colHarvest', className: 'justify-end' },
  { key: 'cost', label: 'finance.maya.colCost', className: 'justify-end' },
  { key: 'maya', label: 'finance.maya.colMaya', className: 'justify-end' },
] as const satisfies { key: SortKey; label: string; className: string }[];
/** Sort orders of the returned rows (P:12033): Kvartal ascending, the figures largest first; «—» last. */
const COMPARE: Record<SortKey, (a: MayaParcel, b: MayaParcel) => number> = {
  parcel: (a, b) => a.name.localeCompare(b.name, 'az', { numeric: true }),
  harvest: (a, b) => (b.harvestGram ?? -1) - (a.harvestGram ?? -1),
  cost: (a, b) => (b.cost ?? -1) - (a.cost ?? -1),
  maya: (a, b) => (b.costMaxE4 ?? -1) - (a.costMaxE4 ?? -1),
};

const perKg = (value: number | null) => (value === null ? '—' : formatPerKg(value));
const manat = (value: number | null) => (value === null ? '—' : formatManat(value));
const kg = (value: number | null) => (value === null ? '—' : formatKg(value));
/** Sale prices keep two decimals (P:12095), cost and margin four. */
const salePrice = (qepik: number | null, t: TFunction) =>
  qepik === null ? null : t('finance.income.perKg', { price: formatMoney(qepik) });
/** Signed ₼/kq margin (P:12104); the sign is the backend's figure, the frontend only formats it. */
const signedPerKg = (value: number) => `${value >= 0 ? '+' : '−'}${formatPerKg(Math.abs(value))}`;

/** A season block's name: the fruit, with its orchard under «Bütün bağlar». */
const seasonName = (season: MayaScopeSeason, farmName: string, isAllFarms: boolean) =>
  isAllFarms ? `${farmName} · ${season.productName}` : season.productName;

/**
 * «Maya» (FINANCE_SPEC 2.4, P:1521-1704): the season line, the farm × fruit maya with its varieties (owner 2026-10-19,
 * product `Decisions.md:26`: the fruit average is the main figure, a variety ±20% off is amber) and the kvartal table.
 * One `GET /v1/finance/maya` per season shown (owner Q565 re-decided a): the fruit, its varieties and the kvartal cells;
 * the forecast `GET /v1/finance/maya/forecast` per season. The sale price and margin, the kvartal totals, the attention
 * block and the farm notes are the pending overview's (BR-64): «—» or left out while it does not answer. A variety row
 * opens Xərc-izahat on that variety, as in the prototype without scrolling to it (P:12178, P:12264).
 */
export function CostPriceView({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const access = useAccess();
  const user = useCurrentUser();
  // Screen texts: the selected orchard's term, the base term under «Bütün bağlar» (owner Q137 a).
  const terms = termVars(useTerm());
  const level2 = useTerm().level2;
  const isAllFarms = farmId === null;
  const farmIds = farmId ? [farmId] : user.farms.map((farm) => farm.id);
  const farmName = (id: string) => user.farms.find((farm) => farm.id === id)?.name ?? '';
  const scope = useMayaScope(farmId, true);
  const reads = useSeasonMayaQueries(scope.seasons);
  const forecasts = useMayaForecastQueries(scope.seasons);
  const overview = useMayaOverviewQuery(farmId);
  const varietyName = useVarietyNames(farmIds);
  const parcelLists = useQueries({
    queries: farmIds.flatMap((id) => [
      allParcelsQueryOptions(id, 'ACTIVE'),
      allParcelsQueryOptions(id, 'ARCHIVED'),
    ]),
  });
  const labelOf = parcelLabelOf(t, level2);
  const parcelName = (parcelId: string) => {
    const parcel = parcelLists
      .flatMap((list) => list.data ?? [])
      .find((item) => item.id === parcelId);
    return parcel ? labelOf(parcel) : '—';
  };
  const clearSeason = useMayaSeasonViewStore((state) => state.clearSeason);
  // «Maya izahatına bax ›» of the Əkmələr sort modal opens Xərc-izahat on that sort (P:14486 `mySort`).
  const [params] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...EMPTY_MAYA_FILTERS,
    varietyId: params.get('variety') ?? '',
  }));
  const [explainSeason, setExplainSeason] = useState<string | null>(null);
  const [pages, setPages] = useState(1);
  const changeFilters = (next: MayaFilters) => {
    setFilters(next);
    setPages(1);
  };
  // The category stays, as in the prototype (P:12178, P:12264): only kvartal, variety, type and search are set. The card is then
  // brought into view, which the prototype does not do (owner Q55 b, 2026-11-08).
  const explainId = useId();
  const explain = (seasonId: string, parcelId: string, varietyId: string) => {
    setExplainSeason(seasonId);
    changeFilters({ ...filters, parcelId, varietyId, type: '', q: '' });
    requestAnimationFrame(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document
        .getElementById(explainId)
        ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  };

  const failed = scope.error ? scope : reads.find((read) => read.isError);
  if (failed) {
    return (
      <ErrorState
        error={'error' in failed ? failed.error : null}
        onRetry={() => {
          scope.refetch();
          for (const read of reads) if (read.isError) void read.refetch();
        }}
      />
    );
  }
  if (scope.isPending || reads.some((read) => read.isPending)) return <ListSkeleton rows={6} />;

  // The pending overview (BR-64): its parts show while it answers; a 404 / 422 leaves them «—» or out.
  const extra = overview.data;
  const blocks = scope.seasons.flatMap((season, index) => {
    const data = reads[index]?.data;
    return data ? [{ season, data, forecast: forecasts[index]?.data }] : [];
  });
  const fruits: MayaFruit[] = blocks.flatMap(({ season, data }) => {
    if (data.varieties.length === 0) return [];
    const sale = extra?.fruits.find((item) => item.key === `${season.farmId}|${season.productId}`);
    return [
      {
        key: season.seasonId,
        seasonId: season.seasonId,
        farmId: season.farmId,
        farmName: farmName(season.farmId),
        productName: season.productName,
        harvestGram: data.fruit.harvestGram,
        cost: data.fruit.totalAmount,
        costPerKgE4: data.fruit.costPerKgE4,
        salePrice: sale?.salePrice ?? null,
        marginE4: sale?.marginE4 ?? null,
        saleKnown: sale !== undefined,
        varieties: data.varieties.map((row) => {
          const sold = sale?.varieties.find((item) => item.id === row.varietyId);
          return {
            id: row.varietyId,
            name: varietyName(row.varietyId),
            harvestGram: row.harvestGram,
            cost: row.totalAmount,
            costPerKgE4: row.costPerKgE4,
            salePrice: sold?.salePrice ?? null,
            marginE4: sold?.marginE4 ?? null,
            // basis points → a whole percent, formatting only (DD:32 amber past 20 %).
            deviationPercent:
              row.deviates && row.deviationBp !== null ? Math.round(row.deviationBp / 100) : null,
          };
        }),
      },
    ];
  });
  const parcels: MayaParcel[] = blocks.flatMap(({ season, data, forecast }) =>
    [...new Set(data.lines.map((line) => line.parcelId))].map((parcelId) => {
      const cells = data.lines.filter((line) => line.parcelId === parcelId);
      const varieties = cells.flatMap((cell) =>
        cell.varietyId
          ? [
              {
                id: cell.varietyId,
                name: varietyName(cell.varietyId),
                harvestGram: cell.harvestGram,
                direct: cell.directAmount,
                share: cell.sharedAmount,
                total: cell.totalAmount,
                deferred: cell.carriedAmount,
                costPerKgE4: cell.costPerKgE4,
              },
            ]
          : [],
      );
      const row = extra?.parcels.find((item) => item.parcelId === parcelId);
      const saved = forecast?.parcels.find((item) => item.parcelId === parcelId);
      return {
        parcelId,
        farmId: season.farmId,
        seasonId: season.seasonId,
        name: row?.name ?? parcelName(parcelId),
        productName: season.productName,
        varietiesText: varieties.map((item) => item.name).join(', '),
        harvestGram: row?.harvestGram ?? null,
        cost: row?.cost ?? null,
        costMinE4: row?.costMinE4 ?? null,
        costMaxE4: row?.costMaxE4 ?? null,
        unassignedHarvestGram: row?.unassignedHarvestGram ?? 0,
        isPoolOnly: varieties.length === 0 && cells.some((cell) => cell.totalAmount > 0),
        forecast: saved
          ? {
              expectedGram: saved.expectedGram,
              price: saved.expectedPrice,
              costPerKgE4: saved.forecastCostPerKgE4,
              revenue: saved.expectedRevenue,
              margin: saved.margin,
              // basis points → a whole percent, formatting only.
              harvestPercent: Math.round(saved.harvestedBp / 100),
            }
          : null,
        varieties,
      };
    }),
  );
  const sales = blocks.flatMap(({ season, forecast }) =>
    forecast && forecast.expectedRevenue > 0
      ? [
          {
            name: seasonName(season, farmName(season.farmId), isAllFarms),
            expected: forecast.expectedRevenue,
            actual: forecast.actualRevenue,
            percent: forecast.actualBp === null ? null : Math.round(forecast.actualBp / 100),
          },
        ]
      : [],
  );
  const isEmpty = fruits.length === 0 && parcels.length === 0;
  const shown =
    scope.seasons.find((season) => season.seasonId === explainSeason) ?? scope.seasons[0];
  const shownData = blocks.find((block) => block.season.seasonId === shown?.seasonId)?.data;
  const openCount = scope.seasons.filter((season) => season.status === 'OPEN').length;
  const archive = scope.seasons.filter((season) => season.status === 'CLOSED');

  return (
    <div className="flex flex-col gap-[14px]">
      <section className="rounded-card border border-border bg-surface p-[18px]">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-[10px]">
          <h2 className="flex items-center gap-2 text-input font-semibold text-ink">
            <Calculator aria-hidden className="size-4 text-brand-600" />
            {t('finance.maya.title')}
          </h2>
          <div className="flex flex-wrap items-center gap-[10px]">
            {/* No view: every row current; some rows on a closed season: «qalan n»; every row viewed: none (P:12092). */}
            {(archive.length === 0 || openCount > 0) && (
              <span className="rounded-control border border-hairline bg-canvas px-[10px] py-[7px] text-badge font-semibold text-muted">
                {archive.length === 0
                  ? t('finance.maya.seasonsCurrent', { count: openCount })
                  : t('finance.maya.seasonsLeft', { count: openCount })}
              </span>
            )}
            {archive.map((item) => {
              const name = `${farmName(item.farmId)} · ${item.productName}`;
              return (
                <div
                  key={item.seasonId}
                  role="group"
                  aria-label={name}
                  className="flex flex-wrap items-center gap-[7px] rounded-control border border-warning-border bg-warning-tint px-[9px] py-1.5 text-badge font-semibold text-warning-strong"
                >
                  <span className="text-ink">{name}</span>
                  <span className="tnum">
                    {formatDate(item.startOn)} → {item.endOn ? formatDate(item.endOn) : '…'}
                  </span>
                  <span className="rounded-[5px] bg-warning-soft px-1.5 py-px text-[10px] font-bold">
                    {t('finance.maya.archiveBadge')}
                  </span>
                  <button
                    type="button"
                    onClick={() => clearSeason(item.seasonId)}
                    className="rounded-chip border border-warning-border bg-surface px-[9px] py-1 text-[11px] font-bold text-warning-strong hover:bg-warning-tint"
                  >
                    {t('finance.maya.backToCurrent')}
                  </button>
                </div>
              );
            })}
            {/* Mühasib has no Əkmələr module: the link would end on a blocked page. */}
            {canSee(access, 'plantings') && (
              <Link
                to={MODULE_PATHS.plantings}
                // P:1577: 11.5px / 700, padding 7px 11px (audit Y-11).
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-[11px] py-[7px] text-[11.5px] font-bold text-ink-2 hover:bg-canvas"
              >
                <CalendarRange aria-hidden className="size-3.5 text-brand-600" />
                {t('finance.maya.manageSeasons')}
              </Link>
            )}
          </div>
        </div>

        {extra && <MayaAttention attention={extra.attention} />}
        {isEmpty && (
          <div className="mt-3">
            <Callout tone="info">{t('finance.maya.empty', terms)}</Callout>
          </div>
        )}
        {fruits.length > 0 && (
          <FruitTable
            fruits={fruits}
            isAllFarms={isAllFarms}
            onExplain={(seasonId, varietyId) => explain(seasonId, '', varietyId)}
          />
        )}
        {parcels.length > 0 && (
          <ParcelTable parcels={parcels} sales={sales} terms={terms} onExplain={explain} />
        )}
        {/* The season's own notes while the overview, which words them per kvartal, does not answer (BR-64). */}
        {!extra &&
          blocks.map(({ season, data }) => (
            <SeasonNotes
              key={season.seasonId}
              name={seasonName(season, farmName(season.farmId), isAllFarms)}
              data={data}
            />
          ))}
        {extra?.unallocated.map((row) => (
          <p key={row.farmName} className={NOTE}>
            {t('finance.maya.unallocated', { farm: row.farmName, amount: formatMoney(row.amount) })}
          </p>
        ))}
        {extra?.unpriced && (
          <p className={NOTE}>
            {t('finance.maya.unpriced', {
              count: extra.unpriced.count,
              list:
                extra.unpriced.samples.join(' · ') +
                (extra.unpriced.count > extra.unpriced.samples.length ? ' …' : ''),
            })}
          </p>
        )}
      </section>
      <MayaExplain
        id={explainId}
        seasons={scope.seasons.map((season) => ({
          ...season,
          name: seasonName(season, farmName(season.farmId), isAllFarms),
        }))}
        season={shown ?? null}
        onSeason={(seasonId) => {
          setExplainSeason(seasonId);
          changeFilters({ ...filters, parcelId: '', varietyId: '' });
        }}
        figure={figureOf(shownData, parcels, filters)}
        parcels={parcels}
        filters={filters}
        pages={pages}
        onFilters={changeFilters}
        onMore={() => setPages((current) => current + 1)}
      />
    </div>
  );
}

/**
 * The figure Xərc-izahat explains (J5-8): a cell, a variety's farm total or the fruit from the season read; a kvartal
 * total is the pending overview's (BR-64). The ₼/kq only with a variety, as the prototype (P:12512).
 */
function figureOf(
  data: SeasonMaya | undefined,
  parcels: MayaParcel[],
  filters: MayaFilters,
): MayaFigure {
  if (!data) return { amount: null, harvestGram: null, costPerKgE4: null };
  const { parcelId, varietyId } = filters;
  if (varietyId) {
    const row = parcelId
      ? data.lines.find((line) => line.parcelId === parcelId && line.varietyId === varietyId)
      : data.varieties.find((item) => item.varietyId === varietyId);
    return row
      ? { amount: row.totalAmount, harvestGram: row.harvestGram, costPerKgE4: row.costPerKgE4 }
      : { amount: null, harvestGram: null, costPerKgE4: null };
  }
  if (parcelId) {
    const parcel = parcels.find((item) => item.parcelId === parcelId);
    return {
      amount: parcel?.cost ?? null,
      harvestGram: parcel?.harvestGram ?? null,
      costPerKgE4: null,
    };
  }
  return { amount: data.fruit.totalAmount, harvestGram: data.fruit.harvestGram, costPerKgE4: null };
}

/** A season's own amber notes (J5-4): an unpriced batch, cost with no harvest, young capital. */
function SeasonNotes({ name, data }: { name: string; data: SeasonMaya }) {
  const { t } = useTranslation();
  return (
    <>
      {data.incomplete && (
        <p className={NOTE}>{t('finance.maya.seasonIncomplete', { season: name })}</p>
      )}
      {data.unassignedAmount > 0 && (
        <p className={NOTE}>
          {t('finance.maya.seasonUnassigned', {
            season: name,
            amount: formatMoney(data.unassignedAmount),
          })}
        </p>
      )}
      {data.youngCapitalAmount > 0 && (
        <p className={NOTE}>
          {t('finance.maya.seasonYoung', {
            season: name,
            amount: formatMoney(data.youngCapitalAmount),
          })}
        </p>
      )}
    </>
  );
}

function FruitTable({
  fruits,
  isAllFarms,
  onExplain,
}: {
  fruits: MayaFruit[];
  isAllFarms: boolean;
  onExplain: (seasonId: string, varietyId: string) => void;
}) {
  const { t } = useTranslation();
  const [open, toggle] = useToggleSet();
  return (
    <div className="mt-3 mb-3 overflow-hidden rounded-[11px] border border-brand-100">
      <div className="bg-brand-50 px-[15px] py-3 text-compact font-bold text-brand-800">
        {t('finance.maya.fruitTitle')}
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div
            className={cn(
              FRUIT_GRID,
              'border-b border-brand-100 px-[15px] py-[9px] text-[11px] font-bold tracking-[.03em] text-brand-800 uppercase',
            )}
          >
            <span>{t('finance.maya.colFruit')}</span>
            <span className="text-end">{t('finance.maya.colHarvest')}</span>
            <span className="text-end">{t('finance.maya.colCost')}</span>
            <span className="text-end">{t('finance.maya.colMaya')}</span>
            <span className="text-end">{t('finance.maya.colSale')}</span>
            <span className="text-end">{t('finance.maya.colMargin')}</span>
          </div>
          {fruits.map((fruit) => {
            const isOpen = open.has(fruit.key);
            const off = fruit.varieties.filter((item) => item.deviationPercent !== null).length;
            return (
              <div key={fruit.key} className="border-t border-divider">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(fruit.key)}
                  className={cn(
                    FRUIT_GRID,
                    'min-h-11 w-full px-[15px] py-3 text-start hover:bg-canvas',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <ChevronRight
                      aria-hidden
                      className={cn(
                        'size-4 flex-none text-muted transition-transform',
                        isOpen && 'rotate-90 rtl:-rotate-90',
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold text-ink">
                        {fruit.productName}
                      </span>
                      <span
                        className={cn(
                          'mt-px block text-badge',
                          off > 0 ? 'font-semibold text-warning' : 'text-muted',
                        )}
                      >
                        {[
                          isAllFarms ? fruit.farmName : null,
                          t('finance.maya.varietyCount', { count: fruit.varieties.length }),
                          off > 0 ? t('finance.maya.varietiesOff', { count: off }) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </span>
                  <span className="text-end text-body text-ink-2 tnum">
                    {formatKg(fruit.harvestGram)}
                  </span>
                  <span className="text-end text-body text-ink-2 tnum">
                    {formatManat(fruit.cost)}
                  </span>
                  <span className="text-end text-base font-bold text-brand-700 tnum">
                    {perKg(fruit.costPerKgE4)}
                  </span>
                  <span className="text-end text-body text-ink-2 tnum">
                    {salePrice(fruit.salePrice, t) ?? '—'}
                  </span>
                  <Margin value={fruit.marginE4} className="text-body" />
                </button>
                {isOpen && (
                  <div className="border-t border-divider bg-canvas">
                    {fruit.varieties.map((variety) => (
                      <button
                        key={variety.name}
                        type="button"
                        title={t('finance.maya.explainVariety')}
                        onClick={() => onExplain(fruit.seasonId, variety.id)}
                        className={cn(
                          FRUIT_GRID,
                          'min-h-11 w-full border-t border-divider py-[9px] pe-[15px] ps-[39px] text-start hover:bg-surface',
                        )}
                      >
                        <span className="flex min-w-0 flex-wrap items-center gap-[7px]">
                          <span className="text-body font-semibold text-ink">{variety.name}</span>
                          {variety.deviationPercent !== null && (
                            <span className="rounded-md border border-warning-border bg-warning-tint px-[7px] py-px text-caption font-bold text-warning-strong tnum">
                              {t('finance.maya.deviation', {
                                sign: variety.deviationPercent > 0 ? '+' : '−',
                                percent: Math.abs(variety.deviationPercent),
                              })}
                            </span>
                          )}
                        </span>
                        <span className="text-end text-compact text-ink-3 tnum">
                          {formatKg(variety.harvestGram)}
                        </span>
                        <span className="text-end text-compact text-ink-3 tnum">
                          {formatManat(variety.cost)}
                        </span>
                        <span className="text-end text-body font-bold text-brand-700 tnum">
                          {perKg(variety.costPerKgE4)}
                        </span>
                        <span className="text-end text-label text-ink-3 tnum">
                          {/* «satış yoxdur» only from the overview's answer; without it «—» (BR-64). */}
                          {variety.salePrice === null
                            ? fruit.saleKnown
                              ? t('finance.maya.noSale')
                              : '—'
                            : t('finance.maya.salePrice', {
                                price: salePrice(variety.salePrice, t),
                              })}
                        </span>
                        <Margin value={variety.marginE4} className="text-label" unit />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Margin({
  value,
  className,
  unit = false,
}: {
  value: number | null;
  className: string;
  unit?: boolean;
}) {
  const { t } = useTranslation();
  if (value === null) return <span />;
  const text = signedPerKg(value);
  return (
    <span
      className={cn(
        'text-end font-bold tnum',
        value >= 0 ? 'text-brand-700' : 'text-danger',
        className,
      )}
    >
      {unit ? t('finance.maya.marginOf', { value: text }) : text}
    </span>
  );
}

function ParcelTable({
  parcels,
  sales,
  terms,
  onExplain,
}: {
  parcels: MayaParcel[];
  /** Expected against real sales per season (`GET /v1/finance/maya/forecast`, P:12081). */
  sales: { name: string; expected: number; actual: number; percent: number | null }[];
  terms: TermVars;
  onExplain: (seasonId: string, parcelId: string, varietyId: string) => void;
}) {
  const { t } = useTranslation();
  const { canWrite } = useFinancePermissions();
  const [isForecast, setIsForecast] = useState(false);
  // Here and not in the row: unsaved figures outlive a filter, a sort and the toggle (P:12046).
  const [drafts, setDrafts] = useState<Record<string, ForecastDraft>>({});
  const savedCount = parcels.filter((parcel) => parcel.forecast).length;
  const grid = isForecast ? FORECAST_GRID : PARCEL_GRID;
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'parcel', dir: 1 });
  const [product, setProduct] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const products = [...new Set(parcels.map((parcel) => parcel.productName))].toSorted((a, b) =>
    a.localeCompare(b, 'az'),
  );
  const rows = parcels
    .filter((parcel) => !product || parcel.productName === product)
    .toSorted((a, b) => COMPARE[sort.key](a, b) * sort.dir);
  const left = rows.length - limit;
  const changeSort = (next: typeof sort) => {
    setSort(next);
    setLimit(PAGE);
  };

  return (
    <div className="overflow-hidden rounded-[11px] border border-divider">
      <div className="flex flex-wrap items-center justify-between gap-[10px] bg-canvas px-[15px] py-[11px]">
        <span className="text-compact font-bold text-ink">
          {t('finance.maya.parcelsTitle', terms)}{' '}
          <span className="text-[11px] font-semibold text-subtle tnum">
            {t('finance.maya.parcelsHint', { ...terms, count: rows.length })}
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-[7px]">
          {products.length > 1 && (
            <Select
              value={product}
              onChange={(event) => {
                setProduct(event.target.value);
                setLimit(PAGE);
              }}
              title={t('finance.maya.productFilter')}
              aria-label={t('finance.maya.productFilter')}
              className="min-h-9 w-auto max-w-[220px] rounded-control px-[10px] py-[7px] text-label font-semibold text-ink-2"
            >
              <option value="">{t('finance.maya.allProducts')}</option>
              {products.map((name) => (
                <option key={name} value={name}>
                  {t('finance.maya.productOrchard', { product: name })}
                </option>
              ))}
            </Select>
          )}
          <button
            type="button"
            aria-pressed={isForecast}
            title={t('finance.maya.fc.toggleHint')}
            onClick={() => setIsForecast((current) => !current)}
            className={cn(
              'inline-flex min-h-9 items-center gap-1.5 rounded-control border px-3 text-[11.5px] font-bold',
              isForecast
                ? 'border-variety bg-variety text-white'
                : 'border-forecast-border bg-surface text-export',
            )}
          >
            <TrendingUp aria-hidden className="size-[13px]" />
            {savedCount
              ? t('finance.maya.fc.toggleCount', { count: savedCount })
              : t('finance.maya.forecast')}
          </button>
        </div>
      </div>
      {isForecast && (
        <div className="border-t border-forecast-line bg-export-soft px-[15px] py-2 text-label leading-normal text-forecast-strong">
          {t('finance.maya.fc.note')}
        </div>
      )}
      <div className="overflow-x-auto">
        <div className={isForecast ? 'min-w-[1290px]' : 'min-w-[840px]'}>
          <div className={cn(grid, 'border-t border-divider bg-surface')}>
            {HEADS.slice(0, 1).map((head) => (
              <HeadButton
                key={head.key}
                head={head}
                sort={sort}
                terms={terms}
                onSort={changeSort}
              />
            ))}
            <span className="px-[10px] py-2 text-badge font-bold text-ink-3 uppercase">
              {t('finance.maya.colVarieties')}
            </span>
            {HEADS.slice(1).map((head) => (
              <HeadButton
                key={head.key}
                head={head}
                sort={sort}
                terms={terms}
                onSort={changeSort}
              />
            ))}
            {isForecast && (
              <>
                <span className={FORECAST_HEAD}>{t('finance.maya.fc.colExpected')}</span>
                <span className={cn(FORECAST_HEAD, 'text-end')}>
                  {t('finance.maya.fc.colMaya')}
                </span>
                <span className={cn(FORECAST_HEAD, 'text-end')}>
                  {t('finance.maya.fc.colRevenue')}
                </span>
              </>
            )}
            <span />
          </div>
          {rows.slice(0, limit).map((parcel) => (
            <ParcelRow
              key={parcel.parcelId}
              parcel={parcel}
              grid={grid}
              isForecast={isForecast}
              canWrite={canWrite}
              draft={drafts[parcel.parcelId]}
              onDraft={(draft) =>
                setDrafts((current) => ({ ...current, [parcel.parcelId]: draft }))
              }
              onExplain={onExplain}
              isOpen={open === parcel.parcelId}
              onToggle={() =>
                setOpen((current) => (current === parcel.parcelId ? null : parcel.parcelId))
              }
            />
          ))}
          {left > 0 && (
            <div className="flex border-t border-divider px-[15px] py-2">
              <button
                type="button"
                onClick={() => setLimit((current) => current + PAGE)}
                className="min-h-11 rounded-control border border-border bg-surface px-4 text-compact font-semibold text-ink-2 hover:bg-canvas"
              >
                {t('finance.maya.moreParcels', { ...terms, count: Math.min(PAGE, left), left })}
              </button>
            </div>
          )}
          {isForecast && sales.length > 0 && (
            <div className="flex flex-col gap-1 border-t border-forecast-line bg-export-soft px-[15px] py-[9px]">
              {sales.map((row) => (
                <div key={row.name} className="text-label font-semibold text-forecast-strong tnum">
                  {t('finance.maya.fc.sales', {
                    product: row.name,
                    expected: formatMoney(row.expected),
                    actual: formatMoney(row.actual),
                    percent: row.percent ?? '—',
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HeadButton({
  head,
  sort,
  terms,
  onSort,
}: {
  head: (typeof HEADS)[number];
  sort: { key: SortKey; dir: 1 | -1 };
  terms: TermVars;
  onSort: (next: { key: SortKey; dir: 1 | -1 }) => void;
}) {
  const { t } = useTranslation();
  const isOn = sort.key === head.key;
  return (
    <button
      type="button"
      onClick={() => onSort({ key: head.key, dir: isOn && sort.dir === 1 ? -1 : 1 })}
      title={head.key === 'maya' ? t('finance.maya.mayaHint', terms) : undefined}
      className={cn(
        'flex gap-1 px-[10px] py-2 text-badge font-bold text-ink-3 uppercase',
        head.className,
      )}
    >
      {t(head.label, terms)}
      {isOn && (sort.dir === 1 ? ' ▲' : ' ▼')}
    </button>
  );
}

function ParcelRow({
  parcel,
  grid,
  isForecast,
  canWrite,
  draft,
  onDraft,
  onExplain,
  isOpen,
  onToggle,
}: {
  parcel: MayaParcel;
  grid: string;
  isForecast: boolean;
  canWrite: boolean;
  draft: ForecastDraft | undefined;
  onDraft: (draft: ForecastDraft) => void;
  onExplain: (seasonId: string, parcelId: string, varietyId: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  // The row's own texts name its orchard's term, also under «Bütün bağlar» (owner Q147 b, AN-192).
  const terms = termVars(useTerm(parcel.farmId));
  const unassigned = parcel.unassignedHarvestGram > 0;
  // `poolOnly` (P:12180, P:12210, audit Y-4): no sort rows and a cost, sortless harvest or not; it wins the chip.
  const hasNoHarvest = parcel.isPoolOnly;
  const range =
    parcel.costMinE4 === null || parcel.costMaxE4 === null
      ? '—'
      : parcel.costMaxE4 > parcel.costMinE4
        ? t('finance.maya.range', {
            from: formatPerKg(parcel.costMinE4, { unit: false }),
            to: formatPerKg(parcel.costMaxE4),
          })
        : formatPerKg(parcel.costMinE4);
  return (
    <div className="border-t border-canvas">
      <div className={cn(grid, 'relative bg-surface hover:bg-canvas')}>
        {/* The whole row opens it; the forecast cells sit above this button, inputs cannot live inside one. */}
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={parcel.name}
          title={[parcel.name, parcel.varietiesText].filter(Boolean).join(' · ')}
          onClick={onToggle}
          className="absolute inset-0"
        />
        <span className="truncate px-[15px] py-[10px] text-compact font-bold text-ink">
          {parcel.name}
        </span>
        <span className="truncate px-[10px] py-[10px] text-badge text-muted">
          {parcel.varietiesText || '—'}
        </span>
        <span className="px-[10px] py-[10px] text-end text-compact text-ink-3 tnum">
          {kg(parcel.harvestGram)}
        </span>
        <span className="px-[10px] py-[10px] text-end text-compact text-ink-3 tnum">
          {manat(parcel.cost)}
        </span>
        <span
          className={cn(
            'px-[10px] py-[10px] text-end text-compact font-bold tnum',
            parcel.costMinE4 === null ? 'text-subtle' : 'text-brand-700',
          )}
        >
          {range}
        </span>
        {isForecast && (
          <ForecastCells parcel={parcel} canWrite={canWrite} draft={draft} onDraft={onDraft} />
        )}
        <span className="flex items-center justify-end gap-[7px] px-[15px] py-[10px]">
          {(hasNoHarvest || unassigned) && (
            <span className="rounded-md border border-warning-border bg-warning-tint px-[7px] py-0.5 text-[10px] font-bold whitespace-nowrap text-warning">
              {t(hasNoHarvest ? 'finance.maya.chipNoHarvest' : 'finance.maya.chipUnassigned')}
            </span>
          )}
          <span aria-hidden className="flex-none text-[10px] text-subtle">
            {isOpen ? '▲' : '▼'}
          </span>
        </span>
      </div>
      {isOpen && (
        <div className="border-t border-divider bg-info-wash px-3 pt-2 pb-3">
          {parcel.varieties.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse">
                <thead>
                  <tr>
                    <th className="px-3 py-2 text-start text-caption font-semibold text-subtle uppercase">
                      {t('finance.maya.colVariety')}
                    </th>
                    {(['colHarvest', 'colDirect', 'colShare', 'colTotal', 'colMaya'] as const).map(
                      (key) => (
                        <th
                          key={key}
                          className="px-[10px] py-2 text-end text-caption font-semibold text-subtle uppercase"
                        >
                          {t(`finance.maya.${key}`)}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {parcel.varieties.map((row) => (
                    <tr
                      key={row.name}
                      title={t('finance.maya.explainRow')}
                      onClick={() => onExplain(parcel.seasonId, parcel.parcelId, row.id)}
                      className="cursor-pointer border-t border-divider hover:bg-surface"
                    >
                      <td className="px-3 py-[9px] text-compact font-semibold text-ink">
                        {/* The row takes the click; the button brings it to the keyboard. */}
                        <button type="button" className="text-start">
                          {row.name}
                        </button>
                      </td>
                      <td className="px-[10px] py-[9px] text-end text-compact text-ink-3 tnum">
                        {formatKg(row.harvestGram)}
                      </td>
                      <td className="px-[10px] py-[9px] text-end text-compact text-ink-3 tnum">
                        {formatManat(row.direct)}
                      </td>
                      <td className="px-[10px] py-[9px] text-end text-compact text-ink-3 tnum">
                        {formatManat(row.share)}
                      </td>
                      {/* Net of the R-07g carry-out, 600 / ink (P:1660, P:12179, AN-135). */}
                      <td className="px-[10px] py-[9px] text-end text-compact font-semibold text-ink tnum">
                        {row.deferred > 0
                          ? t('finance.maya.totalDeferred', {
                              total: formatManat(row.total),
                              deferred: formatManat(row.deferred),
                            })
                          : formatManat(row.total)}
                      </td>
                      <td
                        className={cn(
                          'px-[10px] py-[9px] text-end text-compact font-bold tnum',
                          row.costPerKgE4 === null ? 'text-subtle' : 'text-brand-700',
                        )}
                      >
                        {row.costPerKgE4 === null
                          ? t('finance.maya.noHarvestCell')
                          : formatPerKg(row.costPerKgE4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* P:1662, owner Q158 a. */}
          {parcel.varieties.length > 0 && (
            <p className="mt-1.5 text-[10.5px] text-subtle">{t('finance.maya.rowHint', terms)}</p>
          )}
          {hasNoHarvest && (
            <p className="rounded-lg border border-warning-border bg-warning-tint px-3 py-[9px] text-label text-warning-strong">
              {t('finance.maya.noHarvestNote', terms)}
            </p>
          )}
          {unassigned && (
            <p className="mt-1.5 rounded-lg border border-warning-border bg-warning-tint px-3 py-[9px] text-badge text-warning">
              {t('finance.maya.unassignedNote', { amount: formatKg(parcel.unassignedHarvestGram) })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
