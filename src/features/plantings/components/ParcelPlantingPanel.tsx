import { ChevronRight, Leaf, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParcelLabel, useProductName, type Parcel } from '@/features/land';
import { cn } from '@/shared/lib/cn';
import { formatDateLong, formatHectares, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { Button, ComingSoon, IconButton } from '@/shared/ui';
import { distinctVarietyIds, formatRowRanges } from '../format';
import type { Planting, PlantingLoss } from '../types';
import { PlantingHistory } from './PlantingHistory';

export type PanelTab = 'varieties' | 'history';

type ParcelPlantingPanelProps = {
  farmId: string;
  parcel: Parcel;
  plantings: Planting[];
  varietyName: (varietyId: string) => string;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
  onAdd: (() => void) | undefined;
  onEdit: ((planting: Planting) => void) | undefined;
  onLoss: ((planting: Planting) => void) | undefined;
  /** «Yenidən əkin» on an unfilled loss in the Tarixçə tab. */
  onReplant: ((loss: PlantingLoss) => void) | undefined;
};

const PILL = 'min-h-9 rounded-full px-[13px] py-1.5 text-label font-bold';
const ACTION = 'min-h-10 gap-1.5 rounded-control px-3 py-1.5 text-label font-bold';

function PlantingRow({
  planting,
  name,
  onEdit,
  onLoss,
}: {
  planting: Planting;
  name: string;
  onEdit: (() => void) | undefined;
  onLoss: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  const rows = formatRowRanges(planting.rowRanges);
  const lifespan = planting.lifespanYears ?? planting.lifespanDefault;
  const fields: [string, string][] = [
    [t('plantings.card.plantDate'), formatDateLong(planting.plantDate)],
    [t('plantings.card.treeAge'), t('plantings.card.years', { count: planting.treeAge })],
    [t('plantings.card.trees'), formatNumber(planting.liveCount)],
    [t('plantings.card.rows'), rows],
    [
      t('plantings.card.section'),
      planting.sectionIndex === null
        ? t('plantings.card.wholeRow')
        : t('plantings.card.onlySection', {
            ordinal: formatOrdinalAz(planting.sectionIndex),
            n: planting.sectionIndex,
          }),
    ],
  ];
  if (lifespan !== null) {
    fields.push([
      t('plantings.card.lifespan'),
      t(
        planting.lifespanYears === null
          ? 'plantings.card.lifespanDefault'
          : 'plantings.card.lifespanCustom',
        {
          count: lifespan,
        },
      ),
    ]);
  }

  return (
    <li className="border-t border-divider first:border-t-0">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
        className="flex min-h-11 w-full items-center gap-[10px] px-3 py-[11px] text-start hover:bg-canvas"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-control font-bold text-ink">{name}</span>
            {planting.lostCount > 0 && (
              <span className="rounded-md bg-danger-soft px-1.5 py-px text-caption font-bold text-danger-strong">
                {t('plantings.card.lossBadge', { count: planting.lostCount })}
              </span>
            )}
          </span>
          <span className="block text-badge text-muted tnum">
            {formatDateLong(planting.plantDate)} · {formatNumber(planting.liveCount)} · {rows}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className={cn(
            'size-4 shrink-0 text-subtle transition-transform',
            isOpen && 'rotate-90 rtl:-rotate-90',
          )}
        />
      </button>
      {isOpen && (
        <div className="flex flex-col gap-[10px] bg-brand-50/40 px-3 pt-1 pb-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] text-subtle">{label}</dt>
                <dd className="text-body font-semibold text-ink tnum">{value}</dd>
              </div>
            ))}
          </dl>
          {(onEdit ?? onLoss) && (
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
              {/* Delete waits for the backend guard on plantings with harvest or work entries (P-28). */}
              <ComingSoon>
                <Button
                  variant="dangerOutline"
                  size="sm"
                  disabled
                  className={`${ACTION} text-danger`}
                >
                  <Trash2 aria-hidden className="size-[13px]" />
                  {t('plantings.card.delete')}
                </Button>
              </ComingSoon>
            </div>
          )}
        </div>
      )}
    </li>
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
        isCurrent
          ? 'bg-ink text-white'
          : 'border border-border bg-surface text-ink-3 hover:bg-canvas',
      )}
    >
      {t(`plantings.panel.tabs.${name}`)}
    </button>
  );
}

/** Parcel detail panel V5 (PLANTINGS_SPEC 2.5): plantings of the parcel, history of its losses. */
export function ParcelPlantingPanel({
  farmId,
  parcel,
  plantings,
  varietyName,
  tab,
  onTab,
  onClose,
  onAdd,
  onEdit,
  onLoss,
  onReplant,
}: ParcelPlantingPanelProps) {
  const { t } = useTranslation();
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  const area = t('land.kpi.hectares', { value: formatHectares(parcel.areaM2, { digits: 2 }) });
  const varietyCount = distinctVarietyIds(plantings).length;
  const title = t('plantings.panel.title', {
    product: productName(parcel.productId),
    label: parcelLabel(parcel),
  });

  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-[1_1_400px] flex-col gap-3 rounded-card border border-info-border bg-surface px-4 py-[14px]"
    >
      <button
        type="button"
        onClick={onClose}
        className="self-start text-body font-semibold text-info md:hidden"
      >
        {t('plantings.panel.back')}
      </button>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-modal-title font-extrabold text-ink">{title}</h2>
          <p className="text-label text-muted tnum">
            {varietyCount
              ? t('plantings.panel.summary', { area, count: varietyCount })
              : t('plantings.panel.summaryEmpty', { area })}
          </p>
        </div>
        <IconButton
          variant="outline"
          size="md"
          label={t('plantings.panel.close')}
          icon={<X className="size-4" />}
          onClick={onClose}
          className="hidden md:flex"
        />
      </div>

      {plantings.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <TabButton name="varieties" current={tab} onTab={onTab} />
          {/* Row map: needs the per-row variety overlay (AN-19). */}
          <ComingSoon>
            <button
              type="button"
              disabled
              className={`${PILL} border border-border bg-surface text-ink-3`}
            >
              {t('plantings.panel.tabs.rowMap')}
            </button>
          </ComingSoon>
          <TabButton name="history" current={tab} onTab={onTab} />
        </div>
      )}

      {plantings.length === 0 && (
        <p className="text-compact text-muted">{t('plantings.panel.empty')}</p>
      )}
      {plantings.length > 0 && tab === 'varieties' && (
        <ul className="overflow-hidden rounded-card-sm border border-divider">
          {plantings.map((planting) => (
            <PlantingRow
              key={planting.id}
              planting={planting}
              name={varietyName(planting.varietyId)}
              onEdit={onEdit && (() => onEdit(planting))}
              onLoss={onLoss && (() => onLoss(planting))}
            />
          ))}
        </ul>
      )}
      {plantings.length > 0 && tab === 'history' && (
        <PlantingHistory
          farmId={farmId}
          plantings={plantings}
          varietyName={varietyName}
          onReplant={onReplant}
        />
      )}

      {onAdd && (
        <div className="border-t border-divider pt-1">
          <button
            type="button"
            onClick={onAdd}
            className="min-h-11 rounded-input border border-brand-200 bg-brand-50 px-[14px] py-2 text-compact font-bold text-brand-700 hover:bg-brand-100"
          >
            {t('plantings.panel.addHere')}
          </button>
        </div>
      )}
    </section>
  );
}
