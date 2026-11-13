import { useQueries } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavigationType, useLocation, useNavigationType } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { useFarmSettingsQuery } from '@/features/farm-scope';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { ErrorState, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { productsQueryOptions, useVarietyFinderQuery } from '../api/useLandQueries';
import { rowRuns } from '../format';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { landPermissions } from '../permissions';
import { useSortFinderStore } from '../store/useSortFinderStore';
import type { VarietyFinderHit } from '../types';

/** The header «Filtr» points at the panel with `aria-controls`. */
export const SORT_FINDER_ID = 'land-sort-finder';

// The navigation whose opening hit already took the focus (see `Hit`): once per navigation, also when the hits are
// drawn again on that page.
let focusedFor: string | null = null;

// The whole box is the click target (P:513-514: `cursor: pointer`, no hover style).
const HIT_BOX =
  'flex flex-wrap items-center gap-[9px] rounded-control border border-divider bg-canvas px-[10px] py-[7px]';

type HitProps = {
  hit: VarietyFinderHit;
  product: string;
  /** The orchard name in front, only under «Bütün bağlar» (owner Q111 open, default a). */
  farmName: string | null;
  canOpen: boolean;
};

/** One hit, in the words of its own orchard (owner Q110 a). */
function Hit({ hit, product, farmName, canOpen }: HitProps) {
  const { t } = useTranslation();
  const label = useParcelLabel(hit.farmId)(hit);
  // Another orchard's words may still be on their way: wait for the first answer of this visit, so the base word is
  // never shown first; a failed read falls back to it, as everywhere else.
  const settings = useFarmSettingsQuery(hit.farmId);
  const isWaiting = settings.isPending && !settings.isFetchedAfterMount;
  // The hit that opened this page takes the focus back: the panel is drawn anew by the page it leads to, which would
  // leave a keyboard user on the page body (gate G-4). Once per navigation and never on a step back in the history,
  // so hits drawn again later leave the focus where it is, also in a browser that keeps it on the body after a
  // click (gate G-7); and never from a control the user has moved to.
  const link = useRef<HTMLAnchorElement>(null);
  const location = useLocation();
  const isOpener =
    useNavigationType() !== NavigationType.Pop &&
    (location.state as { finderHit?: string } | null)?.finderHit === hit.parcelId;
  useEffect(() => {
    if (!isOpener || isWaiting || focusedFor === location.key) return;
    focusedFor = location.key;
    if (document.activeElement === document.body) link.current?.focus({ preventScroll: true });
  }, [isOpener, isWaiting, location.key]);
  if (isWaiting) return <Skeleton className="h-[31px]" />;
  const text = (
    <>
      <span className="flex-none text-compact font-semibold text-ink">
        {farmName === null
          ? t('land.finder.hit', { product, label })
          : t('land.finder.hitAll', { farm: farmName, product, label })}
      </span>
      <span className="tnum text-label font-semibold text-brand-700">
        {t('land.finder.rows', { runs: rowRuns(hit.rows), count: hit.rowCount })}
      </span>
    </>
  );
  // A role that reads the list only gets text, as its ledger rows.
  if (!canOpen) return <div className={HIT_BOX}>{text}</div>;
  return (
    // An archived kvartal has no detail: its hit leads to the list (`selKvL`, P:10600).
    <Link
      ref={link}
      to={hit.status === 'ARCHIVED' ? MODULE_PATHS.orchards : ROUTES.parcel(hit.parcelId)}
      state={{ finderHit: hit.parcelId }}
      className={HIT_BOX}
    >
      {text}
    </Link>
  );
}

type SortFinderProps = {
  /** null: «Bütün bağlar», the sorts and hits of every orchard of the user (AN-22). */
  farmId: string | null;
  /** The orchards in scope: the chosen one, or every orchard of the user. */
  farms: { id: string; name: string }[];
};

/**
 * Sort finder panel of the land list and the kvartal detail (P:504-523): the sorts of the scope as chips and, for
 * the picked one, the kvartals and rows that hold it. Chips and hits are the backend's answer (AN-19); only the row
 * runs are formatted here. Escape and a click outside do not close it (live): only «Filtr» and «Təmizlə ×» do.
 */
export function SortFinder({ farmId, farms }: SortFinderProps) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const isOpen = useSortFinderStore((state) => state.open);
  const variety = useSortFinderStore((state) => state.variety);
  const pick = useSortFinderStore((state) => state.pick);
  const clear = useSortFinderStore((state) => state.clear);
  const sorts = useVarietyFinderQuery(farmId, null, isOpen);
  const found = useVarietyFinderQuery(farmId, variety, isOpen && variety !== null);
  const products = useQueries({
    queries: farms.map((farm) => ({ ...productsQueryOptions(farm.id), enabled: isOpen })),
  });
  if (!isOpen) return null;

  const hits = found.data?.hits ?? [];
  // The fruit names are part of every hit label: a hit never reads «— bağı» while they are on their way.
  const hitReads = [found, ...products];
  const failedHits = hitReads.filter((query) => query.isError);
  const productName = (hit: VarietyFinderHit) =>
    products
      .flatMap((query) => query.data?.items ?? [])
      .find((product) => product.id === hit.productId)?.name ?? '—';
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
                <li key={hit.parcelId}>
                  <Hit
                    hit={hit}
                    product={productName(hit)}
                    farmName={
                      farmId === null
                        ? (farms.find((farm) => farm.id === hit.farmId)?.name ?? '—')
                        : null
                    }
                    canOpen={landPermissions(role).canOpenDetail}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
