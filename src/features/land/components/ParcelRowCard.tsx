import { MoveHorizontal, Package, Sprout, Trash2 } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatDateLong, formatMetres, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelRowQuery } from '../api/useLandQueries';
import type { Parcel, ParcelRowDetail, ParcelRowLoss, PlantingPreset } from '../types';

type Variety = ParcelRowDetail['split'][number];

const CAPTION = 'mb-[7px] text-caption font-bold tracking-[.03em] text-subtle';

function Dot({ color }: { color: string | null }) {
  return (
    <span
      aria-hidden
      className={cn('size-2.5 flex-none rounded-[3px]', color === null && 'bg-disabled')}
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}

function Caption({ head, tail, className }: { head: string; tail: string; className?: string }) {
  return (
    <p className={cn(CAPTION, className)}>
      <span>{head.toLocaleUpperCase('az')}</span>{' '}
      <span className="font-medium text-disabled">{tail}</span>
    </p>
  );
}

function Stat({
  label,
  value,
  tone,
  note,
}: {
  label: string;
  value: string;
  tone?: string;
  note?: string;
}) {
  return (
    <div>
      <dt className="text-[11px] text-subtle">{label}</dt>
      <dd className={cn('mt-px text-modal-title font-bold tnum', tone ?? 'text-ink')}>
        {value}
        {note && ' '}
        {note && <span className="mt-px block text-caption font-normal text-subtle">{note}</span>}
      </dd>
    </div>
  );
}

function SortChip({ variety }: { variety: Variety }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[7px] border border-brand-100 bg-surface px-[9px] py-[3px]">
      <Dot color={variety.color} />
      <span className="text-badge font-semibold text-ink">{variety.name}</span>{' '}
      <span className="text-[11px] font-bold text-brand-600 tnum">
        {t('land.rowCard.times', { n: formatNumber(variety.trees) })}
      </span>
    </span>
  );
}

type LossHandler = ((loss: ParcelRowLoss) => void) | undefined;

