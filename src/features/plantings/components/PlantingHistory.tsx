import { Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateLong, formatNumber } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { usePlantingCardQuery } from '../api/usePlantingQueries';
import { lossRows } from '../format';
import type { Planting, PlantingLoss } from '../types';

type ReplantHandler = ((loss: PlantingLoss) => void) | undefined;

function PlantingLosses({
  farmId,
  planting,
  name,
  onReplant,
}: {
  farmId: string;
  planting: Planting;
  name: string;
  onReplant: ReplantHandler;
}) {
  const { t } = useTranslation();
  const card = usePlantingCardQuery(farmId, planting.id);
  return (
    <li className="rounded-card-sm border border-divider px-3 py-[10px]">
      <p className="flex flex-wrap items-center gap-2">
        <span className="text-control font-bold text-ink">{name}</span>
        <span className="rounded-md bg-danger-soft px-1.5 py-px text-caption font-bold text-danger-strong">
          {t('plantings.card.lossBadge', { count: planting.lostCount })}
        </span>
      </p>
      {card.isPending && <Skeleton className="mt-2 h-4 w-2/3" />}
      {card.isError && <ErrorState error={card.error} onRetry={() => void card.refetch()} />}
      {card.isSuccess && (
        <ul className="mt-1.5 flex flex-col gap-1">
          {card.data.losses.map((loss) => (
            <li
              key={loss.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-ink-3 tnum"
            >
              <span className="font-semibold text-ink-2">
                {t('plantings.history.loss', { qty: formatNumber(loss.qty), reason: loss.reason })}
              </span>
              {loss.fromRow !== null && (
                <span>{t('plantings.history.rows', { rows: lossRows(loss) })}</span>
              )}
              <span className="text-subtle">{formatDate(loss.lossDate)}</span>
              {loss.filledOn !== null && (
                <span className="text-brand-700">
                  {t('plantings.history.filled', { date: formatDateLong(loss.filledOn) })}
                </span>
              )}
              {/* Replant needs the loss rows (P:13519); a filled loss has nothing to replant (P:10602). */}
              {onReplant && loss.filledOn === null && loss.fromRow !== null && (
                <button
                  type="button"
                  onClick={() => onReplant(loss)}
                  title={t('plantings.history.replantHint')}
                  className="inline-flex flex-none items-center gap-[5px] rounded-chip border border-brand-200 bg-brand-50 px-[10px] py-[3px] text-[11px] font-bold text-brand-700 hover:bg-brand-100 pointer-coarse:min-h-10"
                >
                  <Sprout aria-hidden className="size-3" />
                  {t('plantings.history.replant')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * «Tarixçə» V5c, iteration 1: the losses of each planting. Yearly season figures per planting were dropped by the
 * backend (Q1, PLANTINGS_SPEC P-38), so only losses are listed.
 */
export function PlantingHistory({
  farmId,
  plantings,
  varietyName,
  onReplant,
}: {
  farmId: string;
  plantings: Planting[];
  varietyName: (varietyId: string) => string;
  onReplant: ReplantHandler;
}) {
  const { t } = useTranslation();
  const withLosses = plantings.filter((planting) => planting.lostCount > 0);
  if (withLosses.length === 0) {
    return <p className="text-compact leading-normal text-muted">{t('plantings.history.empty')}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {withLosses.map((planting) => (
        <PlantingLosses
          key={planting.id}
          farmId={farmId}
          planting={planting}
          name={varietyName(planting.varietyId)}
          onReplant={onReplant}
        />
      ))}
    </ul>
  );
}
