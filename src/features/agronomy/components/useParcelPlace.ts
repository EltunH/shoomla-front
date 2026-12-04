import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { allParcelsQueryOptions, useParcelLabel, useProductName } from '@/features/land';

/**
 * «{product} bağı · {kvartal}» of one parcel (the card's where line, the feed's block, P:11834, P:2304); null for the whole
 * orchard, «—» while the parcel is not known. Every parcel of the orchard (both statuses: an archived kvartal keeps its
 * name on an old card).
 */
export function useParcelPlace(farmId: string, parcelId: string | null) {
  const { t } = useTranslation();
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  const { queryKey, queryFn } = allParcelsQueryOptions(farmId, 'ACTIVE');
  const parcels = useQuery({ queryKey, queryFn, enabled: parcelId !== null });
  if (parcelId === null) return null;
  const parcel = parcels.data?.find((item) => item.id === parcelId);
  return parcel
    ? t('agronomy.card.place', {
        product: productName(parcel.productId, parcel.productName),
        label: parcelLabel(parcel),
      })
    : '—';
}
