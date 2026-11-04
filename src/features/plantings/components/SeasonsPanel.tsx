import type { TFunction } from 'i18next';
import { CalendarRange } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProductName } from '@/features/land';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKg, formatMoney, formatPerKg } from '@/shared/lib/format';
import { ComingSoon, ErrorState, Skeleton } from '@/shared/ui';
import { useSeasonMayaQuery } from '../api/usePlantingQueries';
import type { Season, SeasonMaya } from '../types';
import { CloseSeasonDialog } from './CloseSeasonDialog';
import { ReopenSeasonDialog } from './ReopenSeasonDialog';

// Sort table grid of the prototype (P:912-913).
const GRID =
  'grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.9fr)] gap-2 ps-[33px] pe-3';
// The prototype keeps the six columns on a phone (P:912); real figures are wider than its «0 kq», so they wrap
// inside their cell instead of running into the next one.
const NUMBER = 'tnum [overflow-wrap:anywhere]';
const SMALL_BUTTON =
  'min-h-10 rounded-[8px] border bg-surface px-3 text-label disabled:cursor-not-allowed';

type SeasonsPanelProps = {
  farmId: string;
  farmName: string;
  seasons: Season[];
  /** Planted variety ids on the parcels of a product, sorted by name. */
  varietiesOf: (productId: string) => string[];
  varietyName: (varietyId: string) => string;
  canManage: boolean;
};

// TFunction, not ReturnType<typeof useTranslation>['t']: the latter is too deep for tsc with the full key set.
const rangeOf = (season: Season, t: TFunction) =>
  season.endOn
    ? t('plantings.season.rangeClosed', {
        start: formatDate(season.startOn),
        end: formatDate(season.endOn),
      })
    : t('plantings.season.rangeOpen', { start: formatDate(season.startOn) });

function VarietyRows({
  maya,
  varietyIds,
  varietyName,
}: {
  maya: SeasonMaya;
  varietyIds: string[];
  varietyName: (varietyId: string) => string;
}) {
  const { t } = useTranslation();
  const soon = t('common.soon');
  // Planted varieties, plus any variety the backend reports figures for (harvested, then removed), so the rows add up
  // to the header totals.
  const ids = [...new Set([...varietyIds, ...maya.varieties.map((row) => row.varietyId)])];
  return ids.map((varietyId) => {
    const row = maya.varieties.find((item) => item.varietyId === varietyId);
    const harvest = formatKg(row?.harvestGram ?? 0);
    return (
      <div
        key={varietyId}
        className={cn(GRID, 'min-h-11 items-center border-t border-hairline py-2 text-compact')}
      >
        <span className="font-semibold [overflow-wrap:anywhere]">{varietyName(varietyId)}</span>
        {/* Harvest windows and «yığım bitdi» are not in the backend (AN-43). */}
        <span title={soon} className="text-label text-subtle tnum">
          —
        </span>
        <span title={soon} className="text-badge font-bold text-subtle">
          —
        </span>
        <span className={NUMBER}>
          {row && row.youngHarvestGram > 0
            ? t('plantings.season.harvestYoung', {
                kg: harvest,
                young: formatKg(row.youngHarvestGram, { unit: false }),
              })
            : harvest}
        </span>
        <span className={cn(NUMBER, 'text-ink-3')}>{formatMoney(row?.costQepik ?? 0)}</span>
        <span className={cn(NUMBER, 'font-bold')}>
          {row?.costPerKgE4 != null ? formatPerKg(row.costPerKgE4) : '—'}
        </span>
      </div>
    );
  });
}

