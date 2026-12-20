import { ChevronRight, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useTerm } from '@/features/farm-scope';
import { ROUTES } from '@/shared/config/routes';
import { formatNumber } from '@/shared/lib/format';
import { areaHaRaw, liveSortsText } from '../format';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useProductName } from '../hooks/useProductName';
import type { PagedGroup } from '../parcelGroups';
import { GroupMoreButton } from './GroupMoreButton';
import { OrchardSummary } from './OrchardSummary';
import type { LedgerProps, OrchardSection } from './ParcelList';
import { TenureBadge } from './TenureBadge';
import { VarietyBand } from './VarietyBand';

// Prototype ledger grid (P:10865): two `fr` tracks, six fixed ones, gap 10, padding 11px 16px (P:779, P:10876). A
// `<table>` cannot hold `fr` tracks or keep 1px / 9px lines whole in `border-collapse`, so the ledger is this grid with
// ARIA table roles.
const GRID =
  'grid grid-cols-[minmax(150px,1.5fr)_minmax(150px,1.6fr)_104px_60px_66px_84px_110px_20px] items-center gap-[10px] px-4 py-[11px]';
const TH = 'min-w-0 text-caption font-bold tracking-[0.04em] text-subtle uppercase';
// Right-aligned labels stay on one line and keep their end edge on the numbers (P:806-808).
const TH_END = `${TH} flex justify-end whitespace-nowrap`;
const NUM = 'text-end text-body tnum';
const NAME = 'truncate text-control font-bold text-ink';

type OrchardRowsProps = {
  section: OrchardSection;
  /** Later orchards sit under a 7px line (P:10900). */
  isFirst: boolean;
  onMore: (group: PagedGroup) => void;
};

