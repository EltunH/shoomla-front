import { distinctVarietyIds } from '../format';
import { usePlantingsByParcel } from '../hooks/useParcelPlantings';

/**
 * Land detail attribute «Sortlar» (PLANTINGS_SPEC section 6): names of the parcel's varieties, the same list the
 * plantings screen shows for the parcel (a dedupe of the API list, no arithmetic). Empty: `emptyText`.
 */
export function ParcelVarieties({
  farmId,
  parcelId,
  emptyText,
}: {
  farmId: string;
  parcelId: string;
  emptyText: string;
}) {
  const data = usePlantingsByParcel(farmId);
  if (data.isPending || data.error) return '—';
  const names = distinctVarietyIds(data.plantingsOf(parcelId)).map((id) => data.varietyName(id));
  return names.length ? names.join(', ') : emptyText;
}
