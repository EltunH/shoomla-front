import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { ErrorState, Skeleton } from '@/shared/ui';
import { catalogKeys } from '../api/catalogApi';
import { varietiesSource } from '../api/varietiesApi';
import { productName } from '../systemLabels';
import type { VarietyRow } from '../types';
import { ripeningText, storageText } from '../varietyText';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

/**
 * Detail body of a variety (P:9873-9881): «Məhsul», «Yetişmə», «Saxlama (ay)» (this orchard's values), «Mənbə» (user, base,
 * or a base sort this farm changed, P:9878: only the backend's `overridesBase` says so, owner Q499 b, BR-75; the app
 * compares nothing), and «Əkmə qeydləri»: the backend's count of
 * the sort's plantings and their kvartals by id (AN-221, owner Q230 a), read again on each open, in the orchard's own
 * term (Q128). The backend has no usage route yet (BR-30 extension): its 404 shows «—» (owner Q494 a).
 */
export function VarietyDetail({ row }: { row: VarietyRow }) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const usage = useQuery({
    queryKey: catalogKeys.usage('varieties', row.id),
    queryFn: ({ signal }) => varietiesSource.api.usage(row.id, signal),
    staleTime: 0,
  });
  const missing = isApiError(usage.error) && usage.error.status === 404;
  const source = row.systemKey
    ? row.overridesBase
      ? 'registry.catalog.varieties.source.overridden'
      : 'registry.catalog.source.base'
    : 'registry.detail.sourceKind.USER';
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.varieties.columns.product')}>
          {row.product ? productName(row.product, t) : '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.varieties.columns.ripen')}>
          {ripeningText(row, t)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.varieties.columns.keep')}>
          {storageText(row)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.detail.source')}>{t(source)}</CatalogDetailRow>
      </dl>
      {usage.isError && !missing ? (
        <ErrorState error={usage.error} onRetry={() => void usage.refetch()} />
      ) : (
        <CatalogRelations
          rows={[
            {
              label: t('registry.catalog.varieties.related.plantings'),
              value: missing ? (
                '—'
              ) : !usage.data ? (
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
