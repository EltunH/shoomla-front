import { useState } from 'react';
import {
  useCreateParcelMutation,
  useUpdateParcelMutation,
  useUpdateTenureMutation,
} from '../api/useParcelMutations';
import {
  toParcelFields,
  toTenureFields,
  toTrellisRequest,
  type TrellisInput,
} from '../parcelFields';
import type { ImpactAnswer, Parcel, ParcelFormValues, ParcelTenure } from '../types';

export type SaveResult =
  | { ok: true; parcel: Parcel }
  | {
      ok: false;
      error: unknown;
      /** true = the parcel was saved, only its tenure failed. */
      isPartial: boolean;
    };

/**
 * Saves the wizard. Create sends the tenure inside POST /parcels; edit needs two requests because tenure has its own
 * endpoint and lock token (LAND_SPEC L-19). After a partial failure the next attempt uses the saved parcel's new
 * `updatedAt`, so a retry does not run into its own 409.
 */
export function useSaveParcel(farmId: string, parcel: Parcel | null, tenure: ParcelTenure | null) {
  const create = useCreateParcelMutation(farmId);
  const update = useUpdateParcelMutation(farmId);
  const updateTenure = useUpdateTenureMutation(farmId);
  const [latest, setLatest] = useState({ parcel, tenure });

  const save = async (
    values: ParcelFormValues,
    isTenureDirty: boolean,
    trellis: TrellisInput | null,
    impactResolution?: ImpactAnswer[],
  ): Promise<SaveResult> => {
    const fields = toParcelFields(values);
    const tenureFields = toTenureFields(values);
    if (!latest.parcel) {
      try {
        const created = await create.mutateAsync({
          ...fields,
          clientUuid: crypto.randomUUID(),
          farmId,
          productId: values.productId,
          ...(values.position === '' ? {} : { position: Number(values.position) }),
          // No tenure row means owned land (PM:149).
          ...(tenureFields.tenure === 'OWNED' ? {} : { tenure: tenureFields }),
          ...(trellis ? { trellis: toTrellisRequest(trellis) } : {}),
        });
        return { ok: true, parcel: created };
      } catch (error) {
        return { ok: false, error, isPartial: false };
      }
    }

    let saved: Parcel;
    try {
      saved = await update.mutateAsync({
        parcel: latest.parcel,
        body: impactResolution ? { ...fields, impactResolution } : fields,
      });
    } catch (error) {
      return { ok: false, error, isPartial: false };
    }
    if (!isTenureDirty || !latest.tenure) return { ok: true, parcel: saved };
    try {
      const savedTenure = await updateTenure.mutateAsync({
        parcelId: saved.id,
        current: latest.tenure,
        fields: tenureFields,
      });
      setLatest({ parcel: saved, tenure: savedTenure });
      return { ok: true, parcel: saved };
    } catch (error) {
      setLatest({ parcel: saved, tenure: latest.tenure });
      return { ok: false, error, isPartial: true };
    }
  };

  return { save, isPending: create.isPending || update.isPending || updateTenure.isPending };
}
