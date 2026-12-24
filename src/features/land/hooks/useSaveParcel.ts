import { useState } from 'react';
import {
  useCreateParcelMutation,
  useUpdateParcelMutation,
  useUpdateTenureMutation,
  useWriteTrellisMutation,
} from '../api/useParcelMutations';
import {
  keptGroupCount,
  toCreateFields,
  toParcelFields,
  toTenureFields,
  toTrellisRequest,
  type TrellisInput,
} from '../parcelFields';
import type { Parcel, ParcelFormValues, ParcelTenure } from '../types';

export type SaveResult =
  | {
      ok: true;
      parcel: Parcel;
      /** true = the kvartal was created, its step 4 material was not written (owner Q526 a). */
      isMaterialLost?: boolean;
    }
  | {
      ok: false;
      error: unknown;
      /** true = the parcel was saved, only its tenure failed. */
      isPartial: boolean;
    };

/**
 * Saves the wizard. Create sends the tenure inside POST /parcels with one `clientUuid` per open wizard (a retry gets the
 * kvartal its first attempt made), then step 4 as its own write (Q526 a, BR-41); edit needs two requests because tenure
 * has its own endpoint and lock token (LAND_SPEC L-19). After a partial failure the next attempt uses the saved parcel's
 * new `updatedAt`, so a retry does not run into its own 409.
 */
export function useSaveParcel(
  farmId: string,
  parcel: Parcel | null,
  tenure: ParcelTenure | null,
  /** The writer sees money on this orchard; else the lease goes without its fee and schedule. */
  seesMoney: boolean,
) {
  const create = useCreateParcelMutation(farmId);
  const writeTrellis = useWriteTrellisMutation(farmId);
  const update = useUpdateParcelMutation(farmId);
  const updateTenure = useUpdateTenureMutation(farmId);
  const [latest, setLatest] = useState({ parcel, tenure });
  const [clientUuid] = useState(() => crypto.randomUUID());
  // Step 4's own retry key, one per open wizard (BR-41, FF-e-2).
  const [trellisUuid] = useState(() => crypto.randomUUID());

  const save = async (
    values: ParcelFormValues,
    isTenureDirty: boolean,
    trellis: TrellisInput | null,
    applyImpact = false,
  ): Promise<SaveResult> => {
    const tenureFields = toTenureFields(values, seesMoney);
    if (!latest.parcel) {
      let created: Parcel;
      try {
        created = await create.mutateAsync({
          ...toCreateFields(values),
          clientUuid,
          farmId,
          productId: values.productId,
          ...(values.position === '' ? {} : { position: Number(values.position) }),
          // No tenure row means owned land (PM:149).
          ...(tenureFields.tenure === 'OWNED' ? {} : { tenure: tenureFields }),
        });
      } catch (error) {
        return { ok: false, error, isPartial: false };
      }
      if (!trellis) return { ok: true, parcel: created };
      try {
        await writeTrellis.mutateAsync({
          parcelId: created.id,
          body: {
            clientUuid: trellisUuid,
            farmId,
            ...toTrellisRequest(trellis, keptGroupCount(values.rowGroups)),
          },
        });
        return { ok: true, parcel: created };
      } catch {
        return { ok: true, parcel: created, isMaterialLost: true };
      }
    }

    let saved: Parcel;
    try {
      const fields = toParcelFields(values);
      saved = await update.mutateAsync({
        parcel: latest.parcel,
        body: applyImpact ? { ...fields, applyImpact } : fields,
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

  return {
    save,
    isPending:
      create.isPending || writeTrellis.isPending || update.isPending || updateTenure.isPending,
  };
}
