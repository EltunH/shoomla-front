import { ChevronRight, Search, Trees } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { useParcelLabel, useProductName, type Parcel } from '@/features/land';
import { cn } from '@/shared/lib/cn';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { Card } from '@/shared/ui';
import { distinctVarietyIds, matchesParcelSearch, parcelHarvestText } from '../format';
import type { ParcelPlantingSummary, Planting } from '../types';
import { MaturityChip } from './ParcelFigures';

type ParcelListCardProps = {
  search: string;
  onSearch: (search: string) => void;
  children: ReactNode;
  className?: string;
};

/** «Kvartal siyahısı» card V4 (PLANTINGS_SPEC 2.4): title and search over the groups inside it (P:16475). */
export function ParcelListCard({ search, onSearch, children, className }: ParcelListCardProps) {
  const { t } = useTranslation();
  // The selected orchard's term, the base one under «Bütün bağlar» (owner Q128, Q137 a, Q150 a).
  const terms = termVars(useTerm());
  return (
    <Card className={cn('min-w-0 flex-[1_1_440px]', className)}>
      <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-4 py-3">
        <h2 className="flex flex-[1_1_auto] items-center gap-[10px] text-card-title font-bold text-ink">
          <Trees aria-hidden className="size-[18px] text-brand-600" />
          {t('plantings.list.title', terms)}
        </h2>
        <label className="relative max-w-[260px] flex-[1_1_180px]">
          <span className="sr-only">{t('plantings.list.searchLabel', terms)}</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 start-[10px] size-[14px] -translate-y-1/2 text-subtle"
          />
          <input
            // A plain text field like the prototype (P:1075): `type="search"` would clear on Escape.
            type="text"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={t('plantings.list.searchPlaceholder', terms)}
            className="w-full rounded-lg border border-border bg-surface py-2 pe-[11px] ps-[30px] text-compact text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 pointer-coarse:min-h-11"
          />
        </label>
      </div>
      {children}
    </Card>
  );
}

type ParcelGroupsProps = {
  farmId: string;
  /** «Bütün bağlar»: groups are titled «farm · product» (P:16685). */
  farmName?: string;
  parcels: Parcel[];
  plantingsOf: (parcelId: string) => Planting[];
  varietyName: (varietyId: string, stored?: string | null) => string;
  /** Live trees, maturity and harvest per parcel (AN-13, AN-30, AN-44); undefined while loading or failed. */
  summaryOf: (parcelId: string) => ParcelPlantingSummary | undefined;
  search: string;
  selectedId: string | null;
  onSelect: (parcelId: string) => void;
  onAdd: ((parcelId: string) => void) | undefined;
  /** One orchard: say so when it has no parcel or the search finds none. */
  showEmpty?: boolean;
  /** «Bütün bağlar»: only this product's groups, so the merged list can go product first (P:16680-16685). */
  productName?: string;
};

