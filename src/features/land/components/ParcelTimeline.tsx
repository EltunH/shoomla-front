import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, formatQuantity } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ErrorState, LoadingLabel, Skeleton, toast } from '@/shared/ui';
import { landKeys } from '../api/landApi';
import { useParcelTimelineQuery } from '../api/useLandQueries';
import { useParcelTimelineStore } from '../store/useParcelTimelineStore';
import type { Parcel, ParcelTimelinePage, TimelineGroup, TimelineItem } from '../types';

// Dot colours by kind (P:10722, P:10731): structure, planting, loss, field work, harvest, cancelled line.
const DOT = {
  structure: '#0ea5e9',
  planting: '#16a34a',
  loss: '#dc2626',
  fieldWork: '#7c3aed',
  harvest: '#d97706',
  cancelled: '#cbd5e1',
} as const;

const GROUPS: { group: TimelineGroup; count: 'all' | 'fieldWork' | 'planting' | 'structure' }[] = [
  { group: 'ALL', count: 'all' },
  { group: 'FIELD_WORK', count: 'fieldWork' },
  { group: 'PLANTING', count: 'planting' },
  { group: 'STRUCTURE', count: 'structure' },
];

const range = (from: number, to: number) =>
  from === to ? String(from) : `${String(from)}–${String(to)}`;

/**
 * «Tarixçə» of the kvartal card (P:611-634, P:10721-10746, audit LND-17): structure changes, plantings, losses and
 * field work in one timeline from AN-183. The backend builds, orders, counts and pages the events; this only formats
 * them. Open flag and filter are one for the session (owner Q116 a); every reader sees every kind (owner Q117 a).
 */
