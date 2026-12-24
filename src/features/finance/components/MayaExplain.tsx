import type { TFunction } from 'i18next';
import { ChevronsDown, ListTree } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { accessOf, canSee, useCurrentUser } from '@/features/auth';
import { termVars, useTerm } from '@/features/farm-scope';
import { FieldWorkEntryDetail } from '@/features/field-work';
import { MODULE_PATHS } from '@/shared/config/routes';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useToggleSet } from '@/shared/hooks/useToggleSet';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKg, formatMoney, formatPerKg } from '@/shared/lib/format';
import {
  Button,
  ErrorState,
  InfoTip,
  Input,
  ListSkeleton,
  Modal,
  SearchSelect,
  Select,
} from '@/shared/ui';
import { CASHBOOK_SEARCH_MIN } from '../api/financeApi';
import {
  useMayaCategoriesQuery,
  useMayaExplainQuery,
  useRecordNames,
} from '../api/useFinanceQueries';
import { EMPTY_MAYA_FILTERS, FILTER_CONTROL, moneyText, percentText } from '../records';
import type {
  MayaCategory,
  MayaFilters,
  MayaLine,
  MayaLineType,
  MayaParcel,
  MayaRecord,
  MayaScopeSeason,
} from '../types';
import { recordsOf } from '../mayaRecords';
import { useMayaSeasonViewStore } from '../store/useMayaSeasonViewStore';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';

const TYPE_FILTERS = ['TARGETED', 'SHARED', 'FARM', 'MATERIAL'] as const;
const CHIP = 'inline-block flex-none rounded-md px-2 py-px text-caption font-bold';
const CHIP_TONE: Partial<Record<MayaLineType, string>> = {
  TARGETED: 'bg-brand-100 text-brand-700',
  MATERIAL: 'bg-info-soft text-info',
};
const CHIP_PLAIN = 'bg-divider text-muted';
const STRIP_LABEL = 'text-[10.5px] font-bold tracking-[.03em] text-subtle';
const STRIP_VALUE = 'mt-0.5 text-base font-bold tnum';
/** A page of shares (openapi `limit` ≤ 100). */
const MAYA_SHARE_PAGE = 100;
/** The rule text of a type the prototype has no sentence for is the shared one (P:12382). */
const RULE_KEY = {
  TARGETED: 'TARGETED',
  SHARED: 'SHARED',
  FARM: 'FARM',
  MATERIAL: 'MATERIAL',
  OVER_NORM: 'OVER_NORM',
  FUEL: 'SHARED',
  WRITE_OFF: 'SHARED',
  PACKAGING: 'SHARED',
  CARRY_IN: 'SHARED',
  CARRY_OUT: 'SHARED',
} as const satisfies Record<MayaLineType, string>;
const uniqueCount = (values: (string | null)[]) => new Set(values).size;
const shareText = (value: number | null) => (value === null ? '—' : percentText(value));
const percentOf = (value: number | null) => (value === null ? '—' : `${percentText(value)}%`);

/** The figure the card explains (J5-8): its amount, harvest and ₼/kq from the season read; null is «—». */
export type MayaFigure = {
  amount: number | null;
  harvestGram: number | null;
  costPerKgE4: number | null;
};
type ExplainSeason = MayaScopeSeason & { name: string };

/** The full chip of one line (P:12386): a targeted or whole line shows no percent. */
function useLineChip() {
  const { t } = useTranslation();
  return (line: MayaLine) => {
    const label = t(`finance.maya.explain.typeChip.${line.type}`);
    return line.type !== 'TARGETED' && line.sharePercent !== null && line.sharePercent < 99.95
      ? `${label} ${percentText(line.sharePercent)}%`
      : label;
  };
}

/**
 * «Xərc-izahat — qeyd-qeyd» (FINANCE_SPEC 2.4, P:1641-1702, logic P:12441-12518): the shares of one season's figure
 * from `GET /v1/finance/maya/explain`, grouped by record, and the bars from `/maya/categories` (owner Q566 re-decided
 * b: the type, search and category filters are sent). The head is the figure explained (J5-8).
 */
