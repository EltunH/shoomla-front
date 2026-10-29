import { Eye, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Badge, ComingSoon, ErrorState, ListSkeleton } from '@/shared/ui';
import { EVENT_PAGE_SIZE, useEventListQuery } from '../api/useFinanceQueries';
import { eventStatusView } from '../eventStatus';
import type { EventFilters, FinanceEvent } from '../types';

/** First rows of a group, then «Daha 25 göstər» (QS-064, P:9039-9040). */
const FIRST_ROWS = 10;

const thClasses =
  'px-2 py-[9px] text-caption font-bold tracking-[0.06em] whitespace-nowrap text-subtle uppercase';

type EventGroupProps = {
  farmId: string | null;
  filters: EventFilters;
  /** Group title; the open group adds its row count. */
  title: (total: number) => string;
  /** The backend's group total (AN-95), formatted by the caller's tone. */
  total: number | undefined;
  /** «Ödə» on the rows (writers, open group only). */
  canPay: boolean;
  /** «Ləğv et» on the rows (writers). */
  canVoid: boolean;
  /** The open group is hidden while it has no rows (P:9029). */
  hideWhenEmpty?: boolean;
};

/**
 * One group card of the Məsrəf tab (P:1793-1830): title and total, a table that scrolls sideways with its scrollbar on
 * top (`scaleY(-1)`, P:1798), rows from `GET /v1/finance/events` paged on demand.
 */
export function EventGroup({
  farmId,
  filters,
  title,
  total,
  canPay,
  canVoid,
  hideWhenEmpty = false,
}: EventGroupProps) {
  const { t } = useTranslation();
  const list = useEventListQuery(farmId, filters);
  // New filters start again at the first rows, without remounting (the old rows stay until the new answer).
  const filtersKey = JSON.stringify(filters);
  const [view, setView] = useState({ filtersKey, shown: FIRST_ROWS });
  const shown = view.filtersKey === filtersKey ? view.shown : FIRST_ROWS;
  const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
  const count = list.data?.pages[0]?.meta.total ?? 0;
  if (list.isError) {
    return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  }
  if (list.isPending) return <ListSkeleton rows={3} />;
  if (hideWhenEmpty && count === 0) return null;

  const left = count - Math.min(shown, count);
  const showMore = () => {
    const next = shown + EVENT_PAGE_SIZE;
    setView({ filtersKey, shown: next });
    if (rows.length < next && list.hasNextPage) void list.fetchNextPage();
  };

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-divider px-5 py-[13px]">
        <h2 className="text-input font-semibold text-ink">{title(count)}</h2>
        {total !== undefined && (
          <span className="text-input font-bold text-caution tnum">{formatMoney(total)}</span>
        )}
      </div>
      <div className="-scale-y-100 overflow-x-auto">
        {/* Below 820px the prototype turns every table into a nowrap block (P:63): columns size to their content. */}
        <table className="w-full min-w-[900px] -scale-y-100 table-fixed border-collapse max-[820px]:min-w-0 max-[820px]:table-auto max-[820px]:whitespace-nowrap">
          <thead className="bg-canvas">
            <tr>
              <th scope="col" className={cn(thClasses, 'pl-5 text-left')}>
                {t('finance.expenses.columns.party')}
              </th>
              <th scope="col" className={cn(thClasses, 'text-left')}>
                {t('finance.expenses.columns.date')}
              </th>
              <th scope="col" className={cn(thClasses, 'text-left')}>
                {t('finance.expenses.columns.category')}
              </th>
              <th scope="col" className={cn(thClasses, 'text-left')}>
                {t('finance.expenses.columns.description')}
              </th>
              <th scope="col" className={cn(thClasses, 'text-center')}>
                {t('finance.expenses.columns.status')}
              </th>
              <th scope="col" className={cn(thClasses, 'text-center')}>
                {t('finance.expenses.columns.amount')}
              </th>
              <th
                scope="col"
                className={cn(
                  thClasses,
                  'sticky right-0 bg-canvas pr-4 text-right max-[820px]:static',
                )}
              >
                {t('finance.expenses.columns.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((event) => (
              <EventRow key={event.id} event={event} canPay={canPay} canVoid={canVoid} />
            ))}
            {count === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-4 text-center text-body text-muted">
                  {t('finance.expenses.noMatch')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {left > 0 && (
        <div className="flex justify-center border-t border-divider px-5 py-[10px]">
          <button
            type="button"
            onClick={showMore}
            disabled={list.isFetchingNextPage}
            className="min-h-11 rounded-control border border-border bg-surface px-4 text-compact font-semibold text-ink-2 hover:bg-canvas"
          >
            {t('finance.expenses.more', { count: Math.min(EVENT_PAGE_SIZE, left), left })}
          </button>
        </div>
      )}
    </section>
  );
}

