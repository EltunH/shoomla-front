import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import type { FarmRollup } from '../types';

type Totals = Pick<FarmRollup, 'parcelCount' | 'areaM2' | 'liveTreeCount'>;

/**
 * «4 kvartal · 11,1 ha · 15 446 ağac» from backend totals (the orchard rollup or a fruit group's totals, AN-22): the
 * planted live trees (AN-274, P:10900), never the capacity; «—» without them (BR-39). Nothing while they load; `null`
 * (the read failed: a route the backend lacks, BW8e1) «—». Group headers are uppercase and spaced; the summary resets
 * both (P:793).
 */
export function OrchardSummary({
  rollup,
  orchardId,
  className = 'text-[11px] md:text-badge',
}: {
  rollup: Totals | null | undefined;
  /** The orchard whose level-2 word the line uses (each orchard has its own, owner N5 a). */
  orchardId: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const { level2 } = useTerm(orchardId);
  if (rollup === undefined) return null;
  return (
    <span
      className={`ms-auto font-semibold tracking-normal text-subtle normal-case tnum ${className}`}
    >
      {rollup === null
        ? '—'
        : t('land.orchardSummary', {
            count: rollup.parcelCount,
            term: level2.toLocaleLowerCase('az'),
            area: formatHectares(rollup.areaM2),
            trees: rollup.liveTreeCount === undefined ? '—' : formatNumber(rollup.liveTreeCount),
          })}
    </span>
  );
}
