import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { formatMoney } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { catalogKeys } from '../api/catalogApi';
import { finCategoriesSource } from '../api/finCategoriesApi';
import type { FinCategoryRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a finance category (P:9909-9913): «Tip», «Mənbə», and «Qeydlər» «{n} qeyd · {sum}» / «qeyd yoxdur» from
 * the backend's count of the orchard's live records (AN-243, owner Q269 a), read again each time the detail opens. The
 * backend has no usage route yet (BR-30 extension): its 404 shows «—» (owner Q494 a); any other failure keeps the retry.
 */
export function FinCategoryDetail({ row }: { row: FinCategoryRow }) {
  const { t } = useTranslation();
  const usage = useQuery({
    queryKey: catalogKeys.usage('categories', row.id),
    queryFn: ({ signal }) => finCategoriesSource.api.usage(row.id, signal),
    staleTime: 0,
  });
  const used = usage.data;
  const missing = isApiError(usage.error) && usage.error.status === 404;
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.categories.columns.kind')}>
          {t(`registry.catalog.categories.kind.${row.type}`)}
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
              label: t('registry.catalog.categories.related.records'),
              value: missing ? (
                '—'
              ) : used === undefined ? (
                <Skeleton className="h-4 w-24" />
              ) : used.recordCount > 0 ? (
                t('registry.catalog.categories.related.count', {
                  n: used.recordCount,
                  sum: formatMoney(used.amount),
                })
              ) : (
                t('registry.catalog.categories.related.none')
              ),
            },
          ]}
        />
      )}
    </>
  );
}
