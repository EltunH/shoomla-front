import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ErrorState, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { useProductsQuery, useVarietyFinderQuery } from '../api/useLandQueries';
import { rowRuns } from '../format';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useSortFinderStore } from '../store/useSortFinderStore';

/** The header «Filtr» points at the panel with `aria-controls`. */
export const SORT_FINDER_ID = 'land-sort-finder';

/**
 * Sort finder panel of the land list (P:504-523): the orchard's sorts as chips and, for the picked one, the kvartals
 * and rows that hold it. Chips and hits are the backend's answer (AN-19); only the row runs are formatted here.
 * Escape and a click outside do not close it (live): only «Filtr» and «Təmizlə ×» do.
 */
export function SortFinder({ farmId }: { farmId: string }) {
  const { t } = useTranslation();
  const isOpen = useSortFinderStore((state) => state.open);
  const variety = useSortFinderStore((state) => state.variety);
  const pick = useSortFinderStore((state) => state.pick);
  const clear = useSortFinderStore((state) => state.clear);
  const sorts = useVarietyFinderQuery(farmId, null, isOpen);
  const found = useVarietyFinderQuery(farmId, variety, isOpen && variety !== null);
  const products = useProductsQuery(farmId);
  const labelOf = useParcelLabel(farmId);
  if (!isOpen) return null;

  const hits = found.data?.hits ?? [];
  // The fruit names are part of every hit label: a hit never reads «— bağı» while they are on their way.
  const hitReads = [found, products];
  const failedHits = hitReads.filter((query) => query.isError);
  return (
    <section
      id={SORT_FINDER_ID}
      aria-label={t('land.finder.title')}
      className="mb-[14px] rounded-[13px] border border-border bg-surface px-4 py-[14px]"
    >
      <div className="mb-[10px] flex items-center gap-2">
        <Search aria-hidden className="size-[15px] text-brand-600" />
        <span className="text-body font-bold text-ink">{t('land.finder.title')}</span>
        <span className="text-badge text-subtle">{t('land.finder.subtitle')}</span>
        <button
          type="button"
          onClick={clear}
          className="ms-auto text-badge font-bold text-muted hover:brightness-[0.955]"
        >
          {t('land.finder.clear')}
        </button>
      </div>
      {sorts.isError ? (
        <ErrorState error={sorts.error} onRetry={() => void sorts.refetch()} />
      ) : sorts.isPending ? (
        <div role="status" aria-live="polite" className="flex gap-[7px]">
          <span className="sr-only">{t('common.states.loading')}</span>
          <Skeleton className="h-[29px] w-16 rounded-lg" />
          <Skeleton className="h-[29px] w-20 rounded-lg" />
          <Skeleton className="h-[29px] w-16 rounded-lg" />
        </div>
      ) : (
        <div className="flex flex-wrap gap-[7px]">
          {sorts.data.varieties.map(({ name, color }) => (
            <button
              key={name}
              type="button"
              aria-pressed={variety === name}
              onClick={() => pick(name)}
              className={cn(
                'inline-flex items-center gap-[7px] rounded-lg border px-3 py-[6px] text-label font-semibold hover:brightness-[0.955]',
                variety === name
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-border bg-surface text-ink-2',
              )}
            >
              <span
                aria-hidden
                className="size-[9px] flex-none rounded-[2px]"
                style={{ background: color ?? undefined }}
              />
              {name}
            </button>
          ))}
        </div>
      )}
      {variety !== null && (
        <div className="mt-[11px] flex flex-col gap-[6px] border-t border-divider pt-[10px]">
          {failedHits[0] ? (
            <ErrorState
              error={failedHits[0].error}
              onRetry={() => failedHits.forEach((query) => void query.refetch())}
            />
          ) : hitReads.some((query) => query.isPending) ? (
            <div role="status" aria-live="polite">
              <span className="sr-only">{t('common.states.loading')}</span>
              <Skeleton className="h-[31px]" />
            </div>
          ) : hits.length === 0 ? (
            <p className="text-label text-muted">{t('land.finder.noHit')}</p>
          ) : (
            <ul className="flex flex-col gap-[6px]">
              {hits.map((hit) => (
                <li
                  key={hit.parcelId}
                  className="flex flex-wrap items-center gap-[9px] rounded-control border border-divider bg-canvas px-[10px] py-[7px]"
                >
                  <span className="flex-none text-compact font-semibold text-ink">
                    {t('land.finder.hit', {
                      product:
                        products.data?.find((product) => product.id === hit.productId)?.name ?? '—',
                      label: labelOf(hit),
                    })}
                  </span>
                  <span className="tnum text-label font-semibold text-brand-700">
                    {t('land.finder.rows', { runs: rowRuns(hit.rows), count: hit.rowCount })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