function SeasonBlock({
  farmId,
  label,
  season,
  closed,
  varietyIds,
  varietyName,
  canManage,
  onClose,
  onReopen,
}: {
  farmId: string;
  label: string;
  season: Season;
  /** Closed seasons of the same product, newest first. */
  closed: Season[];
  varietyIds: string[];
  varietyName: (varietyId: string) => string;
  canManage: boolean;
  onClose: () => void;
  onReopen: (season: Season) => void;
}) {
  const { t } = useTranslation();
  const maya = useSeasonMayaQuery(farmId, season.id);
  const [isOpen, setOpen] = useState(true);
  const [isArchiveOpen, setArchiveOpen] = useState(false);
  const totals = maya.data?.totals;

  return (
    <div className="overflow-hidden rounded-[11px] border border-border">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-canvas px-3 py-[10px]">
        <button
          type="button"
          onClick={() => setOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex min-h-10 flex-[1_1_180px] items-center gap-[7px] text-start text-control font-bold text-ink"
        >
          <span aria-hidden className="w-[14px] text-muted">
            {isOpen ? '▾' : '▸'}
          </span>
          {label}
        </button>
        <span className="text-compact text-ink-3 tnum">{rangeOf(season, t)}</span>
        {/* «bağlamağa hazır» needs the per-variety «yığım bitdi» mark (AN-43). */}
        <span className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700">
          {t('plantings.season.statusOpen')}
        </span>
        {totals && (
          <span className="text-compact font-semibold text-ink tnum">
            {t('plantings.season.totals', {
              kg: formatKg(totals.harvestGram),
              cost: formatMoney(totals.costQepik),
            })}
            {totals.youngHarvestGram > 0 &&
              t('plantings.season.totalsYoung', { kg: formatKg(totals.youngHarvestGram) })}
          </span>
        )}
        {canManage && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-control border border-disabled bg-surface px-[14px] text-compact font-bold text-ink hover:brightness-[0.955]"
          >
            {t('plantings.season.close')}
          </button>
        )}
      </div>

      {isOpen && (
        <>
          <div
            className={cn(
              GRID,
              'border-t border-hairline py-[7px] text-caption font-bold tracking-[0.03em] text-muted',
            )}
          >
            <span>{t('plantings.season.columns.variety')}</span>
            <span>{t('plantings.season.columns.window')}</span>
            <span>{t('plantings.season.columns.status')}</span>
            <span>{t('plantings.season.columns.harvest')}</span>
            <span>{t('plantings.season.columns.cost')}</span>
            <span>{t('plantings.season.columns.maya')}</span>
          </div>
          {maya.isPending && <Skeleton className="mx-3 my-2 h-8" />}
          {maya.isError && (
            <div className="border-t border-hairline p-3">
              <ErrorState error={maya.error} onRetry={() => void maya.refetch()} />
            </div>
          )}
          {maya.isSuccess && (
            <VarietyRows maya={maya.data} varietyIds={varietyIds} varietyName={varietyName} />
          )}
          {closed.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-hairline bg-[#fcfcfd] px-3 py-[10px]">
              <button
                type="button"
                onClick={() => setArchiveOpen(!isArchiveOpen)}
                aria-expanded={isArchiveOpen}
                className="min-h-9 text-start text-badge font-bold text-muted"
              >
                ▸ {t('plantings.season.archive', { count: closed.length })}
              </button>
              {isArchiveOpen &&
                closed.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-compact"
                  >
                    <span className="font-semibold tnum">{rangeOf(item, t)}</span>
                    <span className="rounded-md bg-divider px-[7px] py-0.5 text-caption font-bold text-ink-3">
                      {t('plantings.season.statusClosed')}
                    </span>
                    {/* «bağladı: who · when» and the reason live in the audit, not on the season (AN-42). */}
                    <span className="flex-[1_1_200px]" />
                    {/* The maya page belongs to the finance module, not built yet. */}
                    <ComingSoon>
                      <button
                        type="button"
                        disabled
                        className={cn(SMALL_BUTTON, 'border-border font-semibold text-ink-2')}
                      >
                        {t('plantings.season.viewMaya')}
                      </button>
                    </ComingSoon>
                    {/* Only the last closed season can be reopened (PM:241). */}
                    {canManage && index === 0 && (
                      <button
                        type="button"
                        onClick={() => onReopen(item)}
                        className={cn(
                          SMALL_BUTTON,
                          'border-warning-border bg-warning-tint font-bold text-warning-strong hover:brightness-[0.97]',
                        )}
                      >
                        {t('plantings.season.reopen')}
                      </button>
                    )}
                  </div>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * «Sezonlar» panel V3 (PLANTINGS_SPEC 2.3), iteration 2: one block per (orchard, product) with the orchard × variety
 * maya and the closed-season archive; close / reopen for the Sahib. Sort windows, «yığım bitdi» and the maturity
 * «Kvartallar» list are not in the backend (AN-43, AN-44) and are left out.
 */
export function SeasonsPanel({
  farmId,
  farmName,
  seasons,
  varietiesOf,
  varietyName,
  canManage,
}: SeasonsPanelProps) {
  const { t } = useTranslation();
  const productName = useProductName(farmId);
  const [closing, setClosing] = useState<Season | null>(null);
  const [reopening, setReopening] = useState<Season | null>(null);
  const open = seasons.filter((season) => season.status === 'OPEN');
  const labelOf = (season: Season) =>
    t('plantings.season.label', { farm: farmName, product: productName(season.productId) });
  const nextOf = (season: Season) =>
    open.find((item) => item.productId === season.productId) ?? null;
  const reopenNext = reopening && nextOf(reopening);

  return (
    <section
      aria-label={t('plantings.season.panelTitle')}
      className="mb-4 flex flex-col gap-3 rounded-card border border-border bg-surface px-4 py-[14px]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <CalendarRange aria-hidden className="size-[17px] flex-none text-brand-600" />
        <h2 className="text-card-title font-semibold">{t('plantings.season.panelTitle')}</h2>
        <p className="flex-[1_1_240px] text-badge leading-normal text-muted">
          {t('plantings.season.panelNote')}
        </p>
      </div>
      {open.map((season) => (
        <SeasonBlock
          key={season.id}
          farmId={farmId}
          label={labelOf(season)}
          season={season}
          closed={seasons
            .filter((item) => item.status === 'CLOSED' && item.productId === season.productId)
            .sort((a, b) => b.startOn.localeCompare(a.startOn))}
          varietyIds={varietiesOf(season.productId)}
          varietyName={varietyName}
          canManage={canManage}
          onClose={() => setClosing(season)}
          onReopen={setReopening}
        />
      ))}
      {closing && (
        <CloseSeasonDialog
          farmId={farmId}
          season={closing}
          name={labelOf(closing)}
          onClose={() => setClosing(null)}
        />
      )}
      {reopening && reopenNext && (
        <ReopenSeasonDialog
          farmId={farmId}
          season={reopening}
          next={reopenNext}
          name={labelOf(reopening)}
          onClose={() => setReopening(null)}
        />
      )}
    </section>
  );
}
