import { AlertCircle, List } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, InfoTip, Input, ListSkeleton, Modal } from '@/shared/ui';
import { useBalancesQuery } from '../api/useFinanceQueries';
import type { BalanceRow } from '../types';
import { LateChip, PayButton } from './BalanceBits';

/** The strip shows the five biggest debts; the rest open in the full list (B5 Plan B, P:9152-9157). */
const STRIP_LIMIT = 5;

/**
 * «Veriləcəklər» (FINANCE_SPEC 2.2 item 3, P:1723-1773): what the farm owes, by party, biggest first, with «Ödə»;
 * shown only with debts. The rows are the payable side read once (BW8j2); the total and the «+N tərəf · X» line are not
 * in the backend (owner Q555 a, BR-62): «—», and «hamısına bax» opens the full list when rows were left out.
 */
export function PayablesStrip({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const [isAllOpen, setIsAllOpen] = useState(false);
  const top = useBalancesQuery(farmId, { side: 'PAYABLE', sort: 'amount', limit: STRIP_LIMIT });
  const data = top.data;
  // A failed read is said, not hidden: the strip is what the farm owes.
  if (top.isError) {
    return (
      <section className="rounded-card border border-danger-border bg-surface">
        <ErrorState error={top.error} onRetry={() => void top.refetch()} />
      </section>
    );
  }
  if (!data || data.items.length === 0) return null;
  const scope = farmId
    ? (farms.find((farm) => farm.id === farmId)?.name ?? '')
    : t('finance.expenses.allFarmsLower');

  return (
    <section className="rounded-card border border-danger-border bg-surface px-[18px] py-[14px]">
      <div className="mb-[10px] flex flex-wrap items-center gap-[10px]">
        <AlertCircle aria-hidden className="size-4 flex-none text-danger" />
        <div className="min-w-[220px] flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="text-input font-semibold text-ink">
              {t('finance.expenses.debtsTitle')}
            </h2>
            <InfoTip>{t('finance.expenses.debtsTip', { scope })}</InfoTip>
          </div>
          <p className="mt-0.5 text-badge text-subtle">
            {t('finance.expenses.debtsTotal')} <b className="text-danger-strong tnum">—</b>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {data.items.map((row) => (
          <div
            key={`${row.partyId}-${row.farmId}`}
            // Wraps only when it would overflow a phone screen.
            className="flex max-w-full flex-wrap items-center gap-[9px] rounded-control border border-danger-soft bg-danger-wash py-1.5 pe-[7px] ps-3"
          >
            <DebtParts row={row} farmId={farmId} size="strip" />
            <PayButton look="strip" payee={payeeOf(row)} />
          </div>
        ))}
        {data.more && (
          <button
            type="button"
            onClick={() => setIsAllOpen(true)}
            className="inline-flex items-center gap-[7px] rounded-control border border-dashed border-danger-input bg-surface px-[14px] py-1.5 text-label font-bold text-danger-strong"
          >
            <List aria-hidden className="size-[13px]" />
            {t('finance.expenses.debtsMoreAll')}
          </button>
        )}
      </div>
      {isAllOpen && <AllPayablesModal farmId={farmId} onClose={() => setIsAllOpen(false)} />}
    </section>
  );
}

const payeeOf = (row: BalanceRow) => ({
  partyId: row.partyId,
  partyName: row.partyName,
  partyType: row.partyType,
  farmId: row.farmId,
  direction: 'OUT' as const,
  open: row.amount,
});

/** Party, type (with the farm under «Bütün bağlar»), amount with the record count, and the overdue chip. */
function DebtParts({
  row,
  farmId,
  size,
}: {
  row: BalanceRow;
  farmId: string | null;
  size: 'strip' | 'list';
}) {
  const { t } = useTranslation();
  const type = t(`finance.balances.types.${row.partyType}`);
  return (
    <>
      <span
        className={
          size === 'strip'
            ? 'text-compact font-semibold text-ink-2'
            : 'min-w-[140px] flex-1 text-body font-semibold text-ink-2'
        }
      >
        {row.partyName}
      </span>
      <span className="text-caption text-subtle">
        {farmId ? type : `${type} · ${row.farmName}`}
      </span>
      <span
        className={`${size === 'strip' ? 'text-compact' : 'text-body'} font-bold text-danger-strong tnum`}
      >
        {row.openCount !== null && row.openCount > 1
          ? t('finance.expenses.debtAmountCount', {
              amount: formatMoney(row.amount),
              count: row.openCount,
            })
          : formatMoney(row.amount)}
      </span>
      {row.overdueDays !== null && row.overdueDays > 0 && (
        // In a chip the gap spaces it (P:1735): no margin of its own; 2px 7px like the prototype chip.
        <LateChip
          text={t('finance.balances.late', { count: row.overdueDays })}
          className="ms-0 py-[2px]"
        />
      )}
    </>
  );
}

/** «Veriləcəklər — tam siyahı» (P:1748-1773): every payable party; the name search filters the returned rows. */
function AllPayablesModal({ farmId, onClose }: { farmId: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const all = useBalancesQuery(farmId, { side: 'PAYABLE', sort: 'amount' });
  const needle = search.trim().toLocaleLowerCase('az');
  const rows = (all.data?.items ?? []).filter((row) =>
    row.partyName.toLocaleLowerCase('az').includes(needle),
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="list"
      variant="list"
      icon={<AlertCircle aria-hidden className="size-[17px] flex-none text-danger" />}
      title={t('finance.expenses.allDebtsTitle')}
      description={
        <>
          {t('finance.expenses.allDebtsSub')}{' '}
          <span className="font-bold text-danger-strong tnum">—</span>
        </>
      }
    >
      <Input
        type="text"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label={t('finance.expenses.allDebtsSearch')}
        placeholder={t('finance.expenses.allDebtsSearch')}
        className="mb-1 min-h-0 rounded-control bg-canvas px-3 py-[10px]"
      />
      {rows.map((row) => (
        <div
          key={`${row.partyId}-${row.farmId}`}
          className="flex min-h-11 flex-wrap items-center gap-[10px] border-b border-canvas py-[11px]"
        >
          <DebtParts row={row} farmId={farmId} size="list" />
          <PayButton look="list" payee={payeeOf(row)} />
        </div>
      ))}
      {all.isError && <ErrorState error={all.error} onRetry={() => void all.refetch()} />}
      {all.isPending && <ListSkeleton rows={6} />}
      {all.data && rows.length === 0 && (
        <p className="px-[22px] py-[26px] text-center text-body text-muted">
          {t('finance.expenses.allDebtsEmpty')}
        </p>
      )}
    </Modal>
  );
}
