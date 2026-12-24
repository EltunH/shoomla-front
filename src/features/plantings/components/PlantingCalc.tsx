import { Calculator } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import type { TermVars } from '@/features/farm-scope';
import type { PlantingPreview } from '../types';

type PlantingCalcProps = {
  /** The backend preview (AN-26); undefined before the first answer or with no kvartal: zeros like the prototype. */
  preview: PlantingPreview | undefined;
  /** The read failed: the figures show «—». */
  isError: boolean;
  /** The answer belongs to the form as it is now (not a held answer while the next one loads). */
  isFresh: boolean;
  isNew: boolean;
  productName: string;
  /** The term variables of the drawer's orchard (owner Q128). */
  terms: TermVars;
};

/**
 * «Canlı hesablama — kvartal həndəsəsindən» (P:5129-5143): selected rows, trees and area from the backend; in NEW mode
 * the orchard's saplings of the product and whether they suffice (P:13438-13440, AN-32). The frontend only formats.
 */
export function PlantingCalc({
  preview,
  isError,
  isFresh,
  isNew,
  productName,
  terms,
}: PlantingCalcProps) {
  const { t } = useTranslation();
  const value = (figure: string) => (isError ? '—' : figure);
  // NEW: the stock and its verdict only from the answer to this mode and product; while it loads «…», after a failed
  // read «—» and no verdict (gate G-1, G-2).
  const sapling = isNew && isFresh && !isError ? preview?.sapling : undefined;
  const shortage = sapling?.shortage ?? 0;
  // No product yet: nothing is asked, so no stock is awaited.
  const isUnasked = isError || !productName;
  const stockValue = isUnasked ? '—' : sapling ? formatNumber(sapling.stock) : '…';
  const tone =
    !isNew || !sapling
      ? 'bg-divider text-ink-3'
      : shortage > 0
        ? 'bg-danger-soft text-danger-strong'
        : 'bg-brand-100 text-brand-700';
  const status = !isNew
    ? t('plantings.drawer.statusRetro')
    : isUnasked
      ? t('plantings.drawer.statusUnknown')
      : !sapling
        ? t('plantings.drawer.statusPending')
        : shortage > 0
          ? t('plantings.drawer.statusShort', { count: formatNumber(shortage) })
          : t('plantings.drawer.statusEnough');
  const cells = [
    [t('plantings.drawer.calcRows'), formatNumber(preview?.selectedRows ?? 0)],
    [t('plantings.drawer.calcTrees'), formatNumber(preview?.treeCount ?? 0)],
    [t('plantings.drawer.calcArea'), `${formatHectares(preview?.areaM2 ?? 0, { digits: 2 })} ha`],
  ] as const;

  return (
    <section
      aria-label={t('plantings.drawer.calcTitle')}
      className="rounded-card-sm border border-border bg-canvas p-[14px]"
    >
      <h3 className="mb-3 flex items-center gap-[7px] text-[12.5px] font-semibold text-ink">
        <Calculator aria-hidden className="size-[15px] text-brand-600" />
        {t('plantings.drawer.calcTitle')}
        <span className="font-medium text-subtle">{t('plantings.drawer.calcSuffix', terms)}</span>
      </h3>
      <dl className="grid grid-cols-3 gap-3">
        {cells.map(([label, figure]) => (
          <div key={label}>
            <dt className="text-[11px] text-subtle">{label}</dt>
            <dd className="mt-0.5 text-[18px] font-bold text-ink tnum">{value(figure)}</dd>
          </div>
        ))}
      </dl>
      {isNew && (
        // Shown in NEW mode whatever the kvartal (P:5136), like the prototype with no kvartal (gate G-3).
        <p className="mt-3 flex items-center gap-2 border-t border-[#eef2f6] pt-[11px]">
          <span className="text-[11px] text-subtle">
            {productName
              ? t('plantings.drawer.saplingStock', { product: productName })
              : t('plantings.drawer.saplingStockNoProduct')}
          </span>
          <span className="text-[15px] font-bold text-info tnum">{stockValue}</span>
        </p>
      )}
      <p className="mt-[13px]">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[9px] px-[13px] py-[7px] text-[12.5px] font-bold',
            tone,
          )}
        >
          {status}
        </span>
      </p>
    </section>
  );
}
