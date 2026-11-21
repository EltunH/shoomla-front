import { useQueries } from '@tanstack/react-query';
import { Sprout, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { lossReasonName, useLossReasonsQuery } from '@/features/registry';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatDateLong,
  formatMoney,
  formatNumber,
  formatOneDecimal,
  formatTons,
} from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { isNoRoute, plantingKeys, plantingsApi } from '../api/plantingsApi';
import { usePlantingCardQuery } from '../api/usePlantingQueries';
import { lossRows } from '../format';
import type { Planting, PlantingLoss, PlantingSeason } from '../types';
import { useLossBadge } from '../hooks/useLossBadge';

type ReplantHandler = ((loss: PlantingLoss) => void) | undefined;

function SeasonCard({ season }: { season: PlantingSeason }) {
  const { t } = useTranslation();
  const margin =
    season.marginState === 'VALUE' && season.marginQepik !== null
      ? formatMoney(season.marginQepik)
      : t(
          season.marginState === 'NO_COST'
            ? 'plantings.history.noCost'
            : 'plantings.history.pending',
        );
  return (
    <div className="rounded-[10px] border border-hairline px-[11px] py-[10px]">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-body font-bold tnum">{season.year}</span>
        <span
          className={cn(
            'inline-block rounded-full px-[10px] py-[3px] text-badge font-semibold',
            season.status === 'DONE'
              ? 'bg-brand-100 text-brand-700'
              : 'bg-progress-soft text-progress',
          )}
        >
          {t(`plantings.history.seasonStatus.${season.status}`)}
        </span>
      </div>
      <p className="text-[17px] font-bold text-brand-700 tnum">
        {formatTons(season.harvestGram)}{' '}
        {season.yieldPerHaE1 !== null && (
          <span className="text-[11px] font-medium text-muted">
            {t('plantings.history.perHa', { value: formatOneDecimal(season.yieldPerHaE1) })}
          </span>
        )}
      </p>
      <p className="mt-[5px] flex justify-between gap-1.5 text-[11px]">
        <span className="text-subtle">{t('plantings.history.income')}</span>
        <span className="font-semibold tnum">
          {season.incomeQepik === null ? '—' : formatMoney(season.incomeQepik)}
        </span>
      </p>
      <p className="flex justify-between gap-1.5 text-[11px]">
        <span className="text-subtle">{t('plantings.history.margin')}</span>
        <span className="font-semibold text-brand-700 tnum">{margin}</span>
      </p>
    </div>
  );
}

