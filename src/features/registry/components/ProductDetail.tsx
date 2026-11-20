import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { ErrorState, Skeleton } from '@/shared/ui';
import { catalogKeys } from '../api/catalogApi';
import { productsSource } from '../api/productsApi';
import { productCategoryName, unitShort, varietyChipName } from '../systemLabels';
import type { ProductRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a product (P:9904-9908): «Kateqoriya», «Vahid», «Mənbə»; «Əlaqəli qeydlər — canlı»: the row's live
 * sorts and the kvartals of that product in every orchard, the backend's count (AN-215), read again on each open. The
 * count is named in the selected orchard's own term (owner Q128; «Bütün bağlar»: the base term). The backend has no
 * usage route yet (BR-30): its 404 shows «—» (owner Q494 a, Q455 note); any other failure keeps the retry.
 */
export function ProductDetail({ row }: { row: ProductRow }) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const usage = useQuery({
    queryKey: catalogKeys.usage('products', row.id),
    queryFn: ({ signal }) => productsSource.api.usage(row.id, signal),
    staleTime: 0,
  });
  const parcels = usage.data?.parcels;
  const missing = isApiError(usage.error) && usage.error.status === 404;
  const sorts = row.sorts ?? [];
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.products.columns.category')}>
          {row.category ? productCategoryName(row.category, t) : '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.products.columns.unit')}>
          {row.unit ? unitShort(row.unit, t) : '—'}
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
              label: t('registry.catalog.products.columns.sorts'),
              value:
                sorts.length > 0
                  ? t('registry.catalog.products.related.sorts', {
                      n: sorts.length,
                      names: sorts.map((sort) => varietyChipName(sort, t)).join(', '),
                    })
                  : t('registry.catalog.products.related.noSorts'),
            },
            {
              label: t('registry.catalog.products.related.parcels', terms),
              value: missing ? (
                '—'
              ) : parcels === undefined ? (
                <Skeleton className="h-4 w-24" />
              ) : parcels > 0 ? (
                t('registry.catalog.products.related.parcelCount', { ...terms, n: parcels })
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
