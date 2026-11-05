import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { ParcelPlantingSummary } from '../types';

/** Maturity chip of a parcel, list row and panel header (P:1089, P:1106, P:16674): «—» without a planting. */
export function MaturityChip({ summary }: { summary: ParcelPlantingSummary | undefined }) {
  const { t } = useTranslation();
  const maturity = summary?.maturity;
  return (
    <span
      className={cn(
        'rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap',
        !maturity
          ? 'bg-canvas text-subtle'
          : maturity === 'YOUNG'
            ? 'bg-purchase-soft text-purchase'
            : 'bg-brand-50 text-brand-700',
      )}
    >
      {maturity
        ? t(`plantings.panel.maturity.${maturity}`, { year: summary.matureFrom ?? '—' })
        : '—'}
    </span>
  );
}
