import { Download, Info, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { farmScopeQuery } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatNumber } from '@/shared/lib/format';
import { allowsToggle, useCurrentUser } from '@/features/auth';
import { useAccess } from '@/features/farm-scope';
import { ExportDrawer } from '@/features/exports';
import { ErrorState, InfoTip, Input, ListSkeleton } from '@/shared/ui';
import { CASHBOOK_SEARCH_MIN } from '../api/financeApi';
import {
  useWriteOffSummaryQuery,
  useWriteOffsQuery,
  useWriteOffTotalsQuery,
} from '../api/useFinanceQueries';
import { useWriteOffRows } from '../damageRows';
import { FILTER_CONTROL, moneyText } from '../records';
import { writeOffCategorySchema } from '../schemas';
import type { WriteOffCategory, WriteOffFilters, WriteOffRow } from '../types';
import { writeOffQuantity } from '../records';
import { WriteOffDeleteDialog, WriteOffDetailDialog, WriteOffValueDialog } from './WriteOffDialogs';

// Category chip colours (P:13548): background, text.
const CHIP: Record<WriteOffCategory, string> = {
  TREE_LOSS: 'bg-danger-soft text-danger',
  PRODUCT: 'bg-produce-soft text-warning',
  MATERIAL: 'bg-info-soft text-info',
  STOCKTAKE: 'bg-warning-soft text-warning',
  MACHINERY: 'bg-machinery-soft text-machinery',
  INFRASTRUCTURE: 'bg-infra-soft text-infra',
  OTHER: 'bg-divider text-ink-3',
};

/**
 * V8 «Ziyan jurnalı» (FINANCE_SPEC 2.8, P:1940-2012, logic P:13548-13633): losses are not expenses - out of maya and
 * profit. The rows are `GET /v1/finance/damage-journal` (every page; chip, dates and search) grouped by month here; the
 * chips count from the summary, the stat cards and month headers are its `/totals` under the same filters. A row opens its
 * detail; writers set a value and cancel a record by hand (a settlement, also on an archived farm); CSV is the export
 * (AN-115).
 */
