import { useTranslation } from 'react-i18next';
import type { TenureType } from '../types';

/**
 * «Mülkiyyət» green, every lease kind blue; the ledger's own badge size, 2px 9px, radius 6, 11px (P:10861). `fill`:
 * the desktop ledger, where the prototype badge is a grid item and stretches over its 104px track (P:805).
 */
export function TenureBadge({
  tenure,
  fill = false,
}: {
  tenure: TenureType | undefined;
  fill?: boolean;
}) {
  const { t } = useTranslation();
  if (!tenure) return <span className="text-subtle">—</span>;
  const tone = tenure === 'OWNED' ? 'bg-brand-100 text-brand-700' : 'bg-info-soft text-info';
  return (
    <span
      className={`${fill ? 'block' : 'inline-block'} shrink-0 rounded-[6px] px-[9px] py-[2px] text-[11px] font-semibold whitespace-nowrap ${tone}`}
    >
      {t(`land.tenure.types.${tenure}`)}
    </span>
  );
}
