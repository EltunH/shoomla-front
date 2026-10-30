import { AlarmClock, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { ComingSoon } from '@/shared/ui';
import type { BalancePartyType } from '../types';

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
export function LateChip({ text }: { text: string }) {
  return (
    <span className="ml-2 inline-flex items-center gap-[3px] rounded-[6px] border border-danger-border bg-danger-tint px-[7px] py-px align-middle text-[10px] font-bold text-danger-strong">
      <AlarmClock aria-hidden className="size-[10px]" />
      {text}
    </span>
  );
}

/** «Ödə» / «Ödəniş al» (P:2045, P:2086): the payment modal is 17e, until then «tezliklə». */
export function PayButton({ label }: { label: string }) {
  return (
    <ComingSoon className="flex-none">
      <button
        type="button"
        disabled
        className="inline-flex items-center gap-[5px] rounded-lg border border-brand-200 bg-brand-50 px-[11px] py-[6px] text-label font-semibold whitespace-nowrap text-brand-700 pointer-coarse:min-h-11"
      >
        <Wallet aria-hidden className="size-3" />
        {label}
      </button>
    </ComingSoon>
  );
}

/** Card of a balance section (P:2072). */
export const SECTION_CARD =
  'mt-[14px] overflow-hidden rounded-card border border-border bg-surface';
