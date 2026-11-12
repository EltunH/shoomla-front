import { ChevronRight, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useTerm } from '@/features/farm-scope';
import { ROUTES } from '@/shared/config/routes';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { useParcelLabel } from '../hooks/useParcelLabel';
import type { PagedGroup } from '../parcelGroups';
import type { FarmRollup, Parcel, ParcelGroupTotals } from '../types';
import { GroupMoreButton } from './GroupMoreButton';
import { OrchardSummary } from './OrchardSummary';
import { TenureBadge } from './TenureBadge';
import { VarietyBand } from './VarietyBand';

type ParcelTableProps = {
  farmName: string;
  rollup: FarmRollup | undefined;
  /** Fruit groups with the parcels the paging budget shows (P:7531). */
  groups: PagedGroup[];
  onMore: (productId: string, shown: number) => void;
  /** Backend totals of a fruit group (AN-22); undefined while loading or after a failed read. */
  groupTotals: (productId: string) => ParcelGroupTotals | undefined;
  productName: (productId: string) => string;
  canOpenDetail: boolean;
};

// Measured on the prototype ledger (P:736-776): header 10.5px/700 caps, rows 11px 16px, numbers 13px/600.
const TH =
  'px-2 py-[11px] text-caption font-bold tracking-[0.04em] text-subtle uppercase first:ps-4';
const TD = 'px-2 py-[11px] first:ps-4';

function ParcelName({ parcel, canOpenDetail }: { parcel: Parcel; canOpenDetail: boolean }) {
  const label = useParcelLabel()(parcel);
  const className = 'text-control font-bold text-ink';
  if (!canOpenDetail) return <span className={className}>{label}</span>;
  return (
    <Link to={ROUTES.parcel(parcel.id)} className={`${className} hover:underline`}>
      {label}
    </Link>
  );
}

/** Desktop ledger (LAND_SPEC 2.1): orchard header, fruit-group headers, then parcels in backend order. */
export function ParcelTable({
  farmName,
  rollup,
  groups,
  onMore,
  groupTotals,
  productName,
  canOpenDetail,
}: ParcelTableProps) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const columnCount = canOpenDetail ? 8 : 7;
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-hairline bg-canvas">
          {/* Prototype grid `minmax(150px,1.5fr) minmax(150px,1.6fr)` at 1280: 211 and 225 px of text, so the sort
              text and its band are 225 wide (P:778, P:801-803). */}
          <th scope="col" className={`${TH} w-[229px] text-start`}>
            {level2}
          </th>
          <th scope="col" className={`${TH} w-[241px] text-start`}>
            {t('land.columns.product')}
          </th>
          <th scope="col" className={`${TH} text-start`}>
            {t('land.columns.tenure')}
          </th>
          <th scope="col" className={`${TH} text-end`}>
            {t('land.columns.rows')}
          </th>
          <th scope="col" className={`${TH} text-end`}>
            {t('land.columns.area')}
          </th>
          <th scope="col" className={`${TH} text-end`} title={t('land.capacityHint')}>
            {t('land.columns.capacity')}
          </th>
          <th scope="col" className={`${TH} text-start`}>
            {t('land.columns.irrigation')}
          </th>
          {canOpenDetail && (
            <th scope="col" className={TH}>
              <span className="sr-only">{t('common.actions.open')}</span>
            </th>
          )}
        </tr>
      </thead>
      {/* An orchard with no parcel has no section, only the header row (P:777-781, `scopedBagIds`). */}
      {groups.length > 0 && (
        <tbody>
          <tr className="bg-brand-50">
            <th
              scope="rowgroup"
              colSpan={columnCount}
              className="px-4 py-[13px] text-start font-normal"
            >
              <span className="flex items-center gap-[10px]">
                <Trees aria-hidden className="size-4 text-brand-600" />
                <span className="text-control font-extrabold text-brand-700">{farmName}</span>
                <span className="text-badge text-subtle">
                  {groups.map((group) => productName(group.productId)).join(' · ')}
                </span>
                <OrchardSummary rollup={rollup} />
              </span>
            </th>
          </tr>
        </tbody>
      )}
      {groups.map((group, index) => (
        <tbody key={group.productId}>
          {/* Later fruit groups sit under a 9px white gap (prototype ledger). */}
          <tr
            className={`border-y border-group-line bg-divider ${index > 0 ? 'border-t-[9px] border-t-surface' : ''}`}
          >
            <th scope="colgroup" colSpan={columnCount} className="px-4 py-2 text-start">
              <span className="flex items-center gap-[9px] text-badge font-bold tracking-[0.05em] text-ink-2 uppercase">
                <Sprout aria-hidden className="size-[15px] text-muted" />
                {t('land.group', { product: productName(group.productId) })}
                <OrchardSummary rollup={groupTotals(group.productId)} className="text-[11px]" />
              </span>
            </th>
          </tr>
          {group.shown.map((parcel) => (
            <tr key={parcel.id} className="border-t border-divider hover:bg-canvas">
              <td className={TD}>
                <span className="flex items-center gap-[10px]">
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Sprout aria-hidden className="size-4" />
                  </span>
                  <ParcelName parcel={parcel} canOpenDetail={canOpenDetail} />
                </span>
              </td>
              {/* «{fruit} ·» grey, then the live sorts (AN-41), one line; the variety band under it (P:801-803). */}
              <td className={`${TD} max-w-0`}>
                <span className="block truncate text-label text-ink-3">
                  <span className="text-subtle">{productName(parcel.productId)} ·</span>{' '}
                  {parcel.liveVarieties?.length ? parcel.liveVarieties.join(', ') : '—'}
                </span>
                <VarietyBand runs={parcel.varietyBand} className="mt-[5px] h-[7px]" />
              </td>
              <td className={TD}>
                <TenureBadge tenure={parcel.tenure} />
              </td>
              <td className={`${TD} text-end text-body font-semibold text-ink tnum`}>
                {formatNumber(parcel.rowCount)}
              </td>
              <td className={`${TD} text-end text-body font-semibold text-ink tnum`}>
                {formatHectares(parcel.areaM2)}
              </td>
              <td className={`${TD} text-end text-body font-bold text-brand-700 tnum`}>
                {formatNumber(parcel.treeCount)}
              </td>
              <td className={`${TD} text-label text-muted`}>
                {t(`land.irrigation.${parcel.irrigation ?? 'none'}`)}
              </td>
              {canOpenDetail && (
                <td className={`${TD} w-5 pe-4 text-subtle`}>
                  <ChevronRight aria-hidden className="size-4" />
                </td>
              )}
            </tr>
          ))}
          {group.more > 0 && (
            <tr className="border-b border-divider">
              <td colSpan={columnCount} className="px-4 py-2 text-center">
                <GroupMoreButton
                  group={group}
                  onMore={() => onMore(group.productId, group.shown.length)}
                  className="min-h-11 px-4 py-0 text-compact"
                />
              </td>
            </tr>
          )}
        </tbody>
      ))}
    </table>
  );
}