export function MayaExplain({
  id,
  seasons,
  season,
  onSeason,
  figure,
  parcels,
  filters,
  pages,
  onFilters,
  onMore,
}: {
  /** The card's id: a variety or kvartal click scrolls to it (owner Q55 b). */
  id: string;
  seasons: ExplainSeason[];
  season: MayaScopeSeason | null;
  onSeason: (seasonId: string) => void;
  figure: MayaFigure;
  /** The kvartals of every season shown: the filters offer the explained season's, the lines are named from all. */
  parcels: MayaParcel[];
  filters: MayaFilters;
  pages: number;
  onFilters: (next: MayaFilters) => void;
  onMore: () => void;
}) {
  const { t, i18n } = useTranslation();
  const typed = useDebouncedValue(filters.q.trim(), 300);
  // Only typing waits: a cleared search must not ride along with the next filter. One letter searches nothing (openapi).
  const q = filters.q.trim() && typed.length >= CASHBOOK_SEARCH_MIN ? typed : '';
  const { categoryId, ...rest } = { ...filters, q };
  const farmId = season?.farmId ?? null;
  const seasonId = season?.seasonId ?? null;
  const explain = useMayaExplainQuery(farmId, seasonId, { ...rest, categoryId }, pages);
  const categories = useMayaCategoriesQuery(farmId, seasonId, rest);
  const { names } = useRecordNames(farmId);
  const [expanded, toggle] = useToggleSet();
  const [picked, setPicked] = useState<{ record: MayaRecord; line: MayaLine } | null>(null);
  const [full, setFull] = useState<MayaRecord | null>(null);
  const [entryOf, setEntryOf] = useState<{ farmId: string; entryId: string } | null>(null);
  const navigate = useNavigate();
  const access = accessOf(useCurrentUser(), farmId);
  const viewSeason = useMayaSeasonViewStore((state) => state.view);
  /**
   * «Tam qeydə bax» opens the line's source (audit Y-8, map §5 :112): the record, the work entry over this page,
   * Texnika › Yanacaq, Materiallar › Tara, or a carry's season in this view (Q708 a); null when no target was sent or
   * its section is closed to the reader.
   */
  const openerOf = (record: MayaRecord, line: MayaLine): (() => void) | null => {
    const entryFarm = line.farmId ?? farmId;
    const { workEntryId, carrySeasonId } = record;
    switch (record.source) {
      case 'EVENT':
        return record.eventId ? () => setFull(record) : null;
      case 'MATERIAL':
        return workEntryId && entryFarm && canSee(access, 'fieldWork')
          ? () => setEntryOf({ farmId: entryFarm, entryId: workEntryId })
          : null;
      case 'FUEL':
        return canSee(access, 'machinery')
          ? () => void navigate(`${MODULE_PATHS.machinery}?tab=fuel`)
          : null;
      case 'TARA':
        return canSee(access, 'materials')
          ? () => void navigate(MODULE_PATHS.materials, { state: { materialsTab: 'tara' } })
          : null;
      default:
        return carrySeasonId && season
          ? () => {
              viewSeason(`${season.farmId}|${season.productId}`, carrySeasonId);
              onSeason(carrySeasonId);
            }
          : null;
    }
  };
  const pickedOpen = picked && openerOf(picked.record, picked.line);
  const data = explain.data;
  // Screen texts: the selected orchard's term, the base term under «Bütün bağlar» (owner Q137 a); the average strip
  // speaks of the picked kvartal, so it names that kvartal's orchard (owner Q147 b).
  const terms = termVars(useTerm());
  const stripTerms = termVars(
    useTerm(parcels.find((parcel) => parcel.parcelId === data?.filters.parcelId)?.farmId),
  );

  const seasonParcels = parcels.filter((parcel) => parcel.seasonId === seasonId);
  const parcelOptions = seasonParcels.toSorted((a, b) =>
    a.name.localeCompare(b.name, 'az', { numeric: true }),
  );
  const varieties = new Map(
    seasonParcels.flatMap((parcel) => parcel.varieties).map((row) => [row.id, row.name]),
  );
  const allVarieties = new Map(
    parcels.flatMap((parcel) => parcel.varieties).map((row) => [row.id, row.name]),
  );
  const varietyOptions = [...varieties].map(([value, label]) => ({ value, label }));
  const isFiltered = Object.values(filters).some((value) => value.trim());
  const nameOf = {
    parcel: (parcelId: string, written: string | null) =>
      parcels.find((parcel) => parcel.parcelId === parcelId)?.name ?? written ?? '—',
    variety: (varietyId: string) =>
      allVarieties.get(varietyId) ?? names.varieties.get(varietyId) ?? '—',
    category: (id: string) => names.categories.get(id) ?? '—',
    storedCategory: (id: string) => names.storedCategories.get(id),
  };
  const records = data ? recordsOf(data.shares, nameOf, t, i18n.language === 'en') : [];
  const bars: MayaCategory[] = (categories.data ?? []).map((row) => ({
    // One category may come from two sources (a record and the fuel moves).
    key: `${row.source}|${row.categoryId ?? ''}`,
    categoryId: row.categoryId,
    name: row.categoryId ? nameOf.category(row.categoryId) : t(`finance.maya.source.${row.source}`),
    amount: row.amount,
    sharePercent: row.sharePercent,
  }));
  const money = (value: number | null) => (value === null ? '—' : formatMoney(value));

  return (
    // scroll-mt: the sticky 60 px top bar must not cover the card's title after the scroll.
    <section
      id={id}
      className="scroll-mt-[72px] rounded-card border border-border bg-surface p-[18px]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-[10px]">
        <h2 className="flex items-center gap-2 text-input font-semibold text-ink">
          <ListTree aria-hidden className="size-4 text-brand-600" />
          {t('finance.maya.explain.title')}
        </h2>
        {data && (
          <span className="text-[11.5px] font-semibold text-muted tnum">
            {t('finance.maya.explain.count', {
              records: data.recordCount ?? '—',
              lines: data.total,
              amount: money(figure.amount),
            })}
          </span>
        )}
      </div>

      {/* The filters write #0f172a (P:1688-1691, audit Y-12): `text-ink` over the shared control's `text-ink-2`. */}
      <div className="mb-3 flex flex-wrap gap-2">
        {seasons.length > 1 && (
          <Select
            value={season?.seasonId ?? ''}
            onChange={(event) => onSeason(event.target.value)}
            aria-label={t('finance.maya.explain.season')}
            className={cn(FILTER_CONTROL, 'w-0 min-w-[150px] flex-1 text-ink')}
          >
            {seasons.map((item) => (
              <option key={item.seasonId} value={item.seasonId}>
                {item.name}
              </option>
            ))}
          </Select>
        )}
        <Select
          value={filters.parcelId}
          onChange={(event) => onFilters({ ...filters, parcelId: event.target.value })}
          aria-label={t('finance.maya.explain.allParcels', terms)}
          className={cn(FILTER_CONTROL, 'w-0 min-w-[170px] flex-1 text-ink')}
        >
          <option value="">{t('finance.maya.explain.allParcels', terms)}</option>
          {parcelOptions.map((parcel) => (
            <option key={parcel.parcelId} value={parcel.parcelId}>
              {parcel.name}
            </option>
          ))}
        </Select>
        <div className="min-w-[130px] flex-1">
          <SearchSelect
            options={varietyOptions}
            value={filters.varietyId}
            onChange={(varietyId) => onFilters({ ...filters, varietyId })}
            placeholder={t('finance.maya.explain.varietySearch')}
            emptyText={t('finance.maya.explain.noMatch')}
            aria-label={t('finance.maya.explain.allVarieties')}
            inputClassName={cn(
              FILTER_CONTROL,
              'w-full text-ink',
              !filters.varietyId && 'pe-[10px]!',
            )}
          />
        </div>
        <Select
          value={filters.type}
          onChange={(event) => {
            const { value } = event.target;
            onFilters({ ...filters, type: TYPE_FILTERS.find((type) => type === value) ?? '' });
          }}
          aria-label={t('finance.maya.explain.allTypes')}
          className={cn(FILTER_CONTROL, 'w-0 min-w-[150px] flex-1 text-ink')}
        >
          <option value="">{t('finance.maya.explain.allTypes')}</option>
          {TYPE_FILTERS.map((type) => (
            <option key={type} value={type}>
              {t(`finance.maya.explain.typeFilter.${type}`, terms)}
            </option>
          ))}
        </Select>
        <Input
          value={filters.q}
          onChange={(event) => onFilters({ ...filters, q: event.target.value })}
          placeholder={t('finance.maya.explain.search')}
          aria-label={t('finance.maya.explain.search')}
          className={cn(FILTER_CONTROL, 'w-0 min-w-[180px] flex-[2] text-ink')}
        />
        {isFiltered && (
          <button
            type="button"
            onClick={() => onFilters(EMPTY_MAYA_FILTERS)}
            className="flex-none rounded-control border border-border bg-surface px-[13px] py-2 text-label font-semibold text-muted hover:bg-canvas"
          >
            {t('common.actions.clear')}
          </button>
        )}
      </div>

      {explain.isError ? (
        <ErrorState error={explain.error} onRetry={() => void explain.refetch()} />
      ) : !data ? (
        season ? (
          <ListSkeleton rows={4} />
        ) : (
          <div className="rounded-[10px] bg-canvas p-[14px] text-compact text-muted">
            {t('finance.maya.explain.empty', terms)}
          </div>
        )
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-x-[26px] gap-y-[14px] rounded-[10px] bg-canvas px-[14px] py-[11px]">
            <div>
              <div className={STRIP_LABEL}>{t('finance.maya.explain.sum')}</div>
              <div className={cn(STRIP_VALUE, 'text-ink')}>{money(figure.amount)}</div>
            </div>
            <div>
              <div className={STRIP_LABEL}>{t('finance.maya.explain.harvest')}</div>
              <div className={cn(STRIP_VALUE, 'text-ink')}>
                {figure.harvestGram === null ? '—' : formatKg(figure.harvestGram)}
              </div>
            </div>
            <div className="max-w-[340px] min-w-0">
              <div className={STRIP_LABEL}>
                {t('finance.maya.explain.average')}{' '}
                <span className="font-medium">
                  {t(
                    data.filters.parcelId
                      ? 'finance.maya.explain.levelParcel'
                      : 'finance.maya.explain.levelFarm',
                    stripTerms,
                  )}
                </span>
              </div>
              <div
                className={cn(
                  STRIP_VALUE,
                  figure.costPerKgE4 === null ? 'text-subtle' : 'text-brand-700',
                )}
              >
                {figure.costPerKgE4 !== null
                  ? formatPerKg(figure.costPerKgE4)
                  : data.filters.varietyId
                    ? '—'
                    : t('finance.maya.explain.pickVariety')}
              </div>
              {data.noHarvestCost !== null && data.noHarvestCost > 0 && (
                <div className="mt-[3px] text-[11px] leading-[1.4] text-pretty text-warning">
                  {t('finance.maya.explain.noHarvestCost', {
                    ...stripTerms,
                    amount: formatMoney(data.noHarvestCost),
                  })}
                </div>
              )}
            </div>
          </div>

          {categories.isError && (
            <div className="mb-[14px]">
              <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
            </div>
          )}
          {bars.length > 0 && (
            <CategoryBars
              rows={bars}
              selected={filters.categoryId}
              onPick={(id) =>
                onFilters({ ...filters, categoryId: filters.categoryId === id ? '' : id })
              }
            />
          )}

          {records.length === 0 && (
            <div className="rounded-[10px] bg-canvas p-[14px] text-compact text-muted">
              {t('finance.maya.explain.empty', terms)}
            </div>
          )}
          {records.map((record) => (
            <RecordRow
              key={record.key}
              record={record}
              isVarietyPicked={Boolean(data.filters.varietyId)}
              isOpen={record.lines.length > 1 && expanded.has(record.key)}
              onToggle={() => toggle(record.key)}
              onLine={(line) => setPicked({ record, line })}
            />
          ))}
          {data.total > data.shares.length && (
            <div className="flex flex-wrap items-center justify-between gap-[10px] px-1 pt-3 pb-1">
              <span className="text-label font-semibold text-muted tnum">
                {t('finance.maya.explain.shown', {
                  shown: data.shares.length,
                  total: data.total,
                })}
              </span>
              <button
                type="button"
                onClick={onMore}
                className="inline-flex min-h-11 items-center gap-[7px] rounded-control border border-border bg-surface px-[14px] py-[9px] text-compact font-semibold text-brand-700 hover:bg-canvas"
              >
                <ChevronsDown aria-hidden className="size-[14px]" />
                {t('finance.maya.explain.more', {
                  left: data.total - data.shares.length,
                  count: Math.min(MAYA_SHARE_PAGE, data.total - data.shares.length),
                })}
              </button>
            </div>
          )}
        </>
      )}

      {picked && (
        <LineDialog
          record={picked.record}
          line={picked.line}
          onClose={() => setPicked(null)}
          onFull={
            pickedOpen &&
            (() => {
              setPicked(null);
              pickedOpen();
            })
          }
        />
      )}
      {full?.eventId && (
        <ExpenseDetailDialog
          row={{ id: full.eventId, docNo: full.docNo, categoryName: full.description, farmId }}
          onClose={() => setFull(null)}
        />
      )}
      {entryOf && (
        <FieldWorkEntryDetail
          farmId={entryOf.farmId}
          entryId={entryOf.entryId}
          onClose={() => setEntryOf(null)}
        />
      )}
    </section>
  );
}

