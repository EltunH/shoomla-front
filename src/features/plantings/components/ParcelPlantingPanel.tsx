import { ChevronRight, Leaf, Pencil, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { termVars, useTerm, type TermVars } from '@/features/farm-scope';
import { useParcelLabel, useProductName, type Parcel } from '@/features/land';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  formatDateLong,
  formatHectares,
  formatNumber,
  formatOrdinalAz,
  formatWeight,
} from '@/shared/lib/format';
import { Button, IconButton, InfoTip } from '@/shared/ui';
import { formatRowRanges, parcelHarvestText } from '../format';
import { useLossBadge } from '../hooks/useLossBadge';
import type { LifeStage, ParcelPlantingSummary, Planting, PlantingLoss } from '../types';
import { MaturityChip } from './ParcelFigures';
import { PlantingHistory } from './PlantingHistory';

export type PanelTab = 'varieties' | 'rowMap' | 'history';

type ParcelPlantingPanelProps = {
  farmId: string;
  parcel: Parcel;
  plantings: Planting[];
  /** Header figures of the parcel (AN-13, AN-30, AN-44); undefined while loading. */
  summary: ParcelPlantingSummary | undefined;
  varietyName: (varietyId: string, stored?: string | null, systemKey?: string | null) => string;
  varietyColor: (varietyId: string) => string;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  /** Open planting cards; kept by the screen so a card stays open across tabs and parcels (P:8994-8996). */
  expandedIds: ReadonlySet<string>;
  onToggleExpanded: (plantingId: string) => void;
  onClose: () => void;
  onAdd: (() => void) | undefined;
  onEdit: ((planting: Planting) => void) | undefined;
  onLoss: ((planting: Planting) => void) | undefined;
  onDelete: ((planting: Planting) => void) | undefined;
  /** «Yenidən əkin» on an unfilled loss in the Tarixçə tab. */
  onReplant: ((loss: PlantingLoss) => void) | undefined;
  /** The trash icon on an open loss in the Tarixçə tab: the void dialog. */
  onVoid: ((loss: PlantingLoss) => void) | undefined;
};

const PILL = 'min-h-9 flex-none rounded-full border px-[13px] py-1.5 text-label font-bold';
const ACTION = 'min-h-10 gap-1.5 rounded-control px-3 py-1.5 text-label font-bold';

// Stage colours of the prototype (P:8848-8851): sky, green, dark green, orange.
const STAGE: Record<LifeStage, { chip: string; bar: string }> = {
  YOUNG: { chip: 'bg-info-accent/10 text-info-accent', bar: 'bg-info-accent' },
  RISING: { chip: 'bg-brand-600/10 text-brand-600', bar: 'bg-brand-600' },
  PEAK: { chip: 'bg-brand-700/10 text-brand-700', bar: 'bg-brand-700' },
  DECLINING: { chip: 'bg-caution/10 text-caution', bar: 'bg-caution' },
};

