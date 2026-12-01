import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { formatUpTo } from '@/shared/lib/format';
import { taskUnitText } from '../taskText';
import type { TaskTypeRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a task type (P:9882-9890; live L-9): «Qrup», «Vahid», «Material tələbi», the norm, on an orchard the
 * median of the last 10 completed lines, «Necə hesablanır», «Mənbə», and «İş qeydləri». The norm is this orchard's hand
 * norm (BR-29, owner Q494 re-decided), without one «yazılmayıb — son 10 qeydin medianı işləyir», under «Bütün bağlar»
 * «bağ seçin — norma bağ-bağdır» (P:9885; frontend texts, no figure); the median and the line counts are not in the backend
 * (AN-226, AN-227, BR-30): «—» (owner Q494 a). An observation task has no norm and no median (owner Q242 a, planned).
 */
export function TaskTypeDetail({ row }: { row: TaskTypeRow }) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const isObservation = row.unitId === null;
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.tasks.columns.group')}>
          {t(`registry.catalog.tasks.group.${row.workGroup}`)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.tasks.columns.unit')}>
          {taskUnitText(row, t)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.tasks.columns.material')}>
          {t(
            row.needsMaterial
              ? 'registry.catalog.tasks.material.on'
              : 'registry.catalog.tasks.material.off',
          )}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.tasks.detail.norm')}>
          {isObservation
            ? t('registry.catalog.tasks.norm.observation')
            : farmId === null
              ? t('registry.catalog.tasks.detail.normAllFarms')
              : row.normMilli == null
                ? t('registry.catalog.tasks.detail.normNone')
                : t('registry.catalog.tasks.detail.normManual', {
                    value: formatUpTo(row.normMilli / 1000, 2),
                    unit: taskUnitText(row, t),
                  })}
        </CatalogDetailRow>
        {!isObservation && farmId !== null && (
          <CatalogDetailRow label={t('registry.catalog.tasks.detail.median')}>—</CatalogDetailRow>
        )}
        <CatalogDetailRow label={t('registry.catalog.tasks.detail.how')}>
          {t('registry.catalog.tasks.detail.howText')}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.detail.source')}>
          {t(row.systemKey ? 'registry.catalog.source.base' : 'registry.detail.sourceKind.USER')}
        </CatalogDetailRow>
      </dl>
      <CatalogRelations
        rows={[{ label: t('registry.catalog.tasks.detail.entries'), value: '—' }]}
      />
    </>
  );
}
