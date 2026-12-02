import { Info } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { z } from 'zod';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import { ErrorState, Input, ListSkeleton } from '@/shared/ui';
import { useStorageLotsQuery } from '../api/useFinanceQueries';
import { lotLocationText, perKgText } from '../records';
import type { StorageLotRow, StorageLotStatus } from '../types';
import { StorageLotDialog } from './StorageLotDialog';

const CHIPS = [null, 'OPEN', 'CLOSED'] as const satisfies (StorageLotStatus | null)[];
const openLotSchema = z.object({
  openLot: z.object({
    id: z.string(),
    docNo: z.string(),
    product: z.string(),
    status: z.enum(['OPEN', 'CLOSED']),
    farmId: z.string(),
    isPurchase: z.boolean(),
  }),
});
const TH =
  'px-2 py-[10px] text-caption font-bold tracking-[0.06em] whitespace-nowrap text-subtle uppercase';
const TD = 'px-2 py-[11px]';

/**
 * V7 «Saxlama lotları» (FINANCE_SPEC 2.7, P:1887-1938, logic P:12219-12235): batches kept without a sale - their
 * remainder, full cost, cost per kq and age are the backend's. Purchase lots `GET /v1/finance/lots`, own-harvest lots
 * the pending route (owner Q567 a, BR-59), one table by date; a row opens the lot card (17r-1).
 */
