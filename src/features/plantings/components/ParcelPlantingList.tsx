import { ChevronRight, Search, Trees } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParcelLabel, useProductName, type Parcel } from '@/features/land';
import { cn } from '@/shared/lib/cn';
import { formatHectares } from '@/shared/lib/format';
import { Card, ComingSoon } from '@/shared/ui';
import { distinctVarietyIds } from '../format';
import type { Planting } from '../types';

type ParcelPlantingListProps = {
  farmId: string;
  parcels: Parcel[];
  plantingsOf: (parcelId: string) => Planting[];
  varietyName: (varietyId: string) => string;
  selectedId: string | null;
  onSelect: (parcelId: string) => void;
  onAdd: ((parcelId: string) => void) | undefined;
  className?: string;
};

/** «—» chip and yield cells: maturity and season harvest per parcel are not in the backend (P-32, P-34). */
function SoonCell({ className }: { className: string }) {
  return (
    <ComingSoon>
      <span className={className}>—</span>
    </ComingSoon>
  );
}

/**
 * «Kvartallar» list V4 (PLANTINGS_SPEC 2.4): every active parcel of the orchard grouped by product, with the names of
 * its varieties. Search filters the loaded rows by label, product and variety names (P:16475).
 */
export function ParcelPlantingList({
  farmId,
  parcels,
  plantingsOf,
  varietyName,
  selectedId,
  onSelect,
  onAdd,
  className,
}: ParcelPlantingListProps) {
  const { t } = useTranslation();
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  const [search, setSearch] = useState('');

  const rows = parcels.map((parcel) => {
    const names = distinctVarietyIds(plantingsOf(parcel.id)).map(varietyName);
    return { parcel, names, label: parcelLabel(parcel), product: productName(parcel.productId) };
  });
  const needle = search.trim().toLocaleLowerCase('az');
  const visible = needle
    ? rows.filter((row) =>
        [row.label, row.product, ...row.names].some((text) =>
          text.toLocaleLowerCase('az').includes(needle),
        ),
      )
    : rows;
  // Parcels arrive sorted by product, then position (backend); group consecutive rows.
  const groups: { productId: string; rows: typeof visible }[] = [];
  for (const row of visible) {
    const last = groups.at(-1);
    if (last?.productId === row.parcel.productId) last.rows.push(row);
    else groups.push({ productId: row.parcel.productId, rows: [row] });
  }

  return (
    <Card className={cn('min-w-0 flex-[1_1_440px]', className)}>
      <div className="flex flex-wrap items-center gap-3 border-b border-divider px-4 py-3">
        <h2 className="flex items-center gap-2 text-card-title font-bold text-ink">
          <Trees aria-hidden className="size-[18px] text-brand-600" />
          {t('plantings.list.title')}
        </h2>
        <label className="relative ml-auto max-w-[260px] flex-[1_1_180px]">
          <span className="sr-only">{t('plantings.list.searchLabel')}</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-[10px] size-[14px] -translate-y-1/2 text-subtle"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('plantings.list.searchPlaceholder')}
            className="w-full rounded-lg border border-border bg-surface py-2 pr-[11px] pl-[30px] text-compact text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 pointer-coarse:min-h-11"
          />
        </label>
      </div>
      {parcels.length === 0 && (
        <p className="px-4 py-[22px] text-center text-compact text-muted">
          {t('plantings.list.empty')}
        </p>
      )}
      {parcels.length > 0 && visible.length === 0 && (
        <p className="px-4 py-[22px] text-center text-compact text-muted">
          {t('plantings.list.noResults')}
        </p>
      )}
      {groups.map((group) => (
        <section key={group.productId} aria-label={productName(group.productId)}>
          <h3 className="border-t border-divider bg-canvas px-4 py-[7px] text-caption font-extrabold tracking-[0.06em] text-brand-700 uppercase">
            {productName(group.productId)}
          </h3>
          <ul>
            {group.rows.map(({ parcel, names, label }) => {
              const isSelected = parcel.id === selectedId;
              return (
                <li
                  key={parcel.id}
                  className={cn(
                    'relative flex min-h-11 flex-wrap items-center gap-x-[14px] gap-y-[10px] border-t border-divider px-4 py-3',
                    isSelected
                      ? 'bg-selected shadow-[inset_3px_0_0_var(--color-info)]'
                      : 'hover:bg-canvas',
                  )}
                >
                  <div className="min-w-0 flex-[1_1_200px]">
                    {/* The name button stretches over the whole row (after:inset-0); «+ Əkmə» sits above it. */}
                    <button
                      type="button"
                      onClick={() => onSelect(parcel.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className="text-left text-control font-bold text-ink after:absolute after:inset-0"
                    >
                      {label}
                    </button>
                    <p className="mt-0.5 text-badge wrap-anywhere text-muted">
                      {names.length ? names.join(' · ') : t('plantings.list.noPlanting')}
                    </p>
                  </div>
                  <span className="flex-[0_1_150px] text-label text-ink-3 tnum">
                    {t('land.kpi.hectares', {
                      value: formatHectares(parcel.areaM2, { digits: 2 }),
                    })}
                  </span>
                  {names.length === 0 && onAdd ? (
                    <button
                      type="button"
                      onClick={() => onAdd(parcel.id)}
                      className="relative z-10 min-h-10 rounded-control border border-brand-200 bg-brand-50 px-3 py-1.5 text-label font-bold text-brand-700 hover:bg-brand-100"
                    >
                      {t('plantings.list.addPlanting')}
                    </button>
                  ) : (
                    <>
                      <SoonCell className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-bold text-subtle" />
                      <SoonCell className="min-w-[74px] text-right text-body font-bold text-brand-700 tnum" />
                    </>
                  )}
                  <ChevronRight aria-hidden className="hidden size-[15px] text-disabled md:block" />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Card>
  );
}