function PlantingRow({
  planting,
  name,
  color,
  productName,
  terms,
  harvest,
  isOpen,
  onToggle,
  onEdit,
  onLoss,
  onDelete,
}: {
  planting: Planting;
  name: string;
  color: string;
  productName: string;
  /** The i18n term variables of the panel's orchard (owner Q128, Q146 c). */
  terms: TermVars;
  /** Variety harvest of the parcel, only on the first row of a variety (P:16701); null on the others. */
  harvest: string | null;
  isOpen: boolean;
  onToggle: () => void;
  onEdit: (() => void) | undefined;
  onLoss: (() => void) | undefined;
  onDelete: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const lossBadge = useLossBadge();
  const rows = formatRowRanges(planting.rowRanges);
  const badge = lossBadge(planting);
  const lifespan = planting.lifespanYears ?? planting.lifespanDefault;
  const fields: [string, string][] = [
    [t('plantings.card.plantDate'), formatDateLong(planting.plantDate)],
    [
      t('plantings.card.treeAge'),
      planting.currentAge === null
        ? '—'
        : t('plantings.card.years', { count: planting.currentAge }),
    ],
    [t('plantings.card.trees'), formatNumber(planting.liveCount)],
    [
      t('plantings.card.area'),
      planting.areaM2 === null
        ? '—'
        : t('land.kpi.hectares', { value: formatHectares(planting.areaM2) }),
    ],
    [t('plantings.card.rows'), rows],
  ];
  // Shown only for a planting on one section (P:1137).
  if (planting.sectionIndex !== null) {
    fields.push([
      t('plantings.card.section', terms),
      t('plantings.card.onlySection', {
        ordinal: formatOrdinalAz(planting.sectionIndex),
        n: planting.sectionIndex,
        ...terms,
      }),
    ]);
  }
  const stage = planting.lifeStage && STAGE[planting.lifeStage];

  return (
    <li className="border-t border-canvas first:border-t-0">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex min-h-11 w-full items-center gap-[10px] px-3 py-[11px] text-start hover:bg-canvas"
      >
        <span
          aria-hidden
          className="size-[10px] flex-none rounded-[3px]"
          style={{ background: color }}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-control font-bold text-ink">{name}</span>
            {badge && (
              <span className="rounded-md bg-danger-soft px-[7px] py-px text-caption font-bold text-danger-strong tnum">
                {badge}
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-badge text-muted tnum">
            {formatDateLong(planting.plantDate)} · {formatNumber(planting.liveCount)} · {rows}
          </span>
        </span>
        {harvest !== null && (
          <span className="flex-none text-compact font-bold text-brand-700 tnum">{harvest}</span>
        )}
        <ChevronRight
          aria-hidden
          className={cn(
            'size-[15px] flex-none text-subtle transition-transform duration-200',
            isOpen && 'rotate-90 rtl:-rotate-90',
          )}
        />
      </button>
      {isOpen && (
        <div className="flex flex-col gap-[10px] bg-brand-50/40 px-3 pt-1 pb-3">
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-[10px]">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] text-subtle">{label}</dt>
                <dd className="text-compact font-semibold text-ink tnum">{value}</dd>
              </div>
            ))}
          </dl>
          {/* Without a lifespan (neither its own nor the product's) the row reads «—», no bar (BW8f1). */}
          {stage && planting.currentAge !== null && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-badge font-semibold text-muted">
                  {t('plantings.card.lifespan')}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-[10px] py-[3px] text-badge font-semibold',
                    stage.chip,
                  )}
                >
                  {planting.lifeStage && t(`plantings.card.stages.${planting.lifeStage}`)}
                </span>
                <span className="ms-auto text-[11px] text-subtle tnum">
                  {lifespan === null
                    ? '—'
                    : planting.lifespanYears === null
                      ? t('plantings.card.lifeStandard', {
                          age: planting.currentAge,
                          life: lifespan,
                          product: productName,
                        })
                      : t('plantings.card.lifeCustom', {
                          age: planting.currentAge,
                          life: lifespan,
                        })}
                </span>
              </div>
              {lifespan !== null && planting.lifePercent !== null && (
                <div className="h-1.5 overflow-hidden rounded-[5px] bg-divider">
                  <div
                    className={cn('h-[7px] rounded-[5px]', stage.bar)}
                    style={{ width: `${String(planting.lifePercent)}%` }}
                  />
                </div>
              )}
            </>
          )}
          {(onEdit ?? onLoss ?? onDelete) && (
            <div className="flex flex-wrap gap-2">
              {onEdit && (
                <Button variant="secondary" size="sm" className={ACTION} onClick={onEdit}>
                  <Pencil aria-hidden className="size-[13px]" />
                  {t('plantings.card.edit')}
                </Button>
              )}
              {onLoss && (
                <Button
                  variant="secondary"
                  size="sm"
                  className={`${ACTION} border-warning-border bg-warning-tint text-warning`}
                  onClick={onLoss}
                >
                  <Leaf aria-hidden className="size-[13px]" />
                  {t('plantings.card.loss')}
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="dangerOutline"
                  size="sm"
                  className={`${ACTION} text-danger`}
                  onClick={onDelete}
                >
                  <Trash2 aria-hidden className="size-[13px]" />
                  {t('plantings.card.delete')}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** «Cərgə xəritəsi» (P:1152-1164, P:8916-8929): the parcel's rows as runs of the first planting and its neighbours. */
function RowMap({
  parcel,
  plantings,
  varietyName,
  varietyColor,
}: {
  parcel: Parcel;
  plantings: Planting[];
  varietyName: (varietyId: string, stored?: string | null, systemKey?: string | null) => string;
  varietyColor: (varietyId: string) => string;
}) {
  const { t } = useTranslation();
  const [first, ...others] = plantings;
  if (!first) return null;
  // Rows of another planting take its variety; every other row, planted or not, takes the first one's (P:8917-8920).
  const owner = new Map<number, string>();
  for (const other of others) {
    for (const range of other.rowRanges) {
      for (let row = range.fromRow; row <= range.toRow; row += 1) owner.set(row, other.varietyId);
    }
  }
  const runs: { varietyId: string; start: number; end: number }[] = [];
  for (let row = 1; row <= parcel.rowCount; row += 1) {
    const varietyId = owner.get(row) ?? first.varietyId;
    const last = runs.at(-1);
    if (last?.varietyId === varietyId) last.end = row;
    else runs.push({ varietyId, start: row, end: row });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap justify-between gap-2">
        <span className="flex items-center gap-1">
          <span className="text-label font-semibold text-muted">{t('plantings.rowMap.title')}</span>
          <InfoTip>
            {t(others.length ? 'plantings.rowMap.noteMixed' : 'plantings.rowMap.noteSingle')}
          </InfoTip>
        </span>
        <span className="text-[11px] text-subtle tnum">
          {t('plantings.rowMap.summary', { rows: parcel.rowCount, count: plantings.length })}
        </span>
      </div>
      <div className="flex h-6 overflow-hidden rounded-md border border-hairline">
        {runs.map((run) => {
          const rows =
            run.start === run.end ? String(run.start) : `${String(run.start)}–${String(run.end)}`;
          return (
            <div
              key={run.start}
              title={t('plantings.rowMap.segment', { variety: varietyName(run.varietyId), rows })}
              style={{
                flex: `${String(run.end - run.start + 1)} 1 0`,
                background: varietyColor(run.varietyId),
              }}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-disabled tnum">
        <span>{t('plantings.rowMap.axisStart')}</span>
        <span>{t('plantings.rowMap.axisEnd', { n: parcel.rowCount })}</span>
      </div>
      {plantings.map((planting) => (
        <div key={planting.id} className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-[11px] flex-none rounded-[3px]"
            style={{ background: varietyColor(planting.varietyId) }}
          />
          <span className="flex-none text-label font-semibold text-ink-3">
            {varietyName(planting.varietyId, planting.varietyName, planting.varietySystemKey)}
          </span>
          <span className="text-[11px] text-subtle tnum">
            {/* The row count is the backend's (AN-19, BR-39): «—» without it, never a count of the ranges here. */}
            {planting.rowsCount === null
              ? t('plantings.rowMap.legendUnknown', { rows: formatRowRanges(planting.rowRanges) })
              : t('plantings.rowMap.legend', {
                  count: planting.rowsCount,
                  rows: formatRowRanges(planting.rowRanges),
                })}
          </span>
        </div>
      ))}
      {/* The row-by-row land view is LND-14 (AN-19); until it exists this opens the parcel's land page. */}
      <Link
        to={ROUTES.parcel(parcel.id)}
        className="inline-flex min-h-10 items-center self-start rounded-control border border-border bg-surface px-3 py-1.5 text-label font-bold text-info hover:bg-canvas"
      >
        {t('plantings.rowMap.openLand')}
      </Link>
    </div>
  );
}

function TabButton({
  name,
  current,
  onTab,
}: {
  name: PanelTab;
  current: PanelTab;
  onTab: (tab: PanelTab) => void;
}) {
  const { t } = useTranslation();
  const isCurrent = name === current;
  return (
    <button
      type="button"
      aria-pressed={isCurrent}
      onClick={() => onTab(name)}
      className={cn(
        PILL,
        isCurrent ? 'border-ink bg-ink text-white' : 'border-border bg-surface text-ink-3',
      )}
    >
      {t(`plantings.panel.tabs.${name}`)}
    </button>
  );
}

/** Parcel detail panel V5 «Kvartal detalı» (P:1099-1193): plantings, row map and history of one parcel. */
export function ParcelPlantingPanel({
  farmId,
  parcel,
  plantings,
  summary,
  varietyName,
  varietyColor,
  tab,
  onTab,
  expandedIds,
  onToggleExpanded,
  onClose,
  onAdd,
  onEdit,
  onLoss,
  onDelete,
  onReplant,
  onVoid,
}: ParcelPlantingPanelProps) {
  const { t } = useTranslation();
  // The record's own orchard term, also in «Bütün bağlar» (owner Q146 c); the back button names the list (Q150 a).
  const parcelLabel = useParcelLabel(farmId);
  const terms = termVars(useTerm(farmId));
  const listTerms = termVars(useTerm());
  const productName = useProductName(farmId);
  const product = productName(parcel.productId, parcel.productName);
  const area = t('land.kpi.hectares', { value: formatHectares(parcel.areaM2, { digits: 2 }) });
  const title = t('plantings.panel.title', { product, label: parcelLabel(parcel) });
  const hasPlanting = plantings.length > 0;
  const harvest = parcelHarvestText(summary, t);
  // The variety yield shows on the first row of each variety only, so a replanted variety is not counted twice.
  const seen = new Set<string>();
  const harvestOf = (varietyId: string) => {
    if (seen.has(varietyId)) return null;
    seen.add(varietyId);
    const gram = summary?.varietyHarvest.find((item) => item.varietyId === varietyId)?.harvestGram;
    return gram ? formatWeight(gram) : '—';
  };

  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-[1_1_400px] flex-col gap-3 rounded-card border border-view-border bg-surface px-4 py-[14px]"
    >
      <div className="flex items-start gap-[10px]">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 max-w-[40%] shrink-0 pe-1.5 text-start text-body font-bold break-words text-info md:hidden"
        >
          {t('plantings.panel.back', listTerms)}
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-modal-title font-extrabold text-ink">{title}</h2>
          <p className="mt-[3px] text-label text-muted tnum">
            {/* Trees and sorts are the summary read's (AN-13, AN-29): «—» while it is missing, not «0 sort». */}
            {!hasPlanting
              ? t('plantings.panel.summaryEmpty', { area })
              : summary
                ? t('plantings.panel.summary', {
                    area,
                    trees: t('plantings.panel.trees', { value: formatNumber(summary.liveTrees) }),
                    count: summary.varietyCount,
                  })
                : t('plantings.panel.summaryUnknown', { area })}
          </p>
          <div className="mt-[7px] flex flex-wrap items-center gap-2">
            <MaturityChip summary={summary} />
            <span className="text-label text-ink-3 tnum">
              {t('plantings.panel.harvestLabel')} <b>{harvest}</b>
            </span>
          </div>
        </div>
        <IconButton
          variant="outline"
          size="md"
          label={t('plantings.panel.close')}
          icon={<X className="size-[15px] text-muted" />}
          onClick={onClose}
          className="hidden md:flex"
        />
      </div>

      {hasPlanting && (
        <div className="flex flex-wrap gap-1.5">
          <TabButton name="varieties" current={tab} onTab={onTab} />
          <TabButton name="rowMap" current={tab} onTab={onTab} />
          <TabButton name="history" current={tab} onTab={onTab} />
        </div>
      )}

      {hasPlanting && tab === 'varieties' && (
        <ul className="overflow-hidden rounded-card-sm border border-divider">
          {plantings.map((planting) => (
            <PlantingRow
              key={planting.id}
              planting={planting}
              name={varietyName(
                planting.varietyId,
                planting.varietyName,
                planting.varietySystemKey,
              )}
              color={varietyColor(planting.varietyId)}
              productName={product}
              terms={terms}
              harvest={harvestOf(planting.varietyId)}
              isOpen={expandedIds.has(planting.id)}
              onToggle={() => onToggleExpanded(planting.id)}
              onEdit={onEdit && (() => onEdit(planting))}
              onLoss={onLoss && (() => onLoss(planting))}
              onDelete={onDelete && (() => onDelete(planting))}
            />
          ))}
        </ul>
      )}
      {hasPlanting && tab === 'rowMap' && (
        <RowMap
          parcel={parcel}
          plantings={plantings}
          varietyName={varietyName}
          varietyColor={varietyColor}
        />
      )}
      {hasPlanting && tab === 'history' && (
        <PlantingHistory
          farmId={farmId}
          plantings={plantings}
          varietyName={varietyName}
          onReplant={onReplant}
          onVoid={onVoid}
        />
      )}

      {onAdd && (
        <div className="border-t border-divider pt-1">
          <button
            type="button"
            onClick={onAdd}
            className="min-h-11 rounded-input border border-brand-200 bg-brand-50 px-[14px] py-2 text-compact font-bold text-brand-700"
          >
            {t('plantings.panel.addHere', terms)}
          </button>
        </div>
      )}
    </section>
  );
}
