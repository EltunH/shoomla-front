import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import { Badge, ErrorState, Input, ListSkeleton, Select } from '@/shared/ui';
import { LONG_LIST_FIRST, EXPENSE_MORE } from '../api/financeApi';
import { useIncomeSummaryQuery, useSalesQuery } from '../api/useFinanceQueries';
import {
  EMPTY_SALE_FILTERS,
  FILTER_CONTROL,
  formerNamesText,
  isPendingGone,
  RECORD_TH,
} from '../records';
import type { SaleFilters, SaleRow, SaleSort, SaleSortKey } from '../types';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { ExpenseRowActions } from './ExpenseTable';
import {
  ChannelsCard,
  OtherIncomeCard,
  ProductBalanceCard,
  SalesSummaryCard,
  SeasonSales,
} from './IncomeCards';
import { VoidExpenseDialog } from './VoidExpenseDialog';

/** Heads in prototype order with their widths (P:8935-8937); the rest of the row goes to «Məhsul». */
const HEADS = [
  { key: 'party', label: 'finance.income.colParty', className: 'w-[190px] ps-5' },
  { key: 'date', label: 'finance.expenses.colDate', className: 'w-[92px]' },
  { key: 'product', label: 'finance.income.colProduct', className: '' },
  { key: 'qty', label: 'finance.income.colQty', className: 'w-[90px]' },
  { key: 'price', label: 'finance.income.colPrice', className: 'w-[92px]' },
  { key: 'channel', label: 'finance.income.colChannel', className: 'w-[116px]' },
  { key: 'pay', label: 'finance.income.colPay', className: 'w-[108px] text-center' },
  { key: 'amount', label: 'finance.expenses.colAmount', className: 'w-[108px] text-center' },
] as const satisfies { key: SaleSortKey; label: string; className: string }[];
const PAY_TONE = { PAID: 'success', OWED: 'danger', RETRO: 'neutral' } as const;

/**
 * «Gəlir» (FINANCE_SPEC 2.1, P:1400-1519): sales summary, Yerli / İxrac cards, other income, product balance and the
 * sales list with its filters and sortable heads, all answered by the backend (Q50, AN-93, AN-100).
 */