export function ParcelTimeline({ parcel }: { parcel: Parcel }) {
  const { t } = useTranslation();
  const { open, group, toggle, pick } = useParcelTimelineStore();
  const query = useParcelTimelineQuery(parcel.farmId, parcel.id, group);
  // The parcel's own orchard term (Q128), also under «Bütün bağlar».
  const terms = termVars(useTerm(parcel.farmId));
  const more = useInFlight();
  const queryClient = useQueryClient();
  // Back to the first 15 (P:10737 `kvTlN: 15`): a chip pick, the active one too, and each new visit of the kvartal
  // (owner Q116 a) reset a cached timeline that holds pages loaded with «Daha çox göstər», so it reads its first page
  // again. A reset, not a cache write: a write would mark the data fresh and drop a refresh a write asked for (G-9).
  const { farmId, id: parcelId } = parcel;
  const firstPageOnly = (key: readonly unknown[]) => {
    for (const cached of queryClient.getQueryCache().findAll({ queryKey: key })) {
      const data = cached.state.data as InfiniteData<ParcelTimelinePage, number> | undefined;
      if (data && data.pages.length > 1) {
        void queryClient.resetQueries({ queryKey: cached.queryKey, exact: true });
      }
    }
  };
  useEffect(
    () => () => firstPageOnly(landKeys.parcelTimeline(farmId, parcelId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on leaving the kvartal only
    [farmId, parcelId],
  );

  if (query.isPending) return <Skeleton className="h-[15px]" />;
  if (query.isError && !query.isFetchNextPageError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  const { pages } = query.data;
  const first = pages[0];
  // Only a kvartal with an event has the block (P:611).
  if (!first || first.counts.all === 0) return null;
  const items = pages.flatMap((page) => page.items);
  const last = pages[pages.length - 1] ?? first;
  const rest = last.meta.total - items.length;

  const loadMore = () =>
    more.run(async () => {
      const result = await query.fetchNextPage();
      if (result.isFetchNextPageError) toast.error(t(errorMessageKey(result.error)));
    });

  return (
    // 13px under the block above, a 1px rule and 12px inside (P:612).
    <div data-timeline className="-mt-px border-t border-divider pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="flex w-full cursor-pointer items-center gap-1.5 bg-transparent text-start"
      >
        <ChevronRight
          aria-hidden
          className={cn(
            'size-[13px] shrink-0 text-subtle transition-transform duration-200',
            open && 'rotate-90 rtl:-rotate-90',
          )}
        />
        <span className="text-label font-semibold text-ink-3">{t('land.history.title')}</span>{' '}
        <span className="text-[11px] text-subtle tnum">
          {t('land.history.count', { count: first.counts.all })}
        </span>
      </button>
      {open && (
        <>
          <div className="mt-2.5 mb-1.5 flex flex-wrap gap-1.5">
            {GROUPS.map((chip) => (
              <button
                key={chip.group}
                type="button"
                aria-pressed={group === chip.group}
                onClick={() => {
                  firstPageOnly(landKeys.timeline(farmId, parcelId, chip.group));
                  pick(chip.group);
                }}
                className={cn(
                  'min-h-9 cursor-pointer rounded-full border px-3 text-[11.5px] font-semibold',
                  group === chip.group
                    ? 'border-ink bg-ink text-white'
                    : 'border-border bg-surface text-ink-3',
                )}
              >
                {t(`land.history.chips.${chip.group}`, { n: first.counts[chip.count] })}
              </button>
            ))}
          </div>
          {items.length === 0 ? (
            <p className="py-1.5 text-label text-subtle">{t('land.history.emptyFilter')}</p>
          ) : (
            <ul>
              {items.map((item) => (
                <TimelineRow key={item.id} item={item} terms={terms} />
              ))}
            </ul>
          )}
          {rest > 0 && (
            <button
              type="button"
              onClick={loadMore}
              disabled={more.pending}
              aria-busy={more.pending || undefined}
              className="relative mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-[7px] rounded-[9px] border border-dashed border-disabled bg-surface text-compact font-semibold text-ink-3 disabled:cursor-not-allowed"
            >
              <LoadingLabel loading={more.pending}>
                {t('land.history.more', { n: rest })}
              </LoadingLabel>
            </button>
          )}
        </>
      )}
    </div>
  );
}

function TimelineRow({ item, terms }: { item: TimelineItem; terms: ReturnType<typeof termVars> }) {
  const { t } = useTranslation();
  const join = (parts: (string | null | false)[]) => parts.filter(Boolean).join(' · ');
  let dot: string;
  let title: string;
  let sub: string;
  switch (item.kind) {
    case 'STRUCTURE_CREATED':
    case 'STRUCTURE_UPDATED':
      dot = DOT.structure;
      title = t(
        item.kind === 'STRUCTURE_CREATED' ? 'land.history.created' : 'land.history.updated',
        terms,
      );
      sub = item.note ?? '';
      break;
    case 'PLANTING':
      dot = DOT.planting;
      title = t('land.history.planting', { sort: item.varietyName });
      sub = join([
        t('land.history.rows', {
          rows: item.rows.map((rows) => range(rows.fromRow, rows.toRow)).join(', '),
        }),
        item.typedTrees !== null && t('land.history.trees', { n: formatNumber(item.typedTrees) }),
      ]);
      break;
    case 'LOSS':
      dot = DOT.loss;
      title = t('land.history.loss', { qty: formatNumber(item.quantity), sort: item.varietyName });
      sub = join([
        item.fromRow !== null &&
          t('land.history.rows', { rows: range(item.fromRow, item.toRow ?? item.fromRow) }),
        item.reason,
        item.refilledOn !== null &&
          t('land.history.refilled', { date: formatDate(item.refilledOn) }),
      ]);
      break;
    case 'FIELD_WORK':
      dot =
        item.status === 'CANCELLED' ? DOT.cancelled : item.isHarvest ? DOT.harvest : DOT.fieldWork;
      title = [item.docNo, item.workType, t(`fieldWork.status.${item.status}`)].join(' · ');
      sub = join([
        ...(item.status === 'COMPLETED'
          ? [
              item.actualMilli !== null &&
                formatQuantity(item.actualMilli, item.unit) +
                  (item.harvest.length > 0
                    ? ` (${item.harvest.map((line) => `${line.varietyName} ${formatNumber(line.quantityGram / 1000)}`).join(', ')})`
                    : ''),
              item.note,
              item.noMaterialReason !== null &&
                t('land.history.noMaterial', { reason: item.noMaterialReason }),
            ]
          : [item.planText !== null && t('land.history.plan', { text: item.planText })]),
        item.crew
          .map((line) =>
            line.headcount === null
              ? line.name
              : t('land.history.crew', { name: line.name, n: line.headcount }),
          )
          .join(', '),
        item.materials
          .map((line) => `${line.name} ${formatQuantity(line.quantityMilli, line.unit)}`)
          .join(', '),
      ]);
      break;
  }
  return (
    <li
      data-testid="timeline-row"
      className="flex items-start gap-[9px] border-t border-canvas py-1.5"
    >
      <span
        aria-hidden
        data-dot
        className="mt-[5px] size-[9px] flex-none rounded-full"
        style={{ backgroundColor: dot }}
      />
      <span className="min-w-0 flex-1">
        <span data-part className="block text-compact font-semibold text-pretty text-ink">
          {title}
        </span>
        {sub && (
          <span data-part className="mt-px block text-badge leading-[1.45] text-pretty text-muted">
            {sub}
          </span>
        )}
        {item.who && (
          <span data-part className="mt-px block text-[11px] text-subtle">
            {item.who}
          </span>
        )}
      </span>
      <span data-part className="text-[11px] whitespace-nowrap text-subtle tnum">
        {formatDate(item.date)}
      </span>
    </li>
  );
}
