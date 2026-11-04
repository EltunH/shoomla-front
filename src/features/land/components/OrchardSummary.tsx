import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import type { FarmRollup } from '../types';

/** «4 kvartal · 11,1 ha · 15 616 ağac» from the backend farm rollup; nothing for roles without the rollup. */
export function OrchardSummary({ rollup }: { rollup: FarmRollup | undefined }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  if (!rollup) return null;
  return (
    <span className="ms-auto text-[11px] font-semibold text-subtle tnum md:text-badge">
      {t('land.orchardSummary', {
        count: rollup.parcelCount,
        term: level2.toLocaleLowerCase('az'),
        area: formatHectares(rollup.areaM2),
        trees: formatNumber(rollup.treeCount),
      })}
    </span>
  );
}