/** One orchard: its header, fruit-group headers and parcels, in that orchard's own words (owner N5 a). */
function OrchardRows({ section, isFirst, onMore }: OrchardRowsProps) {
  const { t } = useTranslation();
  const productName = useProductName(section.farmId);
  const parcelLabel = useParcelLabel(section.farmId);
  return (
    <>
      <div role="rowgroup">
        <div
          role="row"
          className={`bg-brand-50 ${isFirst ? '' : 'border-t-[7px] border-t-hairline'}`}
        >
          <span
            role="rowheader"
            aria-colspan={8}
            className="flex items-center gap-[10px] px-4 py-[13px]"
          >
            <Trees aria-hidden className="size-4 shrink-0 text-brand-600" />
            <span className="text-control font-extrabold text-brand-700">{section.farmName}</span>
            <span className="text-badge text-subtle">
              {section.groups
                .map((group) => productName(group.productId, group.parcels[0]?.productName))
                .join(' · ')}
            </span>
            <OrchardSummary rollup={section.rollup} orchardId={section.farmId} />
          </span>
        </div>
      </div>
      {section.groups.map((group, index) => (
        <div role="rowgroup" key={group.productId}>
          {/* Later fruit groups of the orchard sit under a 9px white top border (P:10892). */}
          <div
            role="row"
            className={`border-y border-group-line bg-divider px-4 py-2 ${index > 0 ? 'border-t-[9px] border-t-surface' : ''}`}
          >
            <span
              role="columnheader"
              aria-colspan={8}
              className="flex items-center gap-[9px] text-badge font-bold tracking-[0.05em] text-ink-2 uppercase"
            >
              <Sprout aria-hidden className="size-[15px] shrink-0 text-muted" />
              {t('land.group', {
                product: productName(group.productId, group.parcels[0]?.productName),
              })}
              <OrchardSummary
                rollup={section.groupTotals(group.productId)}
                orchardId={section.farmId}
                className="text-[11px]"
              />
            </span>
          </div>
          {group.shown.map((parcel) => (
            // The whole row opens the parcel (P:795-811 `onClick`, cursor pointer): the name link stretches over the
            // row (after:inset-0), so it stays the one interactive element, with Enter and a middle click.
            <div
              role="row"
              key={parcel.id}
              className={`${GRID} relative cursor-pointer border-t border-divider`}
            >
              <span role="cell" className="flex min-w-0 items-center gap-[9px]">
                <span className="flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Sprout aria-hidden className="size-4" />
                </span>
                <Link
                  to={ROUTES.parcel(parcel.id)}
                  className={`${NAME} after:absolute after:inset-0 hover:underline`}
                >
                  {parcelLabel(parcel)}
                </Link>
              </span>
              {/* «{fruit} ·» grey, then the live sorts (AN-41), one line; the variety band under it (P:801-803). */}
              <span role="cell" className="min-w-0">
                <span className="block truncate text-label text-ink-3">
                  <span className="text-subtle">
                    {productName(parcel.productId, parcel.productName)} ·
                  </span>{' '}
                  {liveSortsText(parcel, t)}
                </span>
                <VarietyBand runs={parcel.varietyBand} className="mt-[5px] h-[7px]" />
              </span>
              <span role="cell" className="min-w-0">
                <TenureBadge tenure={parcel.tenure} fill />
              </span>
              <span role="cell" className={`${NUM} font-semibold text-ink`}>
                {formatNumber(parcel.rowCount)}
              </span>
              <span role="cell" className={`${NUM} font-semibold text-ink`}>
                {areaHaRaw(parcel.areaM2)}
              </span>
              {/* Live trees (P:808, AN-274); under them the capacity when the kvartal is not full (owner Q394 b). */}
              <span role="cell" className={`${NUM} font-bold text-brand-700`}>
                {parcel.liveTreeCount === undefined ? '—' : formatNumber(parcel.liveTreeCount)}
                {parcel.isBelowCapacity && (
                  <span className="block text-caption font-semibold whitespace-nowrap text-subtle">
                    {t('land.capacityApprox', { value: formatNumber(parcel.treeCount) })}
                  </span>
                )}
              </span>
              <span role="cell" className="truncate text-label text-muted">
                {t(`land.irrigation.${parcel.irrigation ?? 'none'}`)}
              </span>
              <span role="cell" className="text-subtle">
                <ChevronRight aria-hidden className="size-4" />
              </span>
            </div>
          ))}
          {group.more > 0 && (
            <div role="row" className="border-b border-divider px-4 py-2 text-center">
              <span role="cell" aria-colspan={8} className="flex justify-center">
                <GroupMoreButton
                  group={group}
                  onMore={() => onMore(group)}
                  className="min-h-11 px-4 py-0 text-compact"
                />
              </span>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

/**
 * Desktop ledger (LAND_SPEC 2.1): the column header once, then per orchard its header, fruit-group headers and
 * parcels in backend order. One orchard, or every orchard of «Bütün bağlar» (P:10598).
 */
export function ParcelTable({ sections, onMore }: LedgerProps) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  return (
    // The grid minimum (744 track + 70 gap + 32 padding): rows keep their lines and fills whole while the panel
    // scrolls sideways (owner Q104 b).
    <div role="table" className="min-w-[846px]">
      <div role="rowgroup">
        <div role="row" className={`${GRID} border-b border-hairline bg-canvas`}>
          <span role="columnheader" className={TH}>
            {level2}
          </span>
          <span role="columnheader" className={TH}>
            {t('land.columns.product')}
          </span>
          <span role="columnheader" className={TH}>
            {t('land.columns.tenure')}
          </span>
          <span role="columnheader" className={TH_END}>
            {t('land.columns.rows')}
          </span>
          <span role="columnheader" className={TH_END}>
            {t('land.columns.area')}
          </span>
          <span role="columnheader" className={TH_END}>
            {t('land.columns.trees')}
          </span>
          <span role="columnheader" className={TH}>
            {t('land.columns.irrigation')}
          </span>
          {/* `relative` keeps the absolute sr-only label inside the panel (gate G-1: it widened the page). */}
          <span role="columnheader" className={`${TH} relative`}>
            <span className="sr-only">{t('common.actions.open')}</span>
          </span>
        </div>
      </div>
      {/* An orchard with no parcel has no section, only the header row (P:777-781, `scopedBagIds`). */}
      {sections.map((section, index) => (
        <OrchardRows key={section.farmId} section={section} isFirst={index === 0} onMore={onMore} />
      ))}
    </div>
  );
}
