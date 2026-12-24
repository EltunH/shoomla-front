import { OctagonAlert, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { daysBefore, fromScaled, QEPIK_PER_MANAT } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { formatDate, formatMoney } from '@/shared/lib/format';
import type { ExpensePreview } from '../types';

/** What the «Sahibkar qoyuluşu yaz» button hands to the kassa drawer (P:15606). */
export type TopUp = { farmId: string; amount: string; date: string };

/** The amber chip under a past date in the Məsrəf and Sərmayə drawers (`_retroStrOf`, P:15941). */
export function RetroDateNote({ date }: { date: string }) {
  const { t } = useTranslation();
  const today = todayIso();
  const days = date && date < today ? daysBefore(date, today) : 0;
  if (days <= 0) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1.5 rounded-chip border border-warning-border bg-warning-tint px-[9px] py-[5px] text-[11px] font-semibold text-warning">
      <TriangleAlert aria-hidden className="size-3 shrink-0" />
      {t('finance.expenseForm.retro', {
        date: formatDate(date),
        ago:
          days === 1
            ? t('finance.expenseForm.yesterday')
            : t('finance.expenseForm.daysAgo', { count: days }),
      })}
    </p>
  );
}

/** R-01 from the preview (AN-96): the kassa falls short, with the prefilled owner top-up (P:5938-5940, P:5985-5987). */
export function OverdraftBox({
  overdraft,
  farmId,
  date,
  onTopUp,
}: {
  overdraft: NonNullable<ExpensePreview['overdraft']>;
  farmId: string;
  date: string;
  onTopUp: (topUp: TopUp) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-[9px] rounded-[10px] border border-danger-border bg-danger-tint px-[13px] py-[11px]">
      <OctagonAlert aria-hidden className="mt-px size-[15px] flex-none text-danger" />
      <div className="min-w-0">
        <p className="text-label leading-normal font-semibold text-danger-strong">
          {t(
            overdraft.kind === 'PAST_DATE'
              ? 'finance.expenseForm.overdraftPast'
              : 'finance.expenseForm.overdraft',
            { amount: formatMoney(overdraft.balance) },
          )}
        </p>
        <button
          type="button"
          onClick={() =>
            onTopUp({ farmId, amount: fromScaled(overdraft.shortfall, QEPIK_PER_MANAT), date })
          }
          className="mt-2 rounded-lg border border-danger-border bg-surface px-3 py-[7px] text-label font-bold text-danger-strong hover:bg-danger-tint"
        >
          {t('finance.expenseForm.topUp')}
        </button>
      </div>
    </div>
  );
}
