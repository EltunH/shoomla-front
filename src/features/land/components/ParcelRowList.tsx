import { Rows3, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatMetres, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelRowListQuery, useVarietyFinderQuery } from '../api/useLandQueries';
import { useSelectedRow } from '../hooks/useSelectedRow';
import { useSortFinderStore } from '../store/useSortFinderStore';
import type { Parcel, ParcelRowLine, PlantingPreset } from '../types';

// Prompt chip of the attribute card and button of the banner (P:572-574, P:642): inset 1px #fcd34d, #b45309.
const PROMPT = 'shadow-[inset_0_0_0_1px_var(--color-warning-ring)] font-bold text-warning';

/**
 * «{n}-ci seksiya boşdur — əkmə qeyd et» chips under the attribute grid (P:571-577, P:10717-10720): one per section no
 * planting touches, from the API. A writer's chip opens the drawer on that section over every row; others read the
 * text only (owner Q125 a).
 */
export function EmptySectionChips({
  parcel,
  onAddPlanting,
}: {
  parcel: Parcel;
  onAddPlanting: ((preset: PlantingPreset) => void) | undefined;
}) {
  const { t } = useTranslation();
  const { level3 } = useTerm(parcel.farmId);
  const list = useParcelRowListQuery(parcel.farmId, parcel.id);
  const sections = list.data?.emptySections ?? [];
  if (sections.length === 0) return null;
  const term = level3.toLocaleLowerCase('az');
  return (
    <div className="flex flex-wrap gap-[7px]">
      {sections.map((index) => {
        const section = t('land.rows.emptySection', {
          ordinal: formatOrdinalAz(index),
          n: index,
          term,
        });
        const className = `flex items-center gap-1.5 rounded-lg bg-warning-tint px-[11px] py-1.5 text-badge ${PROMPT}`;
        return onAddPlanting ? (
          <button
            key={index}
            type="button"
            className={className}
            onClick={() =>
              onAddPlanting({ sectionIndex: index, fromRow: 1, toRow: parcel.rowCount })
            }
          >
            <Sprout aria-hidden className="size-3" />
            {t('land.rows.emptySectionAdd', { section })}
          </button>
        ) : (
          <span key={index} className={className}>
            <Sprout aria-hidden className="size-3" />
            {t('land.rows.emptySectionText', { section })}
          </span>
        );
      })}
    </div>
  );
}

function RowLine({
  line,
  selected,
  match,
  onSelect,
}: {
  line: ParcelRowLine;
  selected: boolean;
  /** The sort finder pick (P:10657): true rings the row, false dims it, null (no pick or no answer yet) neither. */
  match: boolean | null;
  onSelect: () => void;
}) {
  const { t } = useTranslation();
  const length = formatMetres(line.lengthCm);
  const label =
    line.state === 'EMPTY'
      ? t('land.rows.unsorted')
      : line.state === 'CLEARED'
        ? t('land.rows.cleared', {
            names: line.previous.slice(0, 2).join(', '),
            more:
              line.previous.length > 2
                ? t('land.rows.clearedMore', { count: line.previous.length - 2 })
                : '',
          })
        : line.varieties.map((item) => item.name).join(', ');
  const meta = [
    line.state === 'EMPTY'
      ? t('land.rows.metaCapacity', { length, capacity: formatNumber(line.capacity) })
      : t('land.rows.metaLive', { length, trees: formatNumber(line.liveTrees) }),
    line.lossTotal > 0 && t('land.rows.metaLoss', { loss: formatNumber(line.lossTotal) }),
  ]
    .filter(Boolean)
    .join(' · ');
  const color = line.varieties[0]?.color ?? null;
  return (
    <li>
      <button
        type="button"
        data-testid="row-line"
        data-row={line.row}
        data-match={match === null ? undefined : String(match)}
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
        className={cn(
          // No hover tint: the prototype row has none (P:10657); the pick is the only fill.
          'flex w-full items-center gap-[9px] rounded-lg px-[10px] py-2 text-start',
          selected && 'bg-brand-50',
          match === true && 'shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]',
          match === false && 'opacity-40',
        )}
      >
        <span
          data-dot
          data-state={line.state}
          aria-hidden
          className={cn(
            'size-[9px] flex-none rounded-[2px]',
            line.state === 'CLEARED' && 'bg-divider shadow-[inset_0_0_0_1px_var(--color-disabled)]',
            line.state !== 'CLEARED' && color === null && 'bg-disabled',
          )}
          style={line.state === 'PLANTED' && color ? { backgroundColor: color } : undefined}
        />
        <span data-part className="flex-none text-compact font-semibold text-ink tnum">
          {t('land.rows.single', { from: line.row })}
        </span>
        <span
          data-part
          className={cn(
            'min-w-0 flex-1 truncate text-compact',
            line.state === 'EMPTY' && 'text-disabled',
            line.state === 'CLEARED' && 'text-subtle italic',
            line.state === 'PLANTED' && 'text-ink-3',
          )}
        >
          {label}
        </span>
        <span data-part className="flex-none text-label font-semibold text-muted tnum">
          {meta}
        </span>
      </button>
    </li>
  );
}

