import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { ErrorState, Skeleton } from '@/shared/ui';
import { catalogKeys } from '../api/catalogApi';
import { varietiesSource } from '../api/varietiesApi';
import type { VarietyRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a variety (P:9873-9881): «Məhsul», «Yetişmə», «Saxlama (ay)» (this orchard's values), «Mənbə» (a base
 * sort says when ripen / keep differ from its defaults), and «Əkmə qeydləri»: the backend's count of the sort's
 * plantings and their kvartals by id (AN-221, owner Q230 a), read again on each open, in the orchard's own term (Q128).
 */
export function VarietyDetail({ row }: { row: VarietyRow }) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const usage = useQuery({
    queryKey: catalogKeys.usage('varieties', row.id),
    queryFn: ({ signal }) => varietiesSource.api.usage(row.id, signal),
    staleTime: 0,
  });
  const source = row.systemKey
    ? row.overridden
      ? 'registry.catalog.varieties.source.overridden'
      : 'registry.catalog.source.base'
    : 'registry.detail.sourceKind.USER';
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.varieties.columns.product')}>
          {row.product.name || '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.varieties.columns.ripen')}>
          {row.ripen ?? '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.varieties.columns.keep')}>
          {row.keep ?? '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.detail.source')}>{t(source)}</CatalogDetailRow>
      </dl>
      {usage.isError ? (
        <ErrorState error={usage.error} onRetry={() => void usage.refetch()} />
      ) : (
        <CatalogRelations
          rows={[
            {
              label: t('registry.catalog.varieties.related.plantings'),
              value: !usage.data ? (
                <Skeleton className="h-4 w-24" />
              ) : usage.data.plantings > 0 ? (
                t('registry.catalog.varieties.related.plantingCount', {
                  ...terms,
                  n: usage.data.plantings,
                  k: usage.data.parcels,
                })
              ) : (
                t('registry.catalog.varieties.related.none')
              ),
            },
          ]}
        />
      )}
    </>
  );
}
