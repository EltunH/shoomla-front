import { Truck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { z } from 'zod';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import { ErrorState, Input, ListSkeleton, Select } from '@/shared/ui';
import { SHIPMENT_PAGE } from '../api/financeApi';
import { useShipmentsQuery } from '../api/useFinanceQueries';
import { FILTER_CONTROL, percentText, signedMoney } from '../records';
import type { ShipmentRow, ShipmentStatus } from '../types';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';

const TABS = ['OPEN', 'CLOSED', 'ALL'] as const satisfies ShipmentStatus[];
const COUNT_OF = { OPEN: 'open', CLOSED: 'closed', ALL: 'all' } as const;
const TH = 'px-2 py-2 text-[11px] font-bold text-subtle uppercase';
const TD = 'px-2 py-[9px] text-compact text-ink-3 tnum';

const openShipmentSchema = z.object({
  openShipment: z.object({ id: z.string(), docNo: z.string(), product: z.string() }),
});

const netClass = (value: number | null) =>
  value === null ? 'text-subtle' : value >= 0 ? 'text-brand-700' : 'text-danger';

/**
 * V6 «Göndərmələr» (FINANCE_SPEC 2.6, P:1834-1885, logic P:12296-12371): every sale with a weight is one load with its
 * full cost, net and margin (owner 01.10, N5). Tabs, season, search and paging go to the backend (AN-112, mocked);
 * stats and counts are its figures. A row opens the sale's record (F6); its load card and closing come in 17q-2.
 */
export function ShipmentsView({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<ShipmentStatus>('OPEN');
  const [season, setSeason] = useState('');
  const [search, setSearch] = useState('');
  // The alerts' shipment row arrives with its sale (`{ openShipment }`, P:14714 `finDetail`, group BF, BF2b).
  const location = useLocation();
  const [open, setOpen] = useState<Pick<ShipmentRow, 'id' | 'docNo' | 'product'> | null>(
    () => openShipmentSchema.safeParse(location.state).data?.openShipment ?? null,
  );
  const q = useDebouncedValue(search.trim(), 300);
  const filters = { status, season, q };
  // Every filter starts again from the first page (P:12354-12361); the search once its debounced value is asked.
  const filterKey = JSON.stringify(filters);
  const [paging, setPaging] = useState({ key: filterKey, limit: SHIPMENT_PAGE });
  const limit = paging.key === filterKey ? paging.limit : SHIPMENT_PAGE;
  const shipments = useShipmentsQuery(farmId, filters, limit);
  const data = shipments.data;
  // The backend has no list yet (pending BR-61): the empty list with «—» stats (J6-1).
  const isMissing = data === null;
  const left = data ? data.stats.count - data.rows.length : 0;

  return (
    <div className="mb-4 rounded-card border border-border bg-surface px-[18px] py-4">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <Truck aria-hidden className="size-[15px] text-brand-600" />
        <h2 className="text-[14px] font-bold text-ink">{t('finance.shipments.title')}</h2>
      </div>
      {shipments.isError && (
        <ErrorState error={shipments.error} onRetry={() => void shipments.refetch()} />
      )}
      {shipments.isPending && <ListSkeleton rows={4} />}
      {(data || isMissing) && (
        <div className="mt-[10px] mb-3 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-[10px]">
          {[
            {
              label: t('finance.shipments.statCount'),
              value: data ? String(data.stats.count) : '—',
              valueClass: 'text-ink',
              sub: '',
            },
            {
              label: t('finance.shipments.statRevenue'),
              value: data ? formatMoney(data.stats.revenue) : '—',
              valueClass: 'text-ink',
              sub: '',
            },
            {
              label: t('finance.shipments.statNet'),
              value: data && data.stats.net !== null ? signedMoney(data.stats.net) : '—',
              // A dash stays green like the prototype (P:12369: the sum of no rows is 0).
              valueClass: (data?.stats.net ?? 0) >= 0 ? 'text-brand-700' : 'text-danger',
              sub:
                data && data.stats.incompleteCount > 0
                  ? t('finance.shipments.statNetSub', {
                      complete: data.stats.completeCount,
                      incomplete: data.stats.incompleteCount,
                    })
                  : '',
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-[11px] border border-divider bg-canvas px-[13px] py-[10px]"
            >
              <div className="text-badge font-semibold text-muted">{tile.label}</div>
              <div className={cn('mt-0.5 text-[19px] font-bold tnum', tile.valueClass)}>
                {tile.value}
              </div>
              <div className="mt-px text-[11px] text-muted">{tile.sub}</div>
            </div>
          ))}
        </div>
      )}
      <div className="mb-[10px] flex flex-wrap items-center gap-2">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={status === id}
            onClick={() => {
              setStatus(id);
            }}
            className={cn(
              'min-h-11 rounded-control border px-[14px] py-2 text-body font-semibold whitespace-nowrap',
              status === id
                ? 'border-ink bg-ink text-white'
                : 'border-border bg-surface text-ink-3',
            )}
          >
            {t(`finance.shipments.tabs.${id}`)}
            {data && ` · ${String(data.counts[COUNT_OF[id]])}`}
          </button>
        ))}
        <Select
          value={season}
          onChange={(event) => {
            setSeason(event.target.value);
          }}
          aria-label={t('finance.shipments.seasonLabel')}
          className={cn(FILTER_CONTROL, 'min-h-11 text-body font-semibold')}
        >
          <option value="">{t('finance.shipments.seasonAll')}</option>
          {data?.seasons.map((year) => (
            <option key={year} value={year}>
              {t('finance.shipments.season', { year })}
            </option>
          ))}
        </Select>
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
          placeholder={t('finance.shipments.search')}
          aria-label={t('finance.shipments.search')}
          className={cn(FILTER_CONTROL, 'min-h-11 min-w-[180px] flex-1')}
        />
      </div>
      {data && (
        <>
          <div
            className={cn('overflow-x-auto', shipments.isPlaceholderData && 'opacity-60')}
            aria-busy={shipments.isPlaceholderData}
          >
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr>
                  <th className={cn(TH, 'ps-0.5 text-start whitespace-nowrap')}>
                    {t('finance.shipments.colDoc')}
                  </th>
                  <th className={cn(TH, 'text-start')}>{t('finance.shipments.colParty')}</th>
                  <th className={cn(TH, 'text-start')}>{t('finance.shipments.colProduct')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.shipments.colWeight')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.shipments.colRevenue')}</th>
                  <th className={cn(TH, 'text-end')}>{t('finance.shipments.colFull')}</th>
                  <th className={cn(TH, 'pe-0.5 text-end')}>{t('finance.shipments.colNet')}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <ShipmentLine key={row.id} row={row} onOpen={() => setOpen(row)} />
                ))}
              </tbody>
            </table>
          </div>
          {data.rows.length === 0 && (
            <p className="px-0.5 py-[14px] text-compact text-muted">
              {t(
                data.seasons.length === 0
                  ? 'finance.shipments.empty'
                  : 'finance.shipments.emptyFiltered',
              )}
            </p>
          )}
          {left > 0 && (
            <div className="mt-[10px] flex justify-center">
              <button
                type="button"
                onClick={() => setPaging({ key: filterKey, limit: limit + SHIPMENT_PAGE })}
                className="min-h-11 rounded-control border border-border bg-surface px-[18px] py-[9px] text-body font-semibold text-ink-2 hover:bg-canvas"
              >
                {t('finance.shipments.more', { left })}
              </button>
            </div>
          )}
        </>
      )}
      {isMissing && (
        <p className="px-0.5 py-[14px] text-compact text-muted">{t('finance.shipments.empty')}</p>
      )}
      {open && (
        <ExpenseDetailDialog
          row={{ id: open.id, docNo: open.docNo, categoryName: open.product, farmId }}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

/** One load (P:1868-1876); the whole row opens it, the number is the keyboard's way in. */
function ShipmentLine({ row, onOpen }: { row: ShipmentRow; onOpen: () => void }) {
  const { t } = useTranslation();
  const isComplete = row.net !== null;
  const full = isComplete
    ? formatMoney(row.fullCost)
    : row.fullCost > 0
      ? t('finance.shipments.fullPartial', { amount: formatMoney(row.fullCost) })
      : '—';
  return (
    <tr
      onClick={onOpen}
      title={t(isComplete ? 'finance.shipments.rowTitle' : 'finance.shipments.rowTitleIncomplete')}
      className="cursor-pointer border-t border-canvas hover:bg-canvas"
    >
      <td className="py-[9px] pe-2 ps-0.5 text-label whitespace-nowrap text-muted tnum">
        <button type="button" aria-label={t('finance.shipments.openOf', { docNo: row.docNo })}>
          {row.docNo} · {formatDate(row.businessDate)}
          {row.closedAt !== null && ` · ${t('finance.shipments.closedSuffix')}`}
        </button>
        {row.isOverdue && (
          <span className="mt-0.5 block text-caption font-bold text-warning">
            {t('finance.shipments.overdue', { age: row.ageDays, days: row.reminderDays })}
          </span>
        )}
      </td>
      <td className="px-2 py-[9px] text-compact font-semibold text-ink">{row.partyName ?? '—'}</td>
      <td className="px-2 py-[9px] text-compact text-ink-3">{row.product}</td>
      {/* `qtyKgStr` (P:12512): tons from 1 000 kq (owner OQ-15). */}
      <td className={cn(TD, 'text-end whitespace-nowrap')}>
        {formatWeight(row.quantityGram, { exactKg: true })}
      </td>
      <td className={cn(TD, 'text-end whitespace-nowrap')}>{formatMoney(row.revenue)}</td>
      <td className={cn(TD, 'text-end font-semibold whitespace-nowrap text-warning')}>{full}</td>
      <td className="py-[9px] pe-0.5 ps-2 text-end whitespace-nowrap tnum">
        <span className={cn('block text-compact font-bold', netClass(row.net))}>
          {row.net === null ? '—' : signedMoney(row.net)}
        </span>
        <span className="block text-caption font-semibold text-subtle">
          {row.marginPercent === null
            ? t('finance.shipments.incomplete')
            : t('finance.shipments.margin', {
                percent: percentText(row.marginPercent),
              })}
        </span>
      </td>
    </tr>
  );
}