/**
 * «Cərgələr → sort» rows card (P:636-660, P:10636-10670): one line per row from AN-19, the empty-row banner whose
 * button is the head «Əkmə qeyd et» (writers only, owner Q125 a), and the row pick that opens the row card.
 */
export function ParcelRowList({
  parcel,
  onAddPlanting,
}: {
  parcel: Parcel;
  onAddPlanting: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const list = useParcelRowListQuery(parcel.farmId, parcel.id);
  const selection = useSelectedRow(parcel.rowCount);
  const emptyRows = list.data?.emptyRowCount ?? 0;
  // The finder's picked sort rings exactly the rows of this kvartal's hit runs (owner Q113 a; the prototype matches the
  // row text, P:10657), also with the panel closed (I-5); nothing while the answer is on its way or failed.
  const variety = useSortFinderStore((state) => state.variety);
  const finder = useVarietyFinderQuery(parcel.farmId, variety, variety !== null);
  const runs = finder.isSuccess
    ? (finder.data.hits.find((hit) => hit.parcelId === parcel.id)?.rows ?? [])
    : null;
  const matchOf = (row: number) =>
    variety === null || runs === null
      ? null
      : runs.some((run) => row >= run.fromRow && row <= run.toRow);

  return (
    // Desktop: spans two grid rows and stretches to the left column; the list scrolls inside (prototype grid-area
    // 1/2/span 2 with an absolutely inset 18px body). Phone: the list is at most 330px high (P:646).
    // No own minimum height: the card ends with the attribute card, as the prototype's grid rows «420px 0px» (gate G-1).
    <Card className="md:relative md:row-span-2 md:self-stretch">
      <div className="flex flex-col p-[18px] md:absolute md:inset-0">
        <div className="mb-1 flex items-center gap-2">
          <h2 className="flex items-center gap-2 text-input font-semibold text-ink">
            <Rows3 aria-hidden className="size-4 text-brand-600" />
            {t('land.rows.title')}
          </h2>
          <span className="ms-auto text-end text-[11px] font-semibold text-subtle tnum">
            {t('land.rows.caption', { startPoint: parcel.startPoint })}
          </span>
        </div>
        {emptyRows > 0 && (
          <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-warning-soft bg-warning-tint py-[5px] ps-[11px] pe-1.5">
            <span className="min-w-0 flex-1 truncate text-badge text-[#a16207]">
              {onAddPlanting
                ? t('land.rows.emptyRows', { count: emptyRows })
                : t('land.rows.emptyRowsText', { count: emptyRows })}
            </span>
            {onAddPlanting && (
              <button
                type="button"
                onClick={onAddPlanting}
                className={`flex flex-none items-center gap-1.5 rounded-[7px] bg-surface px-[9px] py-[5px] text-[11px] ${PROMPT}`}
              >
                <Sprout aria-hidden className="size-3" />
                {t('land.detail.addPlanting')}
              </button>
            )}
          </div>
        )}
        <p className="mb-3 text-badge text-subtle tnum">{t('land.rows.hint')}</p>
        <div className="min-h-0 flex-1 overflow-y-auto max-md:max-h-[330px]">
          {list.isPending && <ListSkeleton rows={3} />}
          {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
          {list.isSuccess && (
            <ul className="flex flex-col gap-0.5">
              {list.data.rows.map((line) => (
                <RowLine
                  key={line.row}
                  line={line}
                  selected={selection.row === line.row}
                  match={matchOf(line.row)}
                  onSelect={() => selection.select(line.row)}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