/** «İTKİ TARİXÇƏSİ» (P:716-727, P:10756-10758); the buttons as Əkmələr › Tarixçə (PlantingHistory, Q58 a). */
function LossHistory({
  losses,
  onReplant,
  onVoid,
}: {
  losses: ParcelRowLoss[];
  onReplant: LossHandler;
  onVoid: LossHandler;
}) {
  const { t } = useTranslation();
  if (losses.length === 0) return null;
  return (
    <>
      <Caption
        head={t('land.rowCard.lossCaption')}
        tail={t('land.rowCard.lossTail')}
        className="mb-[5px]"
      />
      <ul className="mb-[15px] flex flex-col gap-1">
        {losses.map((loss) => {
          const split =
            loss.fromRow !== null && loss.toRow !== null && loss.toRow > loss.fromRow
              ? ` ${t('land.rowCard.lossSplit', { from: loss.fromRow, to: loss.toRow })}`
              : '';
          const isFilled = loss.filledByPlantingId !== null || loss.filledOn !== null;
          const filled = !isFilled
            ? ''
            : ` ${
                loss.filledOn === null
                  ? t('land.rowCard.lossFilled')
                  : t('land.rowCard.lossFilledOn', { date: formatDateLong(loss.filledOn) })
              }`;
          const text =
            [
              `−${formatNumber(loss.qty)} ${loss.varietyName}${split}`,
              loss.reason,
              formatDateLong(loss.lossDate),
              ...(loss.who ? [loss.who] : []),
            ].join(' · ') + filled;
          // A filled loss has nothing to replant or void; a move is not a loss (Q58 a, AN-36).
          const isOpen = !isFilled && loss.movedToParcelId === null;
          return (
            <li key={loss.id} data-testid="row-loss" className="flex flex-wrap items-center gap-2">
              <span className="min-w-[180px] flex-1 text-[11.5px] leading-[1.5] text-danger-strong tnum">
                {text}
              </span>{' '}
              {isOpen && onReplant && (
                <button
                  type="button"
                  onClick={() => onReplant(loss)}
                  title={t('land.rowCard.replantHint')}
                  className="inline-flex flex-none items-center gap-[5px] rounded-[7px] border border-brand-200 bg-brand-50 px-[10px] py-[3px] text-[11px] font-bold text-brand-700 pointer-coarse:min-h-11"
                >
                  <Sprout aria-hidden className="size-3" />
                  {t('land.rowCard.replant')}
                </button>
              )}
              {isOpen && onVoid && (
                <button
                  type="button"
                  onClick={() => onVoid(loss)}
                  title={t('land.rowCard.voidHint')}
                  aria-label={t('land.rowCard.voidHint')}
                  className="inline-flex flex-none items-center rounded-[7px] border border-danger-border bg-surface px-2 py-[3px] text-danger pointer-coarse:min-h-11"
                >
                  <Trash2 aria-hidden className="size-3" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function RowDetail({
  detail,
  term,
  onAddPlanting,
  onReplant,
  onVoid,
}: {
  detail: ParcelRowDetail;
  term: string;
  onAddPlanting: ((preset: PlantingPreset) => void) | undefined;
  onReplant: LossHandler;
  onVoid: LossHandler;
}) {
  const { t } = useTranslation();
  const lower = term.toLocaleLowerCase('az');
  const length = formatMetres(detail.lengthCm);
  const trees = formatNumber(detail.trees);
  const sections = detail.sections ?? [];
  // P:10782: one column on a phone; three or more sections fill 200px tracks; else one column each.
  const columns =
    sections.length >= 3
      ? 'repeat(auto-fit,minmax(200px,1fr))'
      : `repeat(${String(Math.max(1, sections.length))},1fr)`;
  return (
    <>
      <dl className="mb-[13px] flex flex-wrap gap-[22px] border-b border-divider pb-[13px]">
        <Stat
          label={t('land.rowCard.trees')}
          value={detail.approximate ? t('land.rowCard.approx', { value: trees }) : trees}
          tone="text-brand-700"
          note={
            detail.planted
              ? undefined
              : t('land.rowCard.capacity', { capacity: formatNumber(detail.capacity) })
          }
        />
        <Stat label={t('land.rowCard.length')} value={`${length} m`} />
        <Stat
          label={t('land.rowCard.sectionCount', { term })}
          value={
            detail.sections === null ? t('land.rowCard.noSectionsValue') : String(sections.length)
          }
        />
      </dl>
      <Caption
        head={t('land.rowCard.sectionsCaption', { term })}
        tail={t('land.rowCard.sectionsTail', { term3: lower })}
      />
      {detail.sections === null ? (
        <div className="mb-3.5 flex items-center gap-2 rounded-[9px] border border-caution-border bg-caution-tint px-3 py-[9px]">
          <MoveHorizontal aria-hidden className="size-[15px] flex-none text-caution" />
          <span className="text-label text-caution-ink">
            {t('land.rowCard.noSections', { length, Term3: term })}
          </span>
        </div>
      ) : (
        <div
          data-testid="row-sections"
          className="mb-3.5 grid grid-cols-1 gap-2 md:grid-cols-[var(--cols)]"
          style={{ '--cols': columns } as CSSProperties}
        >
          {sections.map((section) => {
            const planted = section.varieties.length > 0;
            const sectionLength = formatMetres(section.lengthCm);
            return (
              <div
                key={section.index}
                data-testid="row-section"
                className="rounded-[10px] border border-brand-100 bg-brand-50 px-3 py-[9px]"
              >
                <div className="mb-[7px] flex items-baseline justify-between gap-2">
                  <span className="text-label font-bold text-brand-700">
                    {t('land.rows.emptySection', {
                      ordinal: formatOrdinalAz(section.index),
                      n: section.index,
                      term: lower,
                    })}
                  </span>{' '}
                  <span className="flex-none text-caption font-semibold text-subtle tnum">
                    {planted
                      ? t('land.rowCard.tileLive', {
                          length: sectionLength,
                          prefix: section.approximate ? '≈' : '',
                          trees: formatNumber(section.trees),
                        })
                      : t('land.rowCard.tileCapacity', {
                          length: sectionLength,
                          capacity: formatNumber(section.capacity),
                        })}
                  </span>
                </div>{' '}
                <div className="flex flex-wrap gap-1.5">
                  {section.varieties.map((variety) => (
                    <SortChip key={variety.name} variety={variety} />
                  ))}
                  {!planted &&
                    (onAddPlanting ? (
                      <button
                        type="button"
                        onClick={() =>
                          // Owner Q124 a: that section, this row only (the prototype fills every row, P:10775).
                          onAddPlanting({
                            sectionIndex: section.index,
                            fromRow: detail.row,
                            toRow: detail.row,
                          })
                        }
                        className="inline-flex items-center gap-[5px] rounded-[7px] bg-surface px-[9px] py-1 text-caption font-bold text-warning shadow-[inset_0_0_0_1px_var(--color-warning-ring)]"
                      >
                        <Sprout aria-hidden className="size-[11px]" />
                        {t('land.rowCard.plant')}
                      </button>
                    ) : (
                      // Owner Q125 a: a reader keeps the fact, without the write button.
                      <span className="inline-flex items-center gap-[5px] rounded-[7px] bg-surface px-[9px] py-1 text-caption font-bold text-warning shadow-[inset_0_0_0_1px_var(--color-warning-ring)]">
                        <Sprout aria-hidden className="size-[11px]" />
                        {t('land.rowCard.empty')}
                      </span>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {detail.split.length === 0 ? (
        <p data-testid="row-no-sort" className="mb-[15px] text-label text-muted">
          <Trans
            i18nKey="land.rowCard.noSort"
            components={{ b: <b className="font-semibold text-warning" /> }}
          />
        </p>
      ) : (
        <>
          <Caption head={t('land.rowCard.splitCaption')} tail={t('land.rowCard.splitTail')} />
          <div className="mb-[15px] flex flex-wrap gap-2">
            {detail.split.map((variety) => (
              <div
                key={variety.name}
                data-testid="row-split"
                className="flex items-center gap-2 rounded-[9px] border border-divider bg-canvas px-3 py-[7px]"
              >
                <Dot color={variety.color} />
                <span className="text-compact font-semibold text-ink">{variety.name}</span>{' '}
                <span className="text-label font-bold text-brand-600 tnum">
                  {t('land.rowCard.times', { n: formatNumber(variety.trees) })}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      <LossHistory losses={detail.losses} onReplant={onReplant} onVoid={onVoid} />
    </>
  );
}

/**
 * Row card «Cərgə N» (P:661-715, P:10748-10791) from AN-188: stats, the sections the row reaches with their live
 * sorts, the sort split. Desktop: grid column 1 row 2 under the attribute card; phone: after the rows card.
 */
export function ParcelRowCard({
  parcel,
  row,
  onAddPlanting,
  onReplant,
  onVoid,
  materials,
}: {
  parcel: Parcel;
  row: number;
  onAddPlanting: ((preset: PlantingPreset) => void) | undefined;
  onReplant: LossHandler;
  onVoid: LossHandler;
  /** «MATERİALLAR — cərgənin payı» from the materials module (page slot). */
  materials: ReactNode;
}) {
  const { t } = useTranslation();
  const { level3 } = useTerm(parcel.farmId);
  const query = useParcelRowQuery(parcel.farmId, parcel.id, row);
  return (
    <Card data-testid="row-card" className="min-w-0 p-[18px]">
      <h2 className="mb-1 flex items-center gap-2 text-input font-semibold text-ink">
        <Package aria-hidden className="size-4 text-brand-600" />
        {t('land.rowCard.title', { n: row })}
      </h2>
      <p className="mb-3 text-badge text-subtle">
        {t('land.rowCard.subtitle', { term: level3.toLocaleLowerCase('az') })}
      </p>
      {query.isPending && <ListSkeleton rows={3} />}
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {query.isSuccess && (
        <>
          <RowDetail
            detail={query.data}
            term={level3}
            onAddPlanting={onAddPlanting}
            onReplant={onReplant}
            onVoid={onVoid}
          />
          {materials}
        </>
      )}
    </Card>
  );
}