function CategoryBars({
  rows,
  selected,
  onPick,
}: {
  rows: MayaCategory[];
  selected: string;
  onPick: (id: string) => void;
}) {
  const { t } = useTranslation();
  const largest = Math.max(1, ...rows.map((row) => row.amount ?? 0));
  return (
    <div className="mb-[14px]">
      <div className="mb-[7px] flex items-center gap-1">
        <span className={STRIP_LABEL}>{t('finance.maya.explain.barsLabel')}</span>
        <InfoTip>{t('finance.maya.explain.barsScope')}</InfoTip>
      </div>
      {rows.map((row) => (
        <button
          key={row.key}
          type="button"
          // A bar without a category has no filter in the backend (`categoryId` is a uuid).
          disabled={row.categoryId === null}
          aria-pressed={row.categoryId === null ? undefined : selected === row.categoryId}
          title={row.categoryId === null ? undefined : t('finance.maya.explain.barTitle')}
          onClick={() => row.categoryId !== null && onPick(row.categoryId)}
          className={cn(
            '-mx-2 flex w-[calc(100%+16px)] items-center gap-[10px] rounded-lg px-2 py-[5px] text-start enabled:hover:bg-canvas',
            selected === row.categoryId &&
              'bg-brand-50 shadow-[inset_0_0_0_1px_var(--color-brand-300)]',
          )}
        >
          <span className="w-[170px] flex-none truncate text-label font-semibold text-ink-2">
            {row.name}
          </span>
          <span className="h-[7px] flex-1 overflow-hidden rounded-md bg-divider">
            {row.amount !== null && (
              <span
                className="block h-[7px] rounded-md bg-brand-600"
                style={{ width: `${Math.max(2, Math.round((row.amount / largest) * 100))}%` }}
              />
            )}
          </span>
          <span className="flex-none text-label font-bold text-ink tnum">
            {moneyText(row.amount)}
          </span>
          <span className="w-[52px] flex-none text-end text-[11px] font-semibold text-subtle tnum">
            {percentOf(row.sharePercent)}
          </span>
        </button>
      ))}
    </div>
  );
}