export function IncomeView({
  farmId,
  onOpenWriteOffs,
}: {
  farmId: string | null;
  onOpenWriteOffs: () => void;
}) {
  const { t } = useTranslation();
  const summary = useIncomeSummaryQuery(farmId);
  const [filters, setFilters] = useState<SaleFilters>(EMPTY_SALE_FILTERS);
  const [sort, setSort] = useState<SaleSort>(null);
  const [limit, setLimit] = useState(LONG_LIST_FIRST);
  const [open, setOpen] = useState<SaleRow | null>(null);
  const [voiding, setVoiding] = useState<SaleRow | null>(null);
  // Text and dates are asked once the typing stops (a date input fires on every partial year).
  const q = useDebouncedValue(filters.q.trim(), 300);
  const from = useDebouncedValue(filters.from, 300);
  const to = useDebouncedValue(filters.to, 300);
  const sales = useSalesQuery(farmId, { ...filters, q, from, to }, sort, limit);
  const data = sales.data;
  const left = data ? data.total - data.items.length : 0;
  const isOn = Object.values(filters).some((value) => value !== '' && value !== null);

  const change = (patch: Partial<SaleFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setLimit(LONG_LIST_FIRST);
  };
  // `sortBy`: a head starts ascending and flips on the next click (P:8892).
  const sortBy = (key: SaleSortKey) =>
    setSort((current) => ({
      key,
      order: current?.key === key && current.order === 'asc' ? 'desc' : 'asc',
    }));
  const ariaSort = (key: SaleSortKey) =>
    sort?.key !== key ? 'none' : sort.order === 'asc' ? 'ascending' : 'descending';

  return (
    <div>
      {/* The farm totals are a pending read (BR-64, AN-100): its 404 / 422 is «—», not an error box. */}
      <SalesSummaryCard
        summary={summary.data}
        isError={summary.isError && !isPendingGone(summary.error)}
        error={summary.error}
        onRetry={() => void summary.refetch()}
        onOpenWriteOffs={onOpenWriteOffs}
      >
        <SeasonSales farmId={farmId} />
      </SalesSummaryCard>
      <ChannelsCard summary={summary.data} />
      <OtherIncomeCard farmId={farmId} />
      <ProductBalanceCard farmId={farmId} />
      <div className="mb-[14px] rounded-card border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="text"
            value={filters.q}
            onChange={(event) => change({ q: event.target.value })}
            aria-label={t('finance.income.searchLabel')}
            placeholder={t('finance.income.search')}
            className={cn(FILTER_CONTROL, 'min-w-[190px] flex-[2]')}
          />
          <Select
            value={filters.channel ?? ''}
            onChange={(event) => {
              const { value } = event.target;
              change({ channel: value === 'LOCAL' || value === 'EXPORT' ? value : null });
            }}
            aria-label={t('finance.income.channelLabel')}
            className={cn(FILTER_CONTROL, 'min-w-[120px] flex-1')}
          >
            <option value="">{t('finance.income.channelAll')}</option>
            <option value="LOCAL">{t('finance.income.channel.LOCAL')}</option>
            <option value="EXPORT">{t('finance.income.channel.EXPORT')}</option>
          </Select>
          <Select
            value={filters.payment ?? ''}
            onChange={(event) => {
              const { value } = event.target;
              change({
                payment: value === 'PAID' || value === 'OWED' || value === 'RETRO' ? value : null,
              });
            }}
            aria-label={t('finance.income.paymentLabel')}
            className={cn(FILTER_CONTROL, 'min-w-[120px] flex-1')}
          >
            <option value="">{t('finance.income.paymentAll')}</option>
            <option value="PAID">{t('finance.income.pay.PAID')}</option>
            <option value="OWED">{t('finance.income.pay.OWED')}</option>
            <option value="RETRO">{t('finance.income.pay.RETRO')}</option>
          </Select>
          <Select
            value={filters.status ?? ''}
            onChange={(event) => {
              const { value } = event.target;
              change({ status: value === 'CONFIRMED' || value === 'VOID' ? value : null });
            }}
            aria-label={t('finance.expenses.stateLabel')}
            className={cn(FILTER_CONTROL, 'min-w-[120px] flex-1')}
          >
            <option value="">{t('finance.expenses.stateAll')}</option>
            <option value="CONFIRMED">{t('finance.income.status.CONFIRMED')}</option>
            <option value="VOID">{t('finance.income.status.VOID')}</option>
          </Select>
          <Input
            type="date"
            value={filters.from}
            onChange={(event) => change({ from: event.target.value })}
            title={t('finance.expenses.from')}
            aria-label={t('finance.expenses.from')}
            className={FILTER_CONTROL}
          />
          <span aria-hidden className="flex-none text-label text-muted">
            —
          </span>
          <Input
            type="date"
            value={filters.to}
            onChange={(event) => change({ to: event.target.value })}
            title={t('finance.expenses.to')}
            aria-label={t('finance.expenses.to')}
            className={FILTER_CONTROL}
          />
          {isOn && (
            <>
              <span className="flex-none rounded-chip border border-brand-100 bg-brand-50 px-[10px] py-1.5 text-badge font-bold text-brand-700 tnum">
                {t('finance.income.results', {
                  shown: data?.matchedTotal ?? '—',
                  all: data?.scopeTotal ?? '—',
                })}
              </span>
              <button
                type="button"
                onClick={() => change(EMPTY_SALE_FILTERS)}
                className="flex-none rounded-control border border-border bg-surface px-3 py-[7px] text-label font-semibold text-ink-3 hover:bg-canvas pointer-coarse:min-h-11"
              >
                {t('finance.expenses.clear')}
              </button>
            </>
          )}
        </div>
      </div>
      {sales.isError && <ErrorState error={sales.error} onRetry={() => void sales.refetch()} />}
      {sales.isPending && <ListSkeleton rows={6} />}
      {data && (
        <section className="overflow-hidden rounded-card border border-border bg-surface">
          <div
            className={cn('overflow-x-auto', sales.isPlaceholderData && 'opacity-60')}
            aria-busy={sales.isPlaceholderData}
          >
            {/* Under 820px the prototype's tables size their columns by content on one line (`main table`, P:63). */}
            <table className="w-full min-w-[1000px] table-fixed border-collapse max-md:table-auto max-md:whitespace-nowrap">
              <thead>
                <tr className="bg-canvas">
                  {HEADS.map((head) => (
                    <th
                      key={head.key}
                      aria-sort={ariaSort(head.key)}
                      className={cn(RECORD_TH, head.className)}
                    >
                      <button
                        type="button"
                        onClick={() => sortBy(head.key)}
                        className="font-[inherit] tracking-[inherit] uppercase"
                      >
                        {t(head.label)}
                        {sort?.key === head.key && (sort.order === 'asc' ? ' ↑' : ' ↓')}
                      </button>
                    </th>
                  ))}
                  <th className={cn(RECORD_TH, 'sticky end-0 w-[96px] bg-canvas pe-4 text-end')}>
                    {t('finance.expenses.colActions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <SaleLine
                    key={row.id}
                    row={row}
                    onOpen={() => setOpen(row)}
                    onVoid={() => setVoiding(row)}
                  />
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="px-5 py-[18px] text-compact text-muted">
                {t('finance.expenses.empty')}
              </p>
            )}
          </div>
          {left > 0 && (
            <div className="flex justify-center border-t border-divider px-5 py-[10px]">
              <button
                type="button"
                onClick={() => setLimit((current) => current + EXPENSE_MORE)}
                className="min-h-11 rounded-control border border-border bg-surface px-4 text-compact font-semibold text-ink-2 hover:bg-canvas"
              >
                {t('finance.expenses.more', { count: Math.min(EXPENSE_MORE, left), left })}
              </button>
            </div>
          )}
        </section>
      )}
      {open && <ExpenseDetailDialog row={open} onClose={() => setOpen(null)} />}
      {voiding && (
        <VoidExpenseDialog
          row={voiding}
          covered={voiding.covered}
          onClose={() => setVoiding(null)}
        />
      )}
    </div>
  );
}