export function WriteOffsView({
  farmId,
  canWrite,
  canSettle,
  exportRequest = 0,
}: {
  farmId: string | null;
  canWrite: boolean;
  /** The × of a record by hand: a settlement write (owner decision 6a, F09-1). */
  canSettle: boolean;
  /** Counts the header «İxrac» clicks on this tab: each one opens the export drawer (P:17129, gate G-1). */
  exportRequest?: number;
}) {
  const { t } = useTranslation();
  const access = useAccess();
  const [open, setOpen] = useState<{
    kind: 'detail' | 'value' | 'delete';
    row: WriteOffRow;
  } | null>(null);
  const [category, setCategory] = useState<WriteOffCategory | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  // React's «adjust state on change»: a new header click opens the drawer.
  const [seenRequest, setSeenRequest] = useState(exportRequest);
  if (seenRequest !== exportRequest) {
    setSeenRequest(exportRequest);
    setIsExportOpen(true);
  }
  const { farms } = useCurrentUser();
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  // A year typed digit by digit is many date values: the dates wait like the search.
  const typed = useDebouncedValue(search.trim(), 300);
  // One letter searches nothing (openapi `q` minLength 2).
  const q = typed.length >= CASHBOOK_SEARCH_MIN ? typed : '';
  const dateFrom = useDebouncedValue(from, 300);
  const dateTo = useDebouncedValue(to, 300);
  // A reversed range is flagged and ignored, like the prototype (P:13583).
  const isRangeBad = dateFrom !== '' && dateTo !== '' && dateFrom > dateTo;
  const filters: WriteOffFilters = {
    category,
    q,
    from: isRangeBad ? '' : dateFrom,
    to: isRangeBad ? '' : dateTo,
  };
  const journal = useWriteOffsQuery(farmId, filters);
  const summary = useWriteOffSummaryQuery(farmId);
  const totals = useWriteOffTotalsQuery(farmId, filters);
  const toRow = useWriteOffRows(farmId, journal.data ?? []);
  const data = journal.data;
  // Rows by the month of their day, newest first as sent.
  const months = data
    ? [...new Set(data.map((row) => row.businessDate.slice(0, 7)))].map((month) => ({
        month,
        rows: data.filter((row) => row.businessDate.startsWith(month)).map(toRow),
      }))
    : [];
  const hasFilter = (applied: WriteOffFilters) =>
    applied.category !== null || applied.q !== '' || applied.from !== '' || applied.to !== '';
  // «— SEÇİM» and the empty text describe the answer on screen, not filters still on their way (keepPreviousData).
  // Derived during render (React's «adjust state on change» pattern): the filters of the last fresh answer.
  const [shownFilters, setShownFilters] = useState(filters);
  if (
    data &&
    !journal.isPlaceholderData &&
    JSON.stringify(shownFilters) !== JSON.stringify(filters)
  ) {
    setShownFilters(filters);
  }
  const isShownFiltered = hasFilter(shownFilters);
  const isFiltered = category !== null || search.trim() !== '' || from !== '' || to !== '';
  const picked = isShownFiltered ? t('finance.writeOffs.picked') : '';

  // P:13784-13786, the backend's sums (Q455 a): «—» while they are not read, and for hidden money.
  const sums = totals.data;
  const treesText = (trees: number) =>
    t('finance.writeOffs.treeCount', { count: trees, n: formatNumber(trees) });
  const stats = data
    ? [
        {
          label: t('finance.writeOffs.value') + picked,
          value: moneyText(sums?.valueTotal),
          sub:
            sums && sums.valuedCount !== null
              ? t('finance.writeOffs.valuedOf', { valued: sums.valuedCount, count: sums.count })
              : null,
          valueClass: 'text-ink',
        },
        {
          label: t('finance.writeOffs.trees') + picked,
          value: sums && sums.trees > 0 ? treesText(sums.trees) : '—',
          sub: null,
          valueClass: 'text-danger',
        },
        {
          label: t('finance.writeOffs.records') + picked,
          value: sums ? String(sums.count) : '—',
          sub: sums
            ? t('finance.writeOffs.byHand', { manual: sums.manualCount, auto: sums.autoCount })
            : null,
          valueClass: 'text-ink',
        },
      ]
    : [];
  // «{n} qeyd · {n} ağac · {₼}» (P:13773).
  const monthText = (month: string) => {
    const sum = sums?.months.find((item) => item.month === month);
    if (!sum) return '—';
    return [
      t('finance.writeOffs.recordCount', { count: sum.count }),
      sum.trees > 0 ? treesText(sum.trees) : null,
      sum.valueTotal ? formatMoney(sum.valueTotal) : null,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  // The summary has a row per category × source: the screen adds a category's sources up (its DTO says so).
  const countOf = (chip: WriteOffCategory) =>
    (summary.data ?? [])
      .filter((item) => item.category === chip)
      .reduce((sum, item) => sum + item.count, 0);
  const shown = writeOffCategorySchema.options.filter((item) =>
    (summary.data ?? []).some((row) => row.category === item && row.count > 0),
  );
  const chips: { id: WriteOffCategory | null; count: number }[] = data
    ? [
        { id: null, count: 0 },
        ...shown.map((item) => ({ id: item, count: countOf(item) })),
        // The picked chip stays even when its rows are gone, so it can be unpicked (P:13579).
        ...(category && !shown.includes(category) ? [{ id: category, count: 0 }] : []),
      ]
    : [];

  return (
    <div className="flex flex-col gap-[14px]">
      {journal.isError && (
        <ErrorState error={journal.error} onRetry={() => void journal.refetch()} />
      )}
      {totals.isError && !journal.isError && (
        <ErrorState error={totals.error} onRetry={() => void totals.refetch()} />
      )}
      {journal.isPending && <ListSkeleton rows={3} />}
      {data && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-3">
          {stats.map((card) => (
            <div
              key={card.label}
              className="rounded-card border border-border bg-surface px-[18px] py-4"
            >
              <div className="text-caption font-bold tracking-[.03em] text-subtle">
                {card.label}
              </div>
              <div className={cn('mt-1 text-[20px] font-bold tnum', card.valueClass)}>
                {card.value}
              </div>
              {card.sub && (
                <div className="mt-1 text-[11px] leading-[1.45] text-subtle">{card.sub}</div>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="flex items-start gap-2 rounded-[10px] border border-info-border bg-info-tint px-[13px] py-[10px] text-label leading-[1.55] text-info">
        <Info aria-hidden className="mt-0.5 size-[14px] flex-none" />
        <span>{t('finance.writeOffs.note')}</span>
        <InfoTip className="text-info">{t('finance.writeOffs.noteMore')}</InfoTip>
      </p>
      <div className="flex flex-col gap-[9px] rounded-[12px] border border-border bg-surface px-[14px] py-[11px]">
        <div className="flex flex-wrap items-center gap-[7px]">
          {chips.map((chip) => {
            const isOn = category === chip.id;
            return (
              <button
                key={chip.id ?? 'all'}
                type="button"
                aria-pressed={isOn}
                onClick={() => setCategory(isOn ? null : chip.id)}
                className={cn(
                  'flex-none rounded-full px-3 py-1.5 text-badge font-semibold',
                  isOn ? 'bg-brand-600 text-white' : 'bg-divider text-ink-3',
                )}
              >
                {t(chip.id ? `finance.writeOffs.categories.${chip.id}` : 'finance.writeOffs.all')}
                {chip.count > 0 && ` · ${String(chip.count)}`}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('finance.writeOffs.search')}
            aria-label={t('finance.writeOffs.search')}
            className={cn(FILTER_CONTROL, 'min-w-[180px] flex-1 px-3 text-ink')}
          />
          <Input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            title={t('finance.writeOffs.from')}
            aria-label={t('finance.writeOffs.from')}
            className={cn(FILTER_CONTROL, 'py-[7px] text-label')}
          />
          <span className="text-[11px] text-subtle">—</span>
          <Input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            title={t('finance.writeOffs.to')}
            aria-label={t('finance.writeOffs.to')}
            className={cn(FILTER_CONTROL, 'py-[7px] text-label')}
          />
          {isRangeBad && (
            <span className="inline-block rounded-[6px] bg-danger-soft px-[10px] py-[3px] text-[11px] font-bold text-danger-strong">
              {t('finance.writeOffs.rangeBad')}
            </span>
          )}
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setCategory(null);
                setSearch('');
                setFrom('');
                setTo('');
              }}
              className="flex-none rounded-control border border-border bg-surface px-[13px] py-[7px] text-label font-semibold text-ink-2"
            >
              {t('finance.writeOffs.clear')}
            </button>
          )}
          {/* P:2017: the export drawer on the Ziyan journal, with the filters in force (P:13759, audit F2-10). */}
          <button
            type="button"
            title={t('finance.writeOffs.csvTitle')}
            onClick={() => setIsExportOpen(true)}
            className="inline-flex flex-none cursor-pointer items-center gap-1.5 rounded-control border border-border bg-surface px-[13px] py-[7px] text-label font-semibold text-ink-2 hover:brightness-[0.955]"
          >
            <Download aria-hidden className="size-[13px]" />
            CSV
          </button>
        </div>
      </div>
      {data?.length === 0 && (
        <p className="rounded-[12px] bg-canvas p-4 text-compact leading-[1.6] text-muted">
          {t(isShownFiltered ? 'finance.writeOffs.emptyFiltered' : 'finance.writeOffs.empty')}
        </p>
      )}
      {months.map((month) => (
        <section
          key={month.month}
          className="rounded-card border border-border bg-surface px-[18px] py-[14px]"
        >
          <div className="mb-1 flex flex-wrap items-center justify-between gap-[10px]">
            <h3 className="text-control font-bold text-ink">
              {t('finance.writeOffs.month', {
                month: t(
                  `finance.salary.months.m${month.month.slice(5, 7)}` as 'finance.salary.months.m01',
                ),
                year: month.month.slice(0, 4),
              })}
            </h3>
            <span className="text-badge font-semibold text-muted tnum">
              {monthText(month.month)}
            </span>
          </div>
          {month.rows.map((row) => (
            <WriteOffLine
              key={`${row.source}-${row.id}`}
              row={row}
              canWrite={canWrite}
              canSettle={canSettle}
              onOpen={(kind) => setOpen({ kind, row })}
            />
          ))}
        </section>
      ))}
      {open?.kind === 'detail' && (
        <WriteOffDetailDialog row={open.row} onClose={() => setOpen(null)} />
      )}
      {open?.kind === 'value' && (
        <WriteOffValueDialog row={open.row} onClose={() => setOpen(null)} />
      )}
      {open?.kind === 'delete' &&
        // The × is a settlement on one orchard: `farmId` is set (none under «Bütün bağlar»).
        farmId && (
          <WriteOffDeleteDialog row={open.row} farmId={farmId} onClose={() => setOpen(null)} />
        )}
      {isExportOpen && (
        <ExportDrawer
          initialType="ziyan"
          farmName={farmId ? (farms.find((farm) => farm.id === farmId)?.name ?? null) : null}
          query={farmScopeQuery(farmId)}
          // Only the Ziyan journal follows the screen filters (P:14232, gate G-9).
          typeQuery={{
            ziyan: {
              ...(filters.category ? { category: filters.category } : {}),
              ...(filters.q ? { q: filters.q } : {}),
              ...(filters.from ? { from: filters.from } : {}),
              ...(filters.to ? { to: filters.to } : {}),
            },
          }}
          // «Pul məbləğlərini görür» keeps the money files away (P:14231 `_exM`, Q488 a; BG1b G-29).
          seesMoney={allowsToggle(access, 'finance.SEE_MONEY')}
          onClose={() => setIsExportOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * One row (P:1986-2006): date, category chip, object, reason in dark then the rest, quantity, value; a click opens the
 * detail (an overlay button, so «₼ dəyər» and × stay their own buttons).
 */
function WriteOffLine({
  row,
  canWrite,
  canSettle,
  onOpen,
}: {
  row: WriteOffRow;
  canWrite: boolean;
  canSettle: boolean;
  onOpen: (kind: 'detail' | 'value' | 'delete') => void;
}) {
  const { t } = useTranslation();
  const quantity = writeOffQuantity(t, row);
  const main = row.reason ?? row.description ?? '';
  const rest = [
    row.description !== null && row.description !== main ? row.description : null,
    row.createdByName,
    row.source === 'DISPOSAL'
      ? row.fromParcelName
        ? t('finance.writeOffs.fromField', { parcel: row.fromParcelName })
        : t('finance.writeOffs.fromStock')
      : null,
    row.source === 'STOCKTAKE' ? t('finance.writeOffs.fromCount') : null,
  ].filter((item): item is string => item !== null);
  return (
    <div className="relative -mx-1 flex flex-wrap items-start gap-[10px] rounded-[8px] border-b border-canvas px-1 py-[10px] hover:bg-canvas">
      <button
        type="button"
        onClick={() => onOpen('detail')}
        title={t('finance.writeOffs.openDetail')}
        aria-label={t('finance.writeOffs.openDetailOf', { object: row.object })}
        className="absolute inset-0 rounded-[8px]"
      />
      <div className="mt-0.5 w-[74px] flex-none">
        <div className="text-label font-semibold text-muted tnum">
          {formatDate(row.businessDate)}
        </div>
        {row.time && <div className="mt-px text-caption text-faint tnum">{row.time}</div>}
      </div>
      <span
        className={cn(
          'mt-px inline-block flex-none rounded-[6px] px-[9px] py-0.5 text-caption font-bold whitespace-nowrap',
          CHIP[row.category],
        )}
      >
        {t(`finance.writeOffs.categories.${row.category}`)}
      </span>
      <div className="min-w-[200px] flex-1">
        <div className="text-body leading-[1.4] font-semibold text-ink">{row.object}</div>
        <div className="mt-0.5 text-badge leading-[1.45]">
          <span className="font-semibold text-ink-2">{main}</span>
          {rest.length > 0 && (
            <span className="text-subtle">{`${main ? ' · ' : ''}${rest.join(' · ')}`}</span>
          )}
        </div>
      </div>
      <span className="mt-0.5 min-w-16 flex-none text-end text-compact font-bold text-danger tnum">
        {quantity}
      </span>
      {row.value !== null && row.value > 0 ? (
        canWrite ? (
          <button
            type="button"
            onClick={() => onOpen('value')}
            title={t('finance.writeOffs.editValueTitle')}
            className="relative mt-0.5 min-w-[84px] flex-none text-end text-body font-bold text-ink tnum hover:underline"
          >
            {formatMoney(row.value)}
          </button>
        ) : (
          <span className="mt-0.5 min-w-[84px] flex-none text-end text-body font-bold text-ink tnum">
            {formatMoney(row.value)}
          </span>
        )
      ) : canWrite && !row.isValueHidden ? (
        <button
          type="button"
          onClick={() => onOpen('value')}
          title={t('finance.writeOffs.addValueTitle')}
          className="relative flex-none rounded-[7px] border border-dashed border-disabled bg-surface px-[10px] py-[3px] text-[11px] font-semibold text-muted hover:brightness-[0.955]"
        >
          {t('finance.writeOffs.addValue')}
        </button>
      ) : (
        <span className="mt-0.5 min-w-[84px] flex-none text-end text-label text-disabled">—</span>
      )}
      {row.unpriced && (
        <span className="mt-0.5 flex-none text-caption font-semibold text-warning">
          {t('finance.writeOffs.unpriced')}
        </span>
      )}
      {canSettle && row.canDelete && (
        <button
          type="button"
          onClick={() => onOpen('delete')}
          title={t('finance.writeOffs.deleteHint')}
          aria-label={t('finance.writeOffs.deleteOf', { object: row.object })}
          className="relative flex size-6 flex-none items-center justify-center rounded-[7px] border border-danger-border bg-surface hover:bg-danger-tint pointer-coarse:size-11"
        >
          <X aria-hidden className="size-3 text-danger" />
        </button>
      )}
    </div>
  );
}
