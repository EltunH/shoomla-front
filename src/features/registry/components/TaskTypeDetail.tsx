import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { formatUpTo } from '@/shared/lib/format';
import type { TaskTypeRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a task type (P:9882-9890; live L-9): «Qrup», «Vahid», «Material tələbi», the norm (this orchard's hand
 * value, or «yazılmayıb …»; «bağ seçin …» in «Bütün bağlar»), on an orchard the backend's median of the last 10
 * completed lines (AN-226), «Necə hesablanır», «Mənbə», and «İş qeydləri» (the non-cancelled lines, AN-227). An
 * observation task has no norm and no median (owner Q242 a, planned).
 */
export function TaskTypeDetail({ row }: { row: TaskTypeRow }) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const { unit } = row;
  const norm =
    unit === null
      ? t('registry.catalog.tasks.norm.observation')
      : farmId === null
        ? t('registry.catalog.tasks.detail.normAllFarms')
        : row.norm !== null
          ? t('registry.catalog.tasks.detail.normManual', { value: formatUpTo(row.norm, 2), unit })
          : t('registry.catalog.tasks.detail.normNone');
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.tasks.columns.group')}>
          {t(`registry.catalog.tasks.group.${row.group}`)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.tasks.columns.unit')}>
          {unit ?? t('registry.catalog.tasks.observation')}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.tasks.columns.material')}>
          {t(
            row.needsMaterial
              ? 'registry.catalog.tasks.material.on'
              : 'registry.catalog.tasks.material.off',
          )}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.tasks.detail.norm')}>{norm}</CatalogDetailRow>
        {unit !== null && farmId !== null && (
          <CatalogDetailRow label={t('registry.catalog.tasks.detail.median')}>
            {row.median
              ? t('registry.catalog.tasks.detail.medianValue', {
                  value: formatUpTo(row.median.value, 1),
                  unit,
                  n: row.median.count,
                })
              : t('registry.catalog.tasks.detail.medianNone')}
          </CatalogDetailRow>
        )}
        <CatalogDetailRow label={t('registry.catalog.tasks.detail.how')}>
          {t('registry.catalog.tasks.detail.howText')}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.detail.source')}>
          {t(row.systemKey ? 'registry.catalog.source.base' : 'registry.detail.sourceKind.USER')}
        </CatalogDetailRow>
      </dl>
      <CatalogRelations
        rows={[
          {
            label: t('registry.catalog.tasks.detail.entries'),
            value:
              row.entryCount > 0
                ? t('registry.catalog.tasks.detail.entryCount', { n: row.entryCount })
                : t('registry.catalog.tasks.detail.entriesNone'),
          },
        ]}
      />
    </>
  );
}