export function StorageLotsView({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<StorageLotStatus | null>(null);
  const [search, setSearch] = useState('');
  // The alerts' lot rows arrive with their lot (`{ openLot }`, P:14716-14721 `goL`, group BF, BF2b).
  const location = useLocation();
  const [open, setOpen] = useState<Parameters<typeof StorageLotDialog>[0]['row'] | null>(
    () => openLotSchema.safeParse(location.state).data?.openLot ?? null,
  );
  const q = useDebouncedValue(search.trim(), 300);
  const lots = useStorageLotsQuery(farmId, { status, q });
  const data = lots.data;

  return (
    <div className="flex flex-col gap-[14px]">
      <div className="flex flex-col gap-[10px] rounded-card-sm border border-border bg-surface px-[14px] py-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('finance.lots.search')}
            aria-label={t('finance.lots.search')}
            className="min-h-0 w-auto min-w-[190px] flex-[2] rounded-control px-[11px] py-2 text-compact text-ink"
          />
          {CHIPS.map((id) => {
            // The prototype's «Hamısı» is the empty filter; a picked chip clicked again goes back to it (P:12235).
            const isOn = status === id;
            return (
              <button
                key={id ?? 'all'}
                type="button"
                aria-pressed={isOn}
                onClick={() => setStatus(isOn ? null : id)}
                className={cn(
                  'rounded-full border px-3 py-[5px] text-badge font-bold pointer-coarse:min-h-11',
                  isOn
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-border bg-surface text-muted',
                )}
              >
                {t(id ? `finance.lots.status.${id}` : 'finance.lots.all')}
              </button>
            );
          })}
          {data && (
            <span className="ms-auto text-badge font-semibold text-subtle tnum">
              {/* The pending own-lot read's count over every lot (BR-59); «—» without it. */}
              {data.counts
                ? t('finance.lots.count', { count: data.counts.all, open: data.counts.open })
                : '—'}
            </span>
          )}
        </div>
        <p className="flex items-start gap-2 rounded-callout border border-info-border bg-info-tint px-[13px] py-[10px] text-label leading-[1.55] text-info">
          <Info aria-hidden className="mt-0.5 size-[14px] flex-none" />
          <span>{t('finance.lots.note')}</span>
        </p>
      </div>
      {lots.isError && <ErrorState error={lots.error} onRetry={lots.refetch} />}
      {lots.isPending && <ListSkeleton rows={4} />}
      {data?.rows.length === 0 && (
        <p className="rounded-card-sm bg-canvas p-4 text-compact leading-[1.6] text-muted">
          {t(
            (data.counts ? data.counts.all > 0 : status !== null || q !== '')
              ? 'finance.lots.emptyFiltered'
              : 'finance.lots.empty',
          )}
        </p>
      )}
      {data && data.rows.length > 0 && (
        <section className="overflow-hidden rounded-card border border-border bg-surface">
          <div
            className={cn('overflow-x-auto', lots.isPlaceholderData && 'opacity-60')}
            aria-busy={lots.isPlaceholderData}
          >
            <table className="w-full min-w-[900px] border-collapse text-compact tnum">
              <thead>
                <tr className="border-b border-border">
                  <th className={cn(TH, 'ps-5 text-start')}>{t('finance.lots.colDoc')}</th>
                  <th className={cn(TH, 'text-start')}>{t('finance.lots.colDate')}</th>
                  <th className={cn(TH, 'text-start')}>{t('finance.lots.colProduct')}</th>
                  <th className={cn(TH, 'text-start')}>{t('finance.lots.colPlace')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.lots.colInitial')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.lots.colLeft')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.lots.colFull')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.lots.colPerKg')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.lots.colAge')}</th>
                  <th className={cn(TH, 'pe-5 text-center')}>{t('finance.lots.colStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <LotLine key={row.id} row={row} onOpen={() => setOpen(row)} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {open && <StorageLotDialog row={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** One lot (P:1919-1930); the whole row opens the card, the number is the keyboard's way in. */
function LotLine({ row, onOpen }: { row: StorageLotRow; onOpen: () => void }) {
  const { t } = useTranslation();
  const isClosed = row.status === 'CLOSED';
  return (
    <tr
      onClick={onOpen}
      title={t('finance.lots.rowTitle')}
      className="cursor-pointer border-b border-divider hover:bg-canvas"
    >
      <td className={cn(TD, 'ps-5 font-bold whitespace-nowrap text-ink')}>
        <span className="inline-flex items-center gap-1.5">
          <button type="button" aria-label={t('finance.lots.openOf', { docNo: row.docNo })}>
            {row.docNo}
          </button>
          {row.isPurchase && (
            <span className="rounded-[5px] bg-purchase-soft px-[7px] py-px text-[10px] font-bold text-purchase">
              {t('finance.lots.purchase')}
            </span>
          )}
        </span>
      </td>
      <td className={cn(TD, 'whitespace-nowrap text-ink-3')}>{formatDate(row.businessDate)}</td>
      <td className={cn(TD, 'font-semibold text-ink')}>
        {row.product} <span className="font-medium text-muted">— {row.varieties.join(' + ')}</span>
      </td>
      <td className={cn(TD, 'text-ink-3')}>{lotLocationText(t, row.location)}</td>
      <td className={cn(TD, 'text-end whitespace-nowrap text-ink-3')}>
        {/* `qtyKgStr` (P:12396): tons from 1 000 kq (owner OQ-15), two kq decimals below. */}
        {row.quantityGram === null ? '—' : formatWeight(row.quantityGram, { exactKg: true })}
      </td>
      <td className={cn(TD, 'text-end font-bold whitespace-nowrap text-ink')}>
        {/* A sale may take any kq: the rest keeps its decimals (`qtyKgStr`, P:12396). */}
        {row.remainingGram === null
          ? '—'
          : formatWeight(Math.max(0, row.remainingGram), { exactKg: true })}
      </td>
      <td className={cn(TD, 'text-end font-bold whitespace-nowrap text-warning')}>
        {row.fullCost === null
          ? '—'
          : row.isComplete
            ? formatMoney(row.fullCost)
            : row.fullCost > 0
              ? t('finance.shipments.fullPartial', { amount: formatMoney(row.fullCost) })
              : '—'}
      </td>
      <td className={cn(TD, 'text-end whitespace-nowrap text-ink-3')}>
        {perKgText(row.costPerKgE4)}
      </td>
      <td className={cn(TD, 'text-end whitespace-nowrap')}>
        <span className={cn('text-label font-bold', row.isOverdue ? 'text-warning' : 'text-muted')}>
          {isClosed || row.ageDays === null ? '—' : t('finance.lots.age', { count: row.ageDays })}
        </span>
      </td>
      <td className={cn(TD, 'pe-5 text-center')}>
        <span
          className={cn(
            'inline-block rounded-[6px] px-[10px] py-0.5 text-caption font-bold',
            isClosed ? 'bg-divider text-ink-3' : 'bg-brand-100 text-brand-700',
          )}
        >
          {t(isClosed ? 'finance.lots.closed' : 'finance.lots.open')}
        </span>
      </td>
    </tr>
  );
}
