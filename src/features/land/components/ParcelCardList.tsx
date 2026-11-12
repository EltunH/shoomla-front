import { ChevronRight, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { formatNumber } from '@/shared/lib/format';
import { areaHaRaw } from '../format';
import { useParcelLabel } from '../hooks/useParcelLabel';
import type { PagedGroup } from '../parcelGroups';
import type { FarmRollup, Parcel, ParcelGroupTotals } from '../types';
import { GroupMoreButton } from './GroupMoreButton';
import { OrchardSummary } from './OrchardSummary';
import { TenureBadge } from './TenureBadge';
import { VarietyBand } from './VarietyBand';

type ParcelCardListProps = {
  farmName: string;
  rollup: FarmRollup | undefined;
  groups: PagedGroup[];
  onMore: (productId: string, shown: number) => void;
  groupTotals: (productId: string) => ParcelGroupTotals | undefined;
  productName: (productId: string) => string;
  canOpenDetail: boolean;
};

function CardBody({
  parcel,
  productName,
  canOpenDetail,
}: {
  parcel: Parcel;
  productName: string;
  canOpenDetail: boolean;
}) {
  const { t } = useTranslation();
  const label = useParcelLabel()(parcel);
  return (
    <>
      <span className="flex items-center gap-[10px]">
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50 text-brand-600">
          <Sprout aria-hidden className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-input font-bold text-ink">{label}</span>
          {/* «{fruit} · {live sorts}» (P:836, AN-41). */}
          <span className="block truncate text-badge text-muted">
            {productName} · {parcel.liveVarieties?.length ? parcel.liveVarieties.join(', ') : '—'}
          </span>
        </span>
        {canOpenDetail && <ChevronRight aria-hidden className="size-[18px] shrink-0 text-subtle" />}
      </span>
      {/* Variety band, margin 10px 0 9px (P:839); the chips keep 9px under the line when it is missing. */}
      <VarietyBand runs={parcel.varietyBand} className="mt-[10px] h-2" />
      <span className="mt-[9px] flex flex-wrap items-center gap-2 text-badge font-semibold text-muted tnum">
        <TenureBadge tenure={parcel.tenure} />
        <span>{t('land.rowsCount', { value: formatNumber(parcel.rowCount) })}</span>
        <span>{t('land.kpi.hectares', { value: areaHaRaw(parcel.areaM2) })}</span>
        <span className="font-bold text-brand-700">
          {t('land.capacityCount', { value: formatNumber(parcel.treeCount) })}
        </span>
      </span>
    </>
  );
}

const CARD = 'mb-[10px] block rounded-card-sm border border-border bg-surface px-[15px] py-[13px]';

/**
 * Phone layout (< 820px, LAND_SPEC 2.1 mobile): no outer panel, orchard header, fruit-group headings, then one
 * card per parcel. Margins as measured on the prototype (2px insets, 11 / 9 / 10px below).
 */
export function ParcelCardList({
  farmName,
  rollup,
  groups,
  onMore,
  groupTotals,
  productName,
  canOpenDetail,
}: ParcelCardListProps) {
  const { t } = useTranslation();
  return (
    <div>
      <div className="m-0.5 mb-[11px] flex items-center gap-[9px] rounded-[11px] bg-brand-50 px-[13px] py-[11px]">
        <Trees aria-hidden className="size-[17px] shrink-0 text-brand-600" />
        <span className="text-input font-extrabold text-brand-700">{farmName}</span>
        <OrchardSummary rollup={rollup} />
      </div>
      {groups.map((group, index) => (
        <section key={group.productId}>
          {/* Margin 2px 2px 9px, later groups 20px on top (P:10886, gate B12b G-2). */}
          <h3
            className={`m-0.5 mb-[9px] ${index > 0 ? 'mt-5' : ''} flex items-center gap-2 rounded-lg bg-hairline px-3 py-2 text-badge font-bold tracking-[0.05em] text-ink-2 uppercase`}
          >
            <Sprout aria-hidden className="size-[15px] shrink-0 text-muted" />
            {t('land.group', { product: productName(group.productId) })}
            <OrchardSummary rollup={groupTotals(group.productId)} className="text-[11px]" />
          </h3>
          <ul>
            {group.shown.map((parcel) => {
              const body = (
                <CardBody
                  parcel={parcel}
                  productName={productName(parcel.productId)}
                  canOpenDetail={canOpenDetail}
                />
              );
              return (
                <li key={parcel.id}>
                  {canOpenDetail ? (
                    <Link to={ROUTES.parcel(parcel.id)} className={CARD}>
                      {body}
                    </Link>
                  ) : (
                    <div className={CARD}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {group.more > 0 && (
            <GroupMoreButton
              group={group}
              onMore={() => onMore(group.productId, group.shown.length)}
              className="mb-[9px] min-h-11 w-full rounded-[10px] px-[14px] py-0 text-body"
            />
          )}
        </section>
      ))}
    </div>
  );
}