function SaleLine({
  row,
  onOpen,
  onVoid,
}: {
  row: SaleRow;
  onOpen: () => void;
  onVoid: () => void;
}) {
  const { t } = useTranslation();
  const strike = row.state === 'VOID' && 'line-through opacity-55';
  // `lot` of the prototype's row (P:8115): number, day and note under the product.
  const lot = [
    row.docNo,
    formatDate(row.businessDate),
    row.note,
    formerNamesText(t, row.formerNames),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <tr className="border-t border-divider hover:bg-canvas">
      <td className={cn('py-[10px] pe-2 ps-5', strike)}>
        <span
          className="block truncate text-body font-medium text-ink-2"
          title={row.partyName ?? undefined}
        >
          {row.partyName ?? '—'}
        </span>
        <span className="block text-caption text-subtle tnum">{row.docNo ?? '—'}</span>
      </td>
      <td className={cn('px-2 py-[10px] text-label whitespace-nowrap text-muted tnum', strike)}>
        {formatDate(row.businessDate)}
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span
          className="block truncate text-compact font-medium text-ink-2"
          title={row.product ?? undefined}
        >
          {row.product}
        </span>
        <span className="block truncate text-caption text-subtle tnum">{lot}</span>
      </td>
      <td className={cn('px-2 py-[10px] text-compact whitespace-nowrap text-ink-3 tnum', strike)}>
        {/* `qtyKgStr` (P:8224, P:1543): tons from 1 000 kq (owner OQ-15), two kq decimals below. */}
        {row.quantityGram === null ? '—' : formatWeight(row.quantityGram, { exactKg: true })}
      </td>
      <td className={cn('px-2 py-[10px] text-compact whitespace-nowrap text-ink-3 tnum', strike)}>
        {row.unitPrice === null
          ? '—'
          : t('finance.income.perKg', { price: formatMoney(row.unitPrice) })}
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span
          className={cn(
            'inline-block rounded-md px-[9px] py-0.5 text-[11px] font-semibold',
            row.isExport ? 'bg-export-soft text-export' : 'bg-divider text-ink-3',
          )}
        >
          {t(`finance.income.channel.${row.isExport ? 'EXPORT' : 'LOCAL'}`)}
        </span>
      </td>
      <td className={cn('px-2 py-[10px] text-center', strike)}>
        <Badge tone={PAY_TONE[row.payment]}>{t(`finance.income.pay.${row.payment}`)}</Badge>
      </td>
      <td
        className={cn(
          'px-2 py-[10px] text-center text-body font-semibold whitespace-nowrap text-ink tnum',
          strike,
        )}
      >
        {formatMoney(row.amount)}
      </td>
      <ExpenseRowActions
        row={row}
        canPay={false}
        hasPayColumn={false}
        onOpen={onOpen}
        onVoid={onVoid}
      />
    </tr>
  );
}