const cellText = 'overflow-hidden text-ellipsis whitespace-nowrap';
const iconButton = 'inline-flex size-8 flex-none items-center justify-center rounded-[7px] border';

function EventRow({
  event,
  canPay,
  canVoid,
}: {
  event: FinanceEvent;
  canPay: boolean;
  canVoid: boolean;
}) {
  const { t } = useTranslation();
  const status = eventStatusView(event);
  const isVoid = event.status === 'VOID';
  const isPartial = event.paymentState === 'PARTIAL' && !isVoid;
  const strike = isVoid && 'line-through opacity-55';
  const party = [event.partyName, event.docNo].filter(Boolean).join(' · ');
  // Backend text plus the prototype's payment note (P:9013): settled by a payment, or the open rest shown.
  const description = [
    event.description,
    event.note,
    event.payment === 'OWED' && event.paymentState === 'PAID' && t('finance.expenses.settled'),
    isPartial && t('finance.expenses.partialNote', { amount: formatMoney(event.amount) }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <tr className="border-t border-canvas hover:bg-canvas">
      <td className={cn('py-[10px] pr-2 pl-5', strike)}>
        <span title={party} className={cn('block text-body font-medium text-ink-2', cellText)}>
          {party}
        </span>
      </td>
      <td className={cn('px-2 py-[10px] text-label whitespace-nowrap text-muted tnum', strike)}>
        {formatDate(event.businessDate)}
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span className={cn('block text-label text-muted', cellText)}>
          {event.categoryName ?? '—'}
        </span>
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span title={description} className={cn('block text-label text-muted', cellText)}>
          {description}
        </span>
      </td>
      <td className={cn('px-2 py-[10px] text-center', strike)}>
        <Badge tone={status.tone}>{t(status.key)}</Badge>
      </td>
      <td
        className={cn(
          'px-2 py-[10px] text-center text-body font-semibold whitespace-nowrap text-ink tnum',
          strike,
        )}
      >
        {formatMoney(isPartial ? (event.openAmount ?? 0) : event.amount)}
      </td>
      <td className="sticky right-0 border-l border-divider bg-surface py-2 pr-4 pl-2 max-[820px]:static">
        {/* «Ödə», «Ətraflı bax», «Ləğv et» open forms of phases 17f-17i: shown «tezliklə» until then. */}
        <div className="flex items-center justify-end gap-[6px]">
          <span className="inline-flex w-[58px] flex-none justify-end">
            {canPay && (
              <ComingSoon>
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center rounded-[7px] border border-brand-200 bg-brand-50 px-[11px] py-1 text-badge font-bold text-brand-700"
                >
                  {t('finance.expenses.pay')}
                </button>
              </ComingSoon>
            )}
          </span>
          <ComingSoon>
            <button
              type="button"
              disabled
              aria-label={t('finance.expenses.view', { docNo: event.docNo })}
              className={cn(iconButton, 'border-view-border bg-selected text-view')}
            >
              <Eye aria-hidden className="size-[13px]" />
            </button>
          </ComingSoon>
          {canVoid && !isVoid && (
            <ComingSoon>
              <button
                type="button"
                disabled
                aria-label={t('finance.expenses.void', { docNo: event.docNo })}
                className={cn(iconButton, 'border-danger-border bg-surface text-danger')}
              >
                <X aria-hidden className="size-[13px]" />
              </button>
            </ComingSoon>
          )}
        </div>
      </td>
    </tr>
  );
}
