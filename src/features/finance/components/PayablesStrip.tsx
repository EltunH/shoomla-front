import type { ParseKeys, TFunction } from 'i18next';
import { AlarmClock, AlertCircle, List } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { formatMoney } from '@/shared/lib/format';
import { ComingSoon, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { usePayablesQuery, usePayablesSummaryQuery } from '../api/useFinanceQueries';
import type { Payable } from '../types';

type PayablesStripProps = {
  farmId: string | null;
  /** «Ödə» on each payee (`xd.cw`, P:1734). */
  canPay: boolean;
};

/**
 * «Veriləcəklər» (P:1723-1771): the biggest unpaid balances per payee, the rest as one button and a searchable full list.
 * Totals, order, the rest figure and the late days are the backend's (AN-96). Hidden while nothing is owed.
 */
export function PayablesStrip({ farmId, canPay }: PayablesStripProps) {
  const { t } = useTranslation();
  const summary = usePayablesSummaryQuery(farmId);
  const [isAllOpen, setIsAllOpen] = useState(false);
  if (summary.isError) {
    return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  }
  if (!summary.data || summary.data.top.length === 0) return null;
  const { total, top, rest } = summary.data;
  const scope = farmId ? null : t('finance.payables.allFarms');

  return (
    <div className="rounded-card border border-danger-border bg-surface px-[18px] py-[14px]">
      <div className="mb-[10px] flex flex-wrap items-center gap-[10px]">
        <AlertCircle aria-hidden className="size-4 flex-none text-danger" />
        <div className="min-w-[220px] flex-1">
          <h2 className="text-input font-semibold text-ink">{t('finance.payables.title')}</h2>
          <div className="mt-[2px] text-badge text-subtle">
            {t('finance.payables.sub', { scope: scope ?? t('finance.payables.thisFarm') })}{' '}
            <b className="text-danger-strong tnum">{formatMoney(total)}</b>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {top.map((row) => (
          <PayableChip key={`${row.payeeId}-${row.farmId}`} row={row} canPay={canPay} />
        ))}
        {rest.count > 0 && (
          <button
            type="button"
            onClick={() => setIsAllOpen(true)}
            className="inline-flex items-center gap-[7px] rounded-control border border-dashed border-danger-input bg-surface px-[14px] py-[6px] text-label font-bold text-danger-strong hover:bg-danger-tint"
          >
            <List aria-hidden className="size-[13px]" />
            {t('finance.payables.more', { count: rest.count, amount: formatMoney(rest.amount) })}
          </button>
        )}
      </div>
      {isAllOpen && (
        <PayablesDialog
          farmId={farmId}
          total={total}
          canPay={canPay}
          onClose={() => setIsAllOpen(false)}
        />
      )}
    </div>
  );
}

const PAYEE_TYPES: Record<Payable['payeeType'], ParseKeys> = {
  SUPPLIER: 'finance.payables.types.SUPPLIER',
  LANDOWNER: 'finance.payables.types.LANDOWNER',
  CUSTOMER: 'finance.payables.types.CUSTOMER',
  WAGE: 'finance.payables.types.WAGE',
  EMPLOYEE: 'finance.payables.types.EMPLOYEE',
};

/** Payee type, plus the farm in «Bütün bağlar» (P:9148). */
function typeLabel(row: Payable, t: TFunction) {
  const type = t(PAYEE_TYPES[row.payeeType]);
  return row.farmName ? `${type} · ${row.farmName}` : type;
}

function LateBadge({ days }: { days: number }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-[3px] rounded-[6px] border border-danger-border bg-danger-tint px-[7px] py-[2px] text-[10px] font-bold text-danger-strong">
      <AlarmClock aria-hidden className="size-[10px]" />
      {t('finance.payables.late', { count: days })}
    </span>
  );
}

/** «Ödə» opens the payment modal of phase 17i: shown «tezliklə» until then. */
function PayButton({ className }: { className: string }) {
  const { t } = useTranslation();
  return (
    <ComingSoon>
      <button type="button" disabled className={className}>
        {t('finance.expenses.pay')}
      </button>
    </ComingSoon>
  );
}

function amountText(row: Payable, t: TFunction) {
  return row.recordCount > 1
    ? t('finance.payables.amountRecords', {
        amount: formatMoney(row.amount),
        count: row.recordCount,
      })
    : formatMoney(row.amount);
}

function PayableChip({ row, canPay }: { row: Payable; canPay: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-[9px] rounded-control border border-danger-soft bg-danger-tint py-[6px] pr-[7px] pl-3">
      <span className="text-compact font-semibold text-ink-2">{row.payeeName}</span>
      <span className="text-caption text-subtle">{typeLabel(row, t)}</span>
      <span className="text-compact font-bold text-danger-strong tnum">{amountText(row, t)}</span>
      {row.lateDays > 0 && <LateBadge days={row.lateDays} />}
      {canPay && (
        <PayButton className="rounded-[7px] bg-brand-600 px-[13px] py-[6px] text-badge font-bold text-white" />
      )}
    </div>
  );
}

/** «Veriləcəklər — tam siyahı» (P:1745-1771): every payee, searched by name on the server. */
function PayablesDialog({
  farmId,
  total,
  canPay,
  onClose,
}: {
  farmId: string | null;
  total: number;
  canPay: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim(), 300);
  const list = usePayablesQuery(farmId, q, true);
  const rows = list.data?.items ?? [];

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="listWide"
      variant="list"
      title={t('finance.payables.allTitle')}
      description={t('finance.payables.allSub', { amount: formatMoney(total) })}
    >
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label={t('finance.payables.search')}
        placeholder={t('finance.payables.search')}
        className="mb-1 w-full rounded-control border border-border bg-canvas px-3 py-[10px] text-control text-ink outline-none focus-visible:border-brand-400 pointer-coarse:text-[16px]"
      />
      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {list.isPending && <ListSkeleton rows={4} />}
      <ul>
        {rows.map((row) => (
          <li
            key={`${row.payeeId}-${row.farmId}`}
            className="flex min-h-11 flex-wrap items-center gap-[10px] border-b border-canvas py-[11px]"
          >
            <span className="min-w-[140px] flex-1 text-body font-semibold text-ink-2">
              {row.payeeName}
            </span>
            <span className="text-caption text-subtle">{typeLabel(row, t)}</span>
            <span className="text-body font-bold text-danger-strong tnum">
              {amountText(row, t)}
            </span>
            {row.lateDays > 0 && <LateBadge days={row.lateDays} />}
            {canPay && (
              <PayButton className="rounded-[7px] bg-brand-600 px-[14px] py-[7px] text-badge font-bold text-white" />
            )}
          </li>
        ))}
      </ul>
      {list.data && rows.length === 0 && (
        <p className="px-[22px] py-[26px] text-center text-body text-muted">
          {t('finance.payables.noMatch')}
        </p>
      )}
    </Modal>
  );
}
