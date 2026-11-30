import { Pencil, Waves } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import type { Lake } from '@/features/land';
import { cn } from '@/shared/lib/cn';
import { dimensionsText, sumHoursText, volumeText } from '../format';
import { useFarmLookups } from '../hooks/useFarmLookups';
import type { LakeWater } from '../schemas';

/** P:10313 `_lkSt`: Aktiv green, Tikilir amber, Plan grey. */
const STATUS_TONE = {
  ACTIVE: 'bg-brand-50 text-brand-700',
  UNDER_CONSTRUCTION: 'bg-warning-tint text-warning',
  PLANNED: 'bg-divider text-ink-3',
} as const;

function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-[3px] text-[11px] font-bold tracking-[.03em] text-muted uppercase">
        {label}
      </div>
      {children}
    </div>
  );
}

type LakeCardProps = {
  lake: Lake;
  water: LakeWater | undefined;
  /** The farm label under the name, «Bütün bağlar» only (P:2485 `g.showFarm`). */
  farmName: string | null;
  canWrite: boolean;
  onEdit: (lake: Lake) => void;
};

/**
 * One lake card (P:2483-2499, P:10316-10322): name, stage, volume (the backend's, typed or from the dimensions), how it
 * fills, the kvartals it waters and this year's hours (`/v1/irrigation/lakes`), the note, «Redaktə».
 */
export function LakeCard({ lake, water, farmName, canWrite, onEdit }: LakeCardProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(lake.farmId));
  const lookups = useFarmLookups(lake.farmId);
  // AN-320: the kinds in the chosen order; without them the free text (P:10316 `g.source`).
  const sources = lake.sources?.length
    ? lake.sources.map((kind) => t(`irrigation.lakes.sources.${kind}`))
    : lake.source
      ? [lake.source]
      : [];
  // Active kvartals only, in the backend's order (P:10314 drops the archived ones).
  const served = (water?.parcelIds ?? []).flatMap((parcelId) => {
    const parcel = lookups.parcels.find((item) => item.id === parcelId);
    return parcel ? [lookups.parcelName(parcel.id, parcel.position)] : [];
  });
  const hoursMilli = water?.yearHoursMilli ?? 0;

  return (
    <li className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-[9px]">
          <span className="flex size-[34px] flex-none items-center justify-center rounded-control bg-info-tint">
            <Waves aria-hidden className="size-[18px] text-info-accent" />
          </span>
          <div className="min-w-0">
            <div data-lake-name className="text-card-title font-bold text-ink">
              {lake.name}
            </div>
            {farmName && <div className="text-badge text-muted">{farmName}</div>}
          </div>
        </div>
        <span
          className={cn(
            'inline-flex flex-none items-center rounded-full px-[10px] py-[3px] text-[11px] font-bold',
            STATUS_TONE[lake.status],
          )}
        >
          {t(`irrigation.lakes.status.${lake.status}`)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-[10px]">
        <Part label={t('irrigation.lakes.volume')}>
          <div
            className={cn(
              'text-[16px] font-bold tabular-nums',
              lake.volumeMilli ? 'text-ink' : 'text-warning',
            )}
          >
            {lake.volumeMilli
              ? t('irrigation.lakes.volumeValue', { volume: volumeText(lake.volumeMilli) })
              : t('irrigation.lakes.notSet')}
          </div>
          {lake.dimensions && (
            <div className="text-[11px] text-muted tabular-nums">
              {t('irrigation.lakes.dimensions', { dims: dimensionsText(lake.dimensions) })}
            </div>
          )}
        </Part>
      </div>
      <Part label={t('irrigation.lakes.source')}>
        {sources.length > 0 ? (
          <div className="flex flex-wrap gap-[6px]">
            {sources.map((source) => (
              <span
                key={source}
                className="rounded-chip bg-info-tint px-[9px] py-[3px] text-label font-semibold text-info"
              >
                {source}
              </span>
            ))}
          </div>
        ) : (
          <div className="text-compact text-muted">{t('irrigation.lakes.notSet')}</div>
        )}
      </Part>
      <Part label={t('irrigation.lakes.serves')}>
        <div
          className={cn(
            'text-compact leading-[1.5]',
            served.length > 0 ? 'text-ink-2' : 'text-muted',
          )}
        >
          {served.length > 0 ? served.join(' · ') : t('irrigation.lakes.noParcels', vars)}
        </div>
      </Part>
      {lake.note && <div className="text-label leading-[1.5] text-ink-3">{lake.note}</div>}
      <div className="mt-1 flex items-baseline justify-between gap-[10px] border-t border-divider pt-[10px]">
        <span className="text-label text-muted">{t('irrigation.lakes.yearHours')}</span>
        <span className="text-input font-bold text-ink tabular-nums">
          {hoursMilli > 0
            ? t('irrigation.hours', { hours: sumHoursText(hoursMilli) })
            : t('irrigation.lakes.noYearHours')}
        </span>
      </div>
      {canWrite && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onEdit(lake)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-[6px] rounded-control border border-border bg-surface px-[14px] text-compact font-semibold text-ink-2 hover:bg-canvas"
          >
            <Pencil aria-hidden className="size-[13px]" />
            {t('irrigation.lakes.edit')}
          </button>
        </div>
      )}
    </li>
  );
}
