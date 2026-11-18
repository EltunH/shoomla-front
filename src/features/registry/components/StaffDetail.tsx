import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { staffPayText } from '../staffText';
import type { StaffRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a person (P:9855-9862; live L-6): Vəzifə, Cinsiyyət, Bağ, Ödəniş and Ödəniş günləri as the row says
 * them (owner Q308 a: a day-wage driver is «40 ₼/gün», not the prototype's «0 ₼/ay»), the leave day of a leaver, then
 * «İş qeydləri» (live work lines naming the person) and «Balans» (negative = «— veriləcək») from the backend (AN-245).
 */
export function StaffDetail({ row }: { row: StaffRow }) {
  const { t } = useTranslation();
  const balance = row.balance ?? 0;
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
          {row.farmName}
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
              row.workEntryCount > 0
                ? t('registry.catalog.staff.detail.entryCount', { n: row.workEntryCount })
                : t('registry.catalog.staff.detail.entriesNone'),
          },
          {
            label: t('registry.catalog.staff.detail.balance'),
            value:
              balance < 0
                ? t('registry.catalog.staff.detail.balanceOwed', { amount: formatMoney(balance) })
                : formatMoney(balance),
          },
        ]}
      />
    </>
  );
}