function PlantingLosses({
  farmId,
  planting,
  onReplant,
  onVoid,
}: {
  farmId: string;
  planting: Planting;
  onReplant: ReplantHandler;
  onVoid: ReplantHandler;
}) {
  const { t } = useTranslation();
  const card = usePlantingCardQuery(farmId, planting.id);
  const reasons = useLossReasonsQuery(farmId);
  if (card.isPending) return <Skeleton className="h-4 w-2/3" />;
  if (card.isError) return <ErrorState error={card.error} onRetry={() => void card.refetch()} />;
  // A system reason by its row's label (D-f1); a user reason, an unknown id or none by the text it was written with.
  const reasonOf = (loss: PlantingLoss) => {
    const row = reasons.data?.find((item) => item.id === loss.lossReasonId);
    return row && row.systemKey !== null ? lossReasonName(row, t) : loss.reason;
  };
  return (
    <ul className="flex flex-col gap-1">
      {card.data.losses.map((loss) => (
        <li
          key={loss.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-ink-3 tnum"
        >
          <span className="font-semibold text-ink-2">
            {/* A move is a loss with `movedToPlantingId`: the app's own text, not the stored one (Y-08, P:13644). */}
            {loss.movedToPlantingId === null
              ? t('plantings.history.loss', {
                  qty: formatNumber(loss.qty),
                  reason: reasonOf(loss),
                })
              : t('plantings.history.moved', { qty: formatNumber(loss.qty) })}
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
          {/* Replant needs the loss rows (P:13519); a filled loss or a move has nothing to replant (P:10602). */}
          {onReplant &&
            loss.filledOn === null &&
            loss.fromRow !== null &&
            loss.movedToPlantingId === null && (
              <button
                type="button"
                onClick={() => onReplant(loss)}
                title={t('plantings.history.replantHint')}
                className="inline-flex flex-none items-center gap-[5px] rounded-chip border border-brand-200 bg-brand-50 px-[10px] py-[3px] text-[11px] font-bold text-brand-700 hover:bg-brand-100 pointer-coarse:min-h-11"
              >
                <Sprout aria-hidden className="size-3" />
                {t('plantings.history.replant')}
              </button>
            )}
          {/* A wrong loss is voided while it is not filled (P:723 `!L.filledBy`); a move is not a loss (AN-36). */}
          {onVoid && loss.filledOn === null && loss.movedToPlantingId === null && (
            <button
              type="button"
              onClick={() => onVoid(loss)}
              title={t('plantings.lossVoid.trash')}
              aria-label={t('plantings.lossVoid.trash')}
              className="inline-flex flex-none items-center rounded-chip border border-danger-border bg-surface px-2 py-[3px] text-danger hover:brightness-[0.955] pointer-coarse:min-h-11"
            >
              <Trash2 aria-hidden className="size-3" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * «Tarixçə» V5c (P:1166-1187): per planting with seasons or losses, its season cards (AN-134) and its loss lines (kept
 * here per owner OQ-9 a until the land row detail, LND-14, exists).
 */
export function PlantingHistory({
  farmId,
  plantings,
  varietyName,
  onReplant,
  onVoid,
}: {
  farmId: string;
  plantings: Planting[];
  varietyName: (varietyId: string, stored?: string | null) => string;
  onReplant: ReplantHandler;
  /** The trash icon of an open loss: the void dialog (P:723). */
  onVoid: ReplantHandler;
}) {
  const { t } = useTranslation();
  const lossBadge = useLossBadge();
  const seasons = useQueries({
    queries: plantings.map((planting) => ({
      queryKey: plantingKeys.plantingSeasons(farmId, planting.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        plantingsApi.plantingSeasons(farmId, planting.id, signal),
    })),
  });
  if (seasons.some((query) => query.isPending)) return <Skeleton className="h-16" />;
  // The season history is a read the backend lacks (AN-134, BR-39): its 404 / 422 is no history; another failure shows
  // its error above the loss lines, which stay (BW8f1).
  const failed = seasons.find((query) => query.isError && !isNoRoute(query.error));
  const error = failed && <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;

  // `lostCount` adds the moves too (backend), so a planting with only a move is listed.
  const items = plantings
    .map((planting, index) => ({ planting, seasons: seasons[index]?.data ?? [] }))
    .filter(({ planting, seasons: list }) => list.length > 0 || planting.lostCount > 0);
  if (items.length === 0) {
    return (
      <>
        {error}
        <p className="rounded-[10px] border border-hairline bg-canvas px-[13px] py-[11px] text-label leading-[1.55] text-muted">
          {t('plantings.history.empty')}
        </p>
      </>
    );
  }
  return (
    <>
      {error}
      <ul className="flex flex-col gap-3">
        {items.map(({ planting, seasons: list }) => {
          const badge = lossBadge(planting);
          return (
            <li key={planting.id} className="flex flex-col gap-2">
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-body font-bold">
                  {varietyName(planting.varietyId, planting.varietyName)}
                </span>
                {badge && (
                  <span className="rounded-md bg-danger-soft px-[7px] py-px text-caption font-bold text-danger-strong tnum">
                    {badge}
                  </span>
                )}
              </p>
              {list.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
                  {list.map((season) => (
                    <SeasonCard key={season.year} season={season} />
                  ))}
                </div>
              )}
              {planting.lostCount > 0 && (
                <PlantingLosses
                  farmId={farmId}
                  planting={planting}
                  onReplant={onReplant}
                  onVoid={onVoid}
                />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
