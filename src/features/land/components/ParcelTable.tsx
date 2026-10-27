import { ChevronRight, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useTerm } from '@/features/farm-scope';
import { ROUTES } from '@/shared/config/routes';
import { formatHectares, formatNumber } from '@/shared/lib/format';
import { Table, TableHead, Td, Th, Tr } from '@/shared/ui';
import { useParcelLabel } from '../hooks/useParcelLabel';
import type { ParcelGroup } from '../parcelGroups';
import type { Parcel } from '../types';

type ParcelTableProps = {
  groups: ParcelGroup[];
  productName: (productId: string) => string;
  canOpenDetail: boolean;
};

function ParcelName({ parcel, canOpenDetail }: { parcel: Parcel; canOpenDetail: boolean }) {
  const label = useParcelLabel()(parcel);
  if (!canOpenDetail) return <span className="font-bold text-ink">{label}</span>;
  return (
    <Link to={ROUTES.parcel(parcel.id)} className="font-bold text-ink hover:underline">
      {label}
    </Link>
  );
}

/** Desktop ledger (LAND_SPEC 2.1): one fruit-group header row, then its parcels in backend order. */
export function ParcelTable({ groups, productName, canOpenDetail }: ParcelTableProps) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const columnCount = canOpenDetail ? 7 : 6;
  return (
    <Table>
      <TableHead>
        <tr>
          <Th>{level2}</Th>
          <Th>{t('land.columns.product')}</Th>
          <Th align="right">{t('land.columns.rows')}</Th>
          <Th align="right">{t('land.columns.area')}</Th>
          <Th align="right" title={t('land.capacityHint')}>
            {t('land.columns.capacity')}
          </Th>
          <Th>{t('land.columns.irrigation')}</Th>
          {canOpenDetail && (
            <Th>
              <span className="sr-only">{t('common.actions.open')}</span>
            </Th>
          )}
        </tr>
      </TableHead>
      {groups.map((group) => (
        <tbody key={group.productId}>
          <tr className="border-t border-divider bg-brand-50">
            <th
              scope="colgroup"
              colSpan={columnCount}
              className="px-5 py-[9px] text-left text-badge font-bold tracking-[0.04em] text-brand-700 uppercase"
            >
              {t('land.group', { product: productName(group.productId) })}
            </th>
          </tr>
          {group.parcels.map((parcel) => (
            <Tr key={parcel.id}>
              <Td>
                <span className="flex items-center gap-[10px]">
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Sprout aria-hidden className="size-4" />
                  </span>
                  <ParcelName parcel={parcel} canOpenDetail={canOpenDetail} />
                </span>
              </Td>
              <Td>{productName(parcel.productId)}</Td>
              <Td isNumeric>{formatNumber(parcel.rowCount)}</Td>
              <Td isNumeric>{formatHectares(parcel.areaM2)}</Td>
              <Td isNumeric className="font-bold text-brand-700">
                {formatNumber(parcel.treeCount)}
              </Td>
              <Td className="text-muted">{t(`land.irrigation.${parcel.irrigation ?? 'none'}`)}</Td>
              {canOpenDetail && (
                <Td className="w-5 text-subtle">
                  <ChevronRight aria-hidden className="size-4" />
                </Td>
              )}
            </Tr>
          ))}
        </tbody>
      ))}
    </Table>
  );
}
