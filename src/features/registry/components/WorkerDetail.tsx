import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { formatMoney } from '@/shared/lib/format';
import type { WorkerCategoryRow } from '../types';
import { workerKindText, workerRateText } from '../workerText';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a day-labour category (P:9891-9899; live W-5): Ödəniş tipi, the two rates as the row has them (owner
 * Q313 a: the row's current rates, not a seed text), «Qadın» «kişi qiyməti işlədilir» without its own, Mənbə (every
 * row is the orchard's own, Q312 a), then «İş qeydləri» (live lines with it in the crew) and «Balans» (negative =
 * «— veriləcək»), not in the backend yet (BR-30, BR-25; AN-253, AN-256): «—» without them (owner Q494 a).
 */
export function WorkerDetail({ row }: { row: WorkerCategoryRow }) {
  const { t } = useTranslation();
  // The live relations are not in the backend yet (BR-30, BR-25): a row without them shows «—» (owner Q494 a).
  const { entryCount, balance } = row;
  const { farm, farms } = useSelectedFarm();
  return (
    <>
      <dl>
        {/* «Bütün bağlar»: the row's orchard (BG1b G-12; same-named categories of two orchards). */}
        {farm === null && (
          <CatalogDetailRow label={t('registry.detail.farm')}>
            {farms.find((item) => item.id === row.farmId)?.name ?? '—'}
          </CatalogDetailRow>
        )}
        <CatalogDetailRow label={t('registry.catalog.workers.columns.kind')}>
          {workerKindText(row, t)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.workers.detail.rate')}>
          {workerRateText(row, t)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.workers.detail.rateFemale')}>
          {row.rateFemale
            ? t('registry.catalog.workers.perDay', { amount: formatMoney(row.rateFemale) })
            : t('registry.catalog.workers.detail.maleRateUsed')}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.workers.detail.source')}>
          {t('registry.catalog.workers.detail.userSource')}
        </CatalogDetailRow>
      </dl>
      <CatalogRelations
        rows={[
          {
            label: t('registry.catalog.staff.detail.entries'),
            value:
              entryCount === undefined
                ? '—'
                : entryCount > 0
                  ? t('registry.catalog.staff.detail.entryCount', { n: entryCount })
                  : t('registry.catalog.staff.detail.entriesNone'),
          },
          {
            label: t('registry.catalog.staff.detail.balance'),
            value:
              balance === undefined || balance === null
                ? '—'
                : balance < 0
                  ? t('registry.catalog.staff.detail.balanceOwed', { amount: formatMoney(balance) })
                  : formatMoney(balance),
          },
        ]}
      />
    </>
  );
}
