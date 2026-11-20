import { useTranslation } from 'react-i18next';
import type { ParcelPreview } from '@/features/land/types';
import { formatHectares, formatNumber } from '@/shared/lib/format';

/**
 * CƏRGƏ / SAHƏ / AĞAC (TƏXMİNİ) from the backend preview (P:5509-5513, P:5720-5723; AN-15). Without its answer (NOT IN
 * BACKEND YET, BR-08) each figure is «—» (owner Q455 note), never a frontend sum.
 */
export function ParcelSummary({ preview }: { preview: ParcelPreview | undefined }) {
  const { t } = useTranslation();
  const items = [
    {
      label: t('land.wizard.summaryRows'),
      value: preview ? formatNumber(preview.rowCount) : '—',
      tone: 'text-ink',
    },
    {
      label: t('land.wizard.summaryArea'),
      value: preview
        ? t('land.wizard.hectares', { value: formatHectares(preview.areaM2, { digits: 2 }) })
        : '—',
      tone: 'text-ink',
    },
    {
      label: t('land.wizard.summaryTrees'),
      value: preview ? formatNumber(preview.treeCount) : '—',
      tone: 'text-brand-700',
    },
  ];
  return (
    <dl className="flex flex-wrap gap-[22px]">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-caption font-bold tracking-[0.03em] text-subtle">{item.label}</dt>
          <dd className={`mt-0.5 text-[16px] font-bold tabular-nums ${item.tone}`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
