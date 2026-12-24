import { AlarmClock, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useFinancePermissions } from '../permissions';
import type { BalancePartyType, PaymentPayee } from '../types';
import { PaymentDialog } from './PaymentDialog';

/** Party kind chip (P:9079): customers blue, everyone else violet. */
export function TypeChip({ type }: { type: BalancePartyType }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-block rounded-[6px] px-[9px] py-[2px] text-[11px] font-semibold',
        type === 'CUSTOMER' ? 'bg-info-soft text-info' : 'bg-variety-soft text-variety',
      )}
    >
      {t(`finance.balances.types.${type}`)}
    </span>
  );
}

/** «gecikib N gün» (red) or «bu gün» (amber) on a «Bu gün» row (P:9112). */
export function DueChip({ overdueDays }: { overdueDays: number }) {
  const { t } = useTranslation();
  const isLate = overdueDays > 0;
  return (
    <span
      className={cn(
        'rounded-[6px] border px-[7px] py-px text-[10.5px] font-bold',
        isLate
          ? 'border-danger-border bg-danger-tint text-danger-strong'
          : 'border-warning-border bg-warning-tint text-warning-strong',
      )}
    >
      {isLate ? t('finance.balances.late', { count: overdueDays }) : t('finance.balances.dueToday')}
    </span>
  );
}

/** Red alarm chip after a party name: «nisyə / ödəniş gecikib N gün» (P:2079, P:2110). */
export function LateChip({ text, className }: { text: string; className?: string }) {
  return (
    <span
      className={cn(
        'ms-2 inline-flex items-center gap-[3px] rounded-[6px] border border-danger-border bg-danger-tint px-[7px] py-px align-middle text-[10px] font-bold text-danger-strong',
        className,
      )}
    >
      <AlarmClock aria-hidden className="size-[10px]" />
      {text}
    </span>
  );
}

/**
 * «Ödə» / «Ödəniş al» (P:2045, P:2086): opens the payment modal F5. Only for roles that may pay this payee: Sahib and
 * Mühasib every party, Menecer wage debts (AC-7, owner Q3); the backend refuses the rest anyway. No button for a crew
 * the farm overpaid (its balance turned receivable): there is no wage collect endpoint (AN-118).
 */
/** «Ödə» looks: the balance rows' outline with a wallet, the Veriləcəklər strip's green, a Məsrəf row's soft green. */
const PAY_LOOK = {
  balance:
    'gap-[5px] rounded-lg border border-brand-200 bg-brand-50 px-[11px] py-[6px] text-label font-semibold text-brand-700 hover:bg-brand-100',
  strip:
    'rounded-[7px] bg-brand-600 px-[13px] py-[6px] text-badge font-bold text-white hover:bg-brand-700',
  list: 'rounded-[7px] bg-brand-600 px-[14px] py-[7px] text-badge font-bold text-white hover:bg-brand-700',
  row: 'rounded-[7px] border border-brand-200 bg-brand-50 px-[11px] py-1 text-badge font-bold text-brand-700 hover:bg-brand-100',
} as const;

export function PayButton({
  payee,
  look = 'balance',
}: {
  payee: PaymentPayee;
  look?: keyof typeof PAY_LOOK;
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const can = useFinancePermissions();
  const isWage = payee.partyType === 'WORKER';
  const isPayroll = isWage || payee.partyType === 'EMPLOYEE';
  // A payment settles: an archived farm takes it too (owner decision 6a).
  if (!(can.canSettle || (can.canPayWages && isPayroll))) return null;
  // A wage or salary is only paid out (`/payments/wages`, `/payments/employees`, AC-7): taking a crew's or an
  // employee's advance back has no endpoint (AN-118).
  if (isPayroll && payee.direction === 'IN') return null;
  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          // A Məsrəf row opens its detail on click; the button opens only the payment.
          event.stopPropagation();
          setIsOpen(true);
        }}
        aria-label={t(
          payee.direction === 'OUT' ? 'finance.payment.titleOut' : 'finance.payment.titleIn',
          { party: payee.partyName },
        )}
        // A Məsrəf row's «Ödə» says what it does on hover (P:1860; driver gate G-8).
        title={look === 'row' ? t('finance.expenses.payTitle') : undefined}
        className={cn(
          'inline-flex flex-none items-center whitespace-nowrap pointer-coarse:min-h-11',
          PAY_LOOK[look],
        )}
      >
        {look === 'balance' && <Wallet aria-hidden className="size-3" />}
        {t(payee.direction === 'OUT' ? 'finance.balances.pay' : 'finance.balances.collect')}
      </button>
      {isOpen && <PaymentDialog payee={payee} onClose={() => setIsOpen(false)} />}
    </>
  );
}

/** In place of a debt list: the backend refuses it to a role without the money, its sides too (sync C4b). */
export function HiddenDebts() {
  const { t } = useTranslation();
  return <p className="px-[18px] py-4 text-compact text-muted">{t('finance.balances.hidden')}</p>;
}

/** Card of a balance section (P:2072). */
export const SECTION_CARD =
  'mt-[14px] overflow-hidden rounded-card border border-border bg-surface';
