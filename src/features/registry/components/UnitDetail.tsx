import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { ErrorState, Skeleton } from '@/shared/ui';
import { catalogKeys } from '../api/catalogApi';
import { unitsSource } from '../api/unitsApi';
import { unitShort } from '../systemLabels';
import type { Unit } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a unit (P:9900-9903): «Qısaltma», «Mənbə», and «Anbar sətirlərində» from the backend's usage count
 * (AN-205), read again each time the detail opens. The backend has no usage route yet (BR-25 / BR-30): its 404 shows
 * «—» (owner Q494 a, Q455 note); any other failure keeps the retry.
 */
export function UnitDetail({ row }: { row: Unit }) {
  const { t } = useTranslation();
  const usage = useQuery({
    queryKey: catalogKeys.usage('units', row.id),
    queryFn: ({ signal }) => unitsSource.api.usage(row.id, signal),
    staleTime: 0,
  });
  const lines = usage.data?.stockLines;
  const missing = isApiError(usage.error) && usage.error.status === 404;
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.units.columns.short')}>
          {unitShort(row, t)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.detail.source')}>
          {t(row.systemKey ? 'registry.catalog.source.base' : 'registry.detail.sourceKind.USER')}
        </CatalogDetailRow>
      </dl>
      {usage.isError && !missing ? (
        <ErrorState error={usage.error} onRetry={() => void usage.refetch()} />
      ) : (
        <CatalogRelations
          rows={[
            {
              label: t('registry.catalog.units.related.stock'),
              value: missing ? (
                '—'
              ) : lines === undefined ? (
                <Skeleton className="h-4 w-24" />
              ) : lines > 0 ? (
                t('registry.catalog.units.related.stockCount', { n: lines })
              ) : (
                t('registry.catalog.units.related.none')
              ),
            },
          ]}
        />
      )}
    </>
  );
}
