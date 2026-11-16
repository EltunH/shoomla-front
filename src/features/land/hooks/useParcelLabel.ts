import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatOrdinalAz } from '@/shared/lib/format';
import type { Parcel } from '../types';

/** The label maker for one level-2 term; outside a hook where one list holds several orchards («Bütün bağlar»). */
export const parcelLabelOf = (t: TFunction, level2: string) => {
  const term = level2.toLocaleLowerCase('az');
  return (parcel: Pick<Parcel, 'position'>) => {
    if (parcel.position === null) return level2;
    return t('land.parcelLabel', {
      ordinal: formatOrdinalAz(parcel.position),
      n: parcel.position,
      term,
    });
  };
};

/**
 * «4-cü kvartal»: the label is display formatting of the backend `position` with the tenant's level-2 term
 * (LAND_SPEC L-21: whether the API returns a label itself is still open, docs/API_NEEDS.md AN-20).
 */
export function useParcelLabel(orchardId?: string) {
  const { t } = useTranslation();
  return parcelLabelOf(t, useTerm(orchardId).level2);
}
