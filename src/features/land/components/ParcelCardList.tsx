import { ChevronRight, Sprout, Trees } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { useParcelLabel } from '../hooks/useParcelLabel';
import type { ParcelGroup } from '../parcelGroups';
import type { FarmRollup, Parcel } from '../types';
import { OrchardSummary } from './OrchardSummary';
import { TenureBadge } from './TenureBadge';

type ParcelCardListProps = {
  farmName: string;
  rollup: FarmRollup | undefined;
  groups: ParcelGroup[];
  productName: (productId: string) => string;
  canOpenDetail: boolean;
};

function CardBody({ parcel, productName }: { parcel: Parcel; productName: string }) {
  const { t } = useTranslation();
  const label = useParcelLabel()(parcel);
  return (
    <>
      <span className="flex items-center gap-[10px]">
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Sprout aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-input font-bold text-ink">{label}</span>
          <span className="block text-badge text-muted">{productName}</span>
        </span>
      </span>
      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-muted tnum">
        <TenureBadge tenure={parcel.tenure} />
        <span>{t('land.rowsCount', { value: formatNumber(parcel.rowCount) })}</span>
        <span>{t('land.kpi.hectares', { value: formatHectares(parcel.areaM2) })}</span>
        <span className="font-semibold text-brand-700">
          {t('land.capacityCount', { value: formatNumber(parcel.treeCount) })}
        </span>
      </span>
    </>
  );
}

const CARD = 'block rounded-card-sm border border-border bg-surface px-[15px] py-[13px]';

/** Phone layout (< 820px, LAND_SPEC 2.1 mobile): fruit-group heading, then one card per parcel. */
export function ParcelCardList({
  farmName,
  rollup,
  groups,
  productName,
  canOpenDetail,
}: ParcelCardListProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center gap-2 rounded-card-sm bg-brand-50 px-3 py-[10px]">
        <Trees aria-hidden className="size-4 text-brand-700" />
        <span className="text-control font-extrabold text-brand-700">{farmName}</span>
        <OrchardSummary rollup={rollup} />
      </div>
      {groups.map((group) => (
        <section key={group.productId} className="flex flex-col gap-2">
          <h3 className="rounded-control bg-divider px-3 py-2 text-badge font-bold tracking-[0.05em] text-ink-2 uppercase">
            {t('land.group', { product: productName(group.productId) })}
          </h3>
          <ul className="flex flex-col gap-2">
            {group.parcels.map((parcel) => (
              <li key={parcel.id}>
                {canOpenDetail ? (
                  <Link to={ROUTES.parcel(parcel.id)} className={`${CARD} relative pr-9`}>
                    <CardBody parcel={parcel} productName={productName(parcel.productId)} />
                    <ChevronRight
                      aria-hidden
                      className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle"
                    />
                  </Link>
                ) : (
                  <div className={CARD}>
                    <CardBody parcel={parcel} productName={productName(parcel.productId)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
