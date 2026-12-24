import { errorMessageKey, isApiError } from '@/shared/api';

const GONE = {
  parcelId: 'irrigation.refused.parcel',
  lakeId: 'irrigation.refused.lake',
  parcelIds: 'irrigation.refused.served',
} as const;

/** The text of a refused log, schedule or lake: what the rule names (b4.md F-7), else the general one. */
export function refusalKey(error: unknown) {
  if (isApiError(error)) {
    if (error.rule === '3.10.5-fk' && error.field && error.field in GONE)
      return GONE[error.field as keyof typeof GONE];
    if (error.rule === '3.6.5-responsible') return 'irrigation.refused.person';
    if (error.rule === '3.0.9-3') return 'irrigation.refused.future';
    if (error.rule === '3.3.5-lake-volume') return 'irrigation.refused.volume';
  }
  return errorMessageKey(error);
}
