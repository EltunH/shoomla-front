import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { formatDate } from '@/shared/lib/format';
import { balanceText, staffPayText } from '../staffText';
import type { StaffRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a person (P:9855-9862; live L-6): Vəzifə, Cinsiyyət, Bağ (the session farm of `farmId`), Ödəniş and
 * Ödəniş günləri as the row says them (owner Q308 a: a day-wage driver is «40 ₼/gün», not the prototype's «0 ₼/ay»),
 * the leave day of a leaver, then «İş qeydləri» (live work lines naming the person) and «Balans» (negative = «—
 * veriləcək»): «—» without them (BR-30: no balance without the money right; owner Q494 a, BW8c3 C3-10).
 */
export function StaffDetail({ row }: { row: StaffRow }) {
  const { t } = useTranslation();
  const { farms } = useSelectedFarm();
  const { workEntryCount, balance } = row;
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.staff.columns.position')}>
          {row.isDriver ? t('registry.catalog.staff.driver') : row.position || '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.staff.detail.gender')}>
          {t(`registry.catalog.staff.gender.${row.gender}`)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.staff.detail.farm')}>
          {farms.find((farm) => farm.id === row.farmId)?.name ?? '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.staff.columns.pay')}>
          {staffPayText(row, t)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.staff.detail.payday')}>
          {row.payMode === 'MONTHLY'
            ? row.payday || '—'
            : t(`registry.catalog.staff.detail.schedule.${row.payMode}`)}
        </CatalogDetailRow>
        {!row.active && row.leftOn && (
          <CatalogDetailRow label={t('registry.catalog.staff.detail.leftOn')}>
            {t('registry.catalog.staff.detail.leftValue', { date: formatDate(row.leftOn) })}
          </CatalogDetailRow>
        )}
      </dl>
      <CatalogRelations
        rows={[
          {
            label: t('registry.catalog.staff.detail.entries'),
            value:
              workEntryCount === undefined
                ? '—'
                : workEntryCount > 0
                  ? t('registry.catalog.staff.detail.entryCount', { n: workEntryCount })
                  : t('registry.catalog.staff.detail.entriesNone'),
          },
          {
            label: t('registry.catalog.staff.detail.balance'),
            value: balance === undefined || balance === null ? '—' : balanceText(balance, t),
          },
        ]}
      />
    </>
  );
}