function RecordRow({
  record,
  isVarietyPicked,
  isOpen,
  onToggle,
  onLine,
}: {
  record: MayaRecord;
  isVarietyPicked: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onLine: (line: MayaLine) => void;
}) {
  const { t } = useTranslation();
  const lineChip = useLineChip();
  const { lines } = record;
  const first = lines[0];
  // A record is one orchard's: its sub line names that orchard's term (owner Q147 b).
  const terms = termVars(useTerm(first?.farmId ?? undefined));
  if (!first) return null;
  const isGroup = lines.length > 1;
  const types = [...new Set(lines.map((line) => line.type))];
  const isMixed = types.length > 1;
  const chip = isMixed
    ? t('finance.maya.explain.mixed')
    : isGroup
      ? t(`finance.maya.explain.typeChip.${first.type}`)
      : lineChip(first);
  const parcelCount = uniqueCount(lines.map((line) => line.parcelId));
  const party = record.partyName ?? '—';
  const scope = isGroup
    ? [
        t('finance.maya.explain.split', {
          count: uniqueCount(lines.map((line) => line.varietyId)),
        }),
        parcelCount > 1
          ? t('finance.maya.explain.splitParcels', { ...terms, count: parcelCount })
          : null,
        party,
      ]
    : [first.parcelName, first.varietyName, party];
  const people = peopleOf(record, t);
  return (
    <div className="border-b border-canvas">
      <button
        type="button"
        aria-expanded={isGroup ? isOpen : undefined}
        title={t(isGroup ? 'finance.maya.explain.rowToggle' : 'finance.maya.explain.rowOpen')}
        onClick={isGroup ? onToggle : () => onLine(first)}
        className="flex min-h-11 w-full items-start gap-[10px] px-1 py-[10px] text-start hover:bg-canvas"
      >
        <span className="block min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-[7px]">
            <span className="text-[11px] font-semibold text-subtle tnum">
              {formatDate(record.businessDate)} · {record.docNo}
            </span>
            <span
              className={cn(CHIP, isMixed ? CHIP_PLAIN : (CHIP_TONE[first.type] ?? CHIP_PLAIN))}
            >
              {chip}
            </span>
          </span>
          <span className="mt-[3px] block text-compact font-semibold text-ink">
            {record.description}
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
            <span aria-hidden className="w-3 flex-none text-[11px] font-bold text-brand-600">
              {isGroup ? (isOpen ? '▾' : '▸') : ''}
            </span>
            <span className="min-w-0">{scope.filter(Boolean).join(' · ')}</span>
          </span>
          {people && <span className="mt-px block text-[11px] text-subtle">{people}</span>}
        </span>
        <span className="block flex-none text-end">
          <span className="block text-[13.5px] font-bold text-ink tnum">
            {moneyText(record.fullAmount)}
          </span>
          {lines.some((line) => line.unpriced) && <Unpriced />}
          <span className="mt-0.5 block text-[10.5px] text-muted tnum">
            {record.amount === null
              ? ''
              : isVarietyPicked
                ? t('finance.maya.explain.toVariety', { amount: formatMoney(record.amount) })
                : record.amount !== record.fullAmount
                  ? t('finance.maya.explain.toMaya', { amount: formatMoney(record.amount) })
                  : ''}
          </span>
        </span>
      </button>
      {isOpen && (
        <div className="me-1 mb-[10px] ms-[21px] flex flex-col border-s-2 border-brand-100 ps-[10px]">
          {lines.map((line, index) => (
            <button
              key={index}
              type="button"
              title={t('finance.maya.explain.partOpen')}
              onClick={() => onLine(line)}
              className="flex min-h-11 items-center gap-[10px] border-b border-canvas px-1 py-2 text-start hover:bg-canvas"
            >
              <span className="block min-w-0 flex-1">
                <span className="block text-label font-semibold text-ink-2">
                  {line.parcelName} · {line.varietyName}
                </span>
                <span className="mt-px block text-[10.5px] text-subtle">
                  {t(`finance.maya.explain.typeChip.${line.type}`)}
                </span>
              </span>
              {line.unpriced && <Unpriced />}
              <span className="flex-none text-[11px] font-semibold text-subtle tnum">
                {percentOf(line.sharePercent)}
              </span>
              <span className="min-w-[78px] flex-none text-end text-compact font-bold text-ink tnum">
                {moneyText(line.amount)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A share of a batch with no price yet: its amount is too low, not final. */
function Unpriced() {
  const { t } = useTranslation();
  return (
    <span className="block flex-none text-caption font-semibold text-warning">
      {t('finance.writeOffs.unpriced')}
    </span>
  );
}

function peopleOf(record: MayaRecord, t: TFunction) {
  if (!record.assignedByName && !record.paidByName) return '';
  return [
    t('finance.maya.explain.assignedBy', { name: record.assignedByName ?? '—' }),
    record.paidByName ? t('finance.maya.explain.paidBy', { name: record.paidByName }) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** One split line in full (P:3197-3214, lines P:12488-12496). */
function LineDialog({
  record,
  line,
  onClose,
  onFull,
}: {
  record: MayaRecord;
  line: MayaLine;
  onClose: () => void;
  /** Null: no target was sent (a share without its work entry or season); the button stays, off (audit Y-8). */
  onFull: (() => void) | null;
}) {
  const { t } = useTranslation();
  // The line's own orchard term, also under «Bütün bağlar» (owner Q147 b, AN-192).
  const terms = termVars(useTerm(line.farmId ?? undefined));
  const percent = shareText(line.sharePercent);
  const people = peopleOf(record, t);
  // Why the button is off, as a title (the app's pattern for a disabled button, `finance.salary.pickFarm`; gate AM G-8):
  // a carry without its season (AN-380, BR-151), a material share without its work entry, a record without its id; a
  // source that was sent is off only when its section is closed to the reader.
  const isCarry = record.source === 'CARRY_IN' || record.source === 'CARRY_OUT';
  const isClosed =
    record.source === 'FUEL' || record.source === 'TARA' || record.workEntryId !== null;
  const noTarget = isCarry
    ? 'carry'
    : isClosed
      ? 'closed'
      : record.source === 'MATERIAL'
        ? 'material'
        : 'event';
  const rows: [string, string][] = [
    [t('finance.maya.explain.line.date'), formatDate(record.businessDate)],
    [t('finance.maya.explain.line.parcel', terms), line.parcelName],
    [t('finance.maya.explain.line.variety'), line.varietyName],
    [t('finance.maya.explain.line.party'), record.partyName ?? '—'],
    ...line.crew.map((person, index): [string, string] => [
      index === 0 ? t('finance.maya.explain.line.crew') : '',
      person,
    ]),
    ...(people ? [[t('finance.maya.explain.line.people'), people] as [string, string]] : []),
    ...(line.materialText
      ? [[t('finance.maya.explain.line.material'), line.materialText] as [string, string]]
      : []),
    [t('finance.maya.explain.line.full'), moneyText(record.fullAmount)],
    [
      t('finance.maya.explain.line.share'),
      t('finance.maya.explain.line.shareValue', { percent, amount: moneyText(line.amount) }),
    ],
    [
      t('finance.maya.explain.line.rule'),
      t(`finance.maya.explain.rule.${RULE_KEY[line.type]}`, { ...terms, percent }),
    ],
  ];
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="large"
      // Five or more children in the prototype card: 880px from 960px up (P:59, audit Y-6).
      grows
      variant="list"
      title={`${record.docNo} · ${record.description}`}
      footer={
        <>
          {/* On every line, routed by its source (audit Y-8, P:3252). */}
          <Button
            variant="secondary"
            size="lg"
            onClick={onFull ?? undefined}
            disabled={!onFull}
            title={onFull ? undefined : t(`finance.maya.explain.line.noTarget.${noTarget}`)}
            className="border-view-border bg-selected text-view"
          >
            {t('finance.maya.explain.line.openFull')}
          </Button>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.close')}
          </Button>
        </>
      }
    >
      {rows.map(([label, value], index) => (
        <div
          key={index}
          className="flex items-start justify-between gap-[14px] border-b border-canvas py-2"
        >
          <span className="max-w-[46%] flex-none text-[11.5px] font-semibold text-subtle">
            {label}
          </span>
          <span className="min-w-0 text-end text-compact font-semibold text-ink tnum">{value}</span>
        </div>
      ))}
    </Modal>
  );
}
