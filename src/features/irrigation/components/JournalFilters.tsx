import { useQueries } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { allParcelsQueryOptions, productsQueryOptions } from '@/features/land';
import { productName } from '@/features/registry';
import { cn } from '@/shared/lib/cn';
import {
  isFiltered,
  NO_FILTER,
  planFilterOf,
  SEARCH_MAX,
  type JournalFilter,
} from '../api/irrigationApi';
import { useFarmLookups } from '../hooks/useFarmLookups';

type JournalFiltersProps = {
  /** null: «Bütün bağlar». */
  farmId: string | null;
  /** The farms of the scope (their products feed the product select). */
  farmIds: readonly string[];
  filter: JournalFilter;
  onChange: (next: Partial<JournalFilter>) => void;
  /** «Suvarma qrafiki» (IR2): no kvartal / lake filters (the schedules read has none), its segments at the end. */
  plans?: { segments: ReactNode };
};

// Filter controls of P:2455-2458: 44 high, radius 9, #e2e8f0 border, 13px.
const control =
  'min-h-11 rounded-control border border-border bg-surface px-3 text-body text-ink outline-none focus-visible:border-brand-400';

/**
 * The product options (P:10424): the products of the scope's active kvartals, «{product} bağı», sorted «az»; under
 * «Bütün bağlar» a name two farms share carries the farm (the backend filters one product id).
 */
function useProductOptions(farmIds: readonly string[], farmNames: Record<string, string>) {
  const { t } = useTranslation();
  const parcels = useQueries({
    queries: farmIds.map((farmId) => allParcelsQueryOptions(farmId, 'ACTIVE')),
  });
  const products = useQueries({ queries: farmIds.map((farmId) => productsQueryOptions(farmId)) });
  const options = farmIds.flatMap((farmId, index) => {
    const used = new Set((parcels[index]?.data ?? []).map((parcel) => parcel.productId));
    return (products[index]?.data?.items ?? [])
      .filter((product) => used.has(product.id))
      .map((product) => ({ id: product.id, name: productName(product, t), farmId }));
  });
  const named = options.map((option) => ({
    id: option.id,
    label:
      options.filter((other) => other.name === option.name).length > 1
        ? `${t('irrigation.filters.productOption', { product: option.name })} · ${farmNames[option.farmId] ?? ''}`
        : t('irrigation.filters.productOption', { product: option.name }),
  }));
  return named.toSorted((a, b) => a.label.localeCompare(b.label, 'az'));
}

/** The kvartal and lake filters (the backend's `parcelId`, `lakeId`): one farm's own lists. */
function FarmFilters({
  farmId,
  filter,
  onChange,
}: {
  farmId: string;
  filter: JournalFilter;
  onChange: JournalFiltersProps['onChange'];
}) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(farmId));
  const lookups = useFarmLookups(farmId);
  return (
    <>
      <select
        aria-label={t('irrigation.filters.parcel', vars)}
        value={filter.parcelId}
        onChange={(event) => onChange({ parcelId: event.target.value })}
        className={cn(control, 'min-w-[140px] flex-[0_1_190px]')}
      >
        <option value="">{t('irrigation.filters.allParcels', vars)}</option>
        {lookups.parcels.map((parcel) => (
          <option key={parcel.id} value={parcel.id}>
            {lookups.parcelName(parcel.id, parcel.position)}
          </option>
        ))}
      </select>
      <select
        aria-label={t('irrigation.filters.lake')}
        value={filter.lakeId}
        onChange={(event) => onChange({ lakeId: event.target.value })}
        className={cn(control, 'min-w-[120px] flex-[0_1_150px]')}
      >
        <option value="">{t('irrigation.filters.allLakes')}</option>
        {lookups.lakes.map((lake) => (
          <option key={lake.id} value={lake.id}>
            {lake.name}
          </option>
        ))}
      </select>
    </>
  );
}

/**
 * The filter bar of «Jurnal» (P:2454-2459; shared with «Suvarma qrafiki», IR2): search, product, dates, the backend's
 * kvartal and lake filters on one farm, and «Təmizlə» while any is set (P:10426).
 */
export function JournalFilters({
  farmId,
  farmIds,
  farmNames,
  filter,
  onChange,
  plans,
}: JournalFiltersProps & { farmNames: Record<string, string> }) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(farmId ?? undefined));
  const products = useProductOptions(farmIds, farmNames);
  const isSet = isFiltered(plans ? { ...NO_FILTER, ...planFilterOf(filter) } : filter);
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="relative flex min-w-0 flex-[1_1_220px] items-center">
        <Search
          aria-hidden
          className="pointer-events-none absolute start-[11px] size-[15px] text-subtle"
        />
        <input
          type="search"
          maxLength={SEARCH_MAX}
          value={filter.q}
          onChange={(event) => onChange({ q: event.target.value })}
          placeholder={t('irrigation.filters.search', vars)}
          aria-label={t('irrigation.filters.search', vars)}
          className={cn(control, 'w-full ps-[34px]')}
        />
      </div>
      <select
        aria-label={t('irrigation.filters.product')}
        value={filter.productId}
        onChange={(event) => onChange({ productId: event.target.value })}
        className={cn(control, 'min-w-[140px] flex-[0_1_170px]')}
      >
        <option value="">{t('irrigation.filters.allProducts')}</option>
        {products.map((product) => (
          <option key={product.id} value={product.id}>
            {product.label}
          </option>
        ))}
      </select>
      {farmId !== null && !plans && (
        <FarmFilters farmId={farmId} filter={filter} onChange={onChange} />
      )}
      <div className="flex flex-[0_1_auto] flex-wrap items-center gap-1.5">
        <input
          type="date"
          title={t('irrigation.filters.from')}
          aria-label={t('irrigation.filters.from')}
          value={filter.from}
          onChange={(event) => onChange({ from: event.target.value })}
          className={control}
        />
        <span aria-hidden className="text-subtle">
          —
        </span>
        <input
          type="date"
          title={t('irrigation.filters.to')}
          aria-label={t('irrigation.filters.to')}
          value={filter.to}
          onChange={(event) => onChange({ to: event.target.value })}
          className={control}
        />
      </div>
      {isSet && (
        <button
          type="button"
          onClick={() =>
            onChange({ q: '', productId: '', from: '', to: '', parcelId: '', lakeId: '' })
          }
          className="inline-flex min-h-11 cursor-pointer items-center gap-[5px] rounded-control border border-border bg-surface px-3 text-compact font-semibold text-ink-3"
        >
          <X aria-hidden className="size-[13px]" />
          {t('irrigation.filters.clear')}
        </button>
      )}
      {plans?.segments}
    </div>
  );
}