/** One orchard's active parcels grouped by product, with the names of their varieties. */
export function ParcelGroups({
  farmId,
  farmName,
  parcels,
  plantingsOf,
  varietyName,
  summaryOf,
  search,
  selectedId,
  onSelect,
  onAdd,
  showEmpty = false,
  productName: onlyProduct,
}: ParcelGroupsProps) {
  const { t } = useTranslation();
  // Each orchard's own term, also in the «Bütün bağlar» list (owner Q146 c).
  const parcelLabel = useParcelLabel(farmId);
  const terms = termVars(useTerm(farmId));
  const productName = useProductName(farmId);

  const rows = parcels.map((parcel) => {
    const names = distinctVarietyIds(plantingsOf(parcel.id)).map((id) => varietyName(id));
    const varieties = names.length ? names.join(' · ') : t('plantings.list.noPlanting');
    return {
      parcel,
      names,
      varieties,
      label: parcelLabel(parcel),
      product: productName(parcel.productId, parcel.productName),
    };
  });
  // Product name, then parcel name with numbers in order (P:16681); the backend order is the catalogue's.
  const visible = rows
    .filter((row) => matchesParcelSearch(search, [row.label, row.product, row.varieties]))
    .sort(
      (a, b) =>
        a.product.localeCompare(b.product, 'az') ||
        // Names still loading: keep each product's rows together, so groups stay one per product.
        a.parcel.productId.localeCompare(b.parcel.productId) ||
        a.label.localeCompare(b.label, 'az', { numeric: true }),
    );
  // Group consecutive rows of one product.
  const groups: { productId: string; product: string; rows: typeof visible }[] = [];
  for (const row of visible) {
    if (onlyProduct !== undefined && row.product !== onlyProduct) continue;
    const last = groups.at(-1);
    if (last?.productId === row.parcel.productId) last.rows.push(row);
    else groups.push({ productId: row.parcel.productId, product: row.product, rows: [row] });
  }

  return (
    <>
      {/* No parcel, or none matches: one text, like the prototype (P:1078, P:16686). */}
      {showEmpty && visible.length === 0 && (
        <p className="px-4 py-[22px] text-center text-compact text-muted">
          {t('plantings.list.noResults', terms)}
        </p>
      )}
      {groups.map((group) => {
        const title = farmName
          ? t('plantings.list.farmGroup', { farm: farmName, product: group.product })
          : group.product;
        return (
          <section key={group.productId} aria-label={title}>
            <h3 className="border-t border-divider bg-canvas px-4 py-[7px] text-caption font-extrabold tracking-[0.06em] text-brand-700 uppercase">
              {title}
            </h3>
            <ul>
              {group.rows.map(({ parcel, names, varieties, label }) => {
                const isSelected = parcel.id === selectedId;
                const summary = summaryOf(parcel.id);
                const hasPlanting = names.length > 0;
                return (
                  <li
                    key={parcel.id}
                    className={cn(
                      'relative flex min-h-11 flex-wrap items-center gap-x-[14px] gap-y-[10px] border-t border-divider px-4 py-3',
                      isSelected
                        ? // The prototype hover wins over the selection too (`.agri-row:hover` !important, P:30).
                          'bg-selected shadow-[inset_3px_0_0_var(--color-info)] hover:bg-canvas'
                        : 'hover:bg-canvas',
                    )}
                  >
                    <div className="min-w-0 flex-[1_1_200px]">
                      {/* The name button stretches over the whole row (after:inset-0); «+ Əkmə» sits above it. */}
                      <button
                        type="button"
                        onClick={() => onSelect(parcel.id)}
                        aria-current={isSelected ? 'true' : undefined}
                        className="block text-start text-control font-bold text-ink after:absolute after:inset-0"
                      >
                        {label}
                      </button>
                      <p className="mt-0.5 text-badge wrap-anywhere text-muted">{varieties}</p>
                    </div>
                    {/* Area over live trees (P:1088, P:16673). */}
                    <span className="flex-[0_1_150px] text-label leading-[1.45] text-ink-3 tnum">
                      <span className="block">
                        {t('land.kpi.hectares', {
                          value: formatHectares(parcel.areaM2, { digits: 2 }),
                        })}
                      </span>
                      <span className="block">
                        {hasPlanting && summary
                          ? t('plantings.panel.trees', { value: formatNumber(summary.liveTrees) })
                          : '—'}
                      </span>
                    </span>
                    <MaturityChip summary={hasPlanting ? summary : undefined} />
                    {hasPlanting && (
                      <span
                        className={cn(
                          'min-w-[74px] flex-none text-end text-[13px] font-bold whitespace-nowrap tnum',
                          summary?.maturity === 'YOUNG' ? 'text-variety' : 'text-brand-700',
                        )}
                      >
                        {parcelHarvestText(summary, t)}
                      </span>
                    )}
                    {/* Not on an archived parcel: the backend refuses it (owner OQ-28 a, R-f). */}
                    {!hasPlanting && onAdd && parcel.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => onAdd(parcel.id)}
                        className="relative z-10 min-h-10 rounded-control border border-brand-200 bg-brand-50 px-3 py-1.5 text-label font-bold text-brand-700"
                      >
                        {t('plantings.list.addPlanting')}
                      </button>
                    )}
                    <ChevronRight
                      aria-hidden
                      className="hidden size-[15px] text-disabled md:block"
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
