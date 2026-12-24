import { useState } from 'react';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import {
  useCreateParcelMutation,
  useUpdateParcelMutation,
  useUpdateTenureMutation,
  useWriteTrellisMutation,
} from '../api/useParcelMutations';
import {
  keptGroups,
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
 * Saves the wizard. Create sends the tenure inside POST /parcels with a `clientUuid` per content (a retry gets the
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
  // Step 4 is its own write with its own key (BR-41, FF-e-2): a changed material keeps the kvartal's.
  const parcelKey = useRetryKey();
  const trellisKey = useRetryKey();

  const save = async (
    values: ParcelFormValues,
    isTenureDirty: boolean,
    trellis: TrellisInput | null,
    applyImpact = false,
  ): Promise<SaveResult> => {
    const tenureFields = toTenureFields(values, seesMoney);
    if (!latest.parcel) {
      const body = {
        ...toCreateFields(values),
        farmId,
        productId: values.productId,
        ...(values.position === '' ? {} : { position: Number(values.position) }),
        // No tenure row means owned land (PM:149).
        ...(tenureFields.tenure === 'OWNED' ? {} : { tenure: tenureFields }),
      };
      let created: Parcel;
      try {
        created = await create.mutateAsync({ ...body, clientUuid: parcelKey(body) });
      } catch (error) {
        return { ok: false, error, isPartial: false };
      }
      if (!trellis) return { ok: true, parcel: created };
      // The kvartal is a part of the content: another one's material is another record.
      const material = toTrellisRequest(trellis, keptGroups(values.rowGroups));
      const clientUuid = trellisKey({ parcelId: created.id, ...material });
      try {
        await writeTrellis.mutateAsync({
          parcelId: created.id,
          body: { clientUuid, farmId, ...material },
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
