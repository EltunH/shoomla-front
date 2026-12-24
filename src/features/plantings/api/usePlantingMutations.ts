import { useMutation, useQueryClient } from '@tanstack/react-query';
import { financeKeys, useMayaSeasonViewStore } from '@/features/finance';
import { landKeys } from '@/features/land';
import { materialKeys } from '@/features/materials';
import { catalogKeys } from '@/features/registry';
import { isApiError } from '@/shared/api';
import type {
  CloseSeasonRequest,
  CreateLossRequest,
  CreateMoveRequest,
  CreatePlantingRequest,
  CreateVarietyRequest,
  Planting,
  LossRef,
  ReopenSeasonRequest,
  ReplantRequest,
  SetHarvestWindowRequest,
  Season,
  SeasonParcel,
  UpdatePlantingRequest,
} from '../types';
import { plantingKeys, plantingsApi } from './plantingsApi';

// A planting write changes the list, the card and the land screens that show varieties: refresh this farm's data.
function useInvalidateFarmPlantings(farmId: string) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: plantingKeys.farm(farmId) }),
      queryClient.invalidateQueries({ queryKey: plantingKeys.kpis(null) }),
      // The Maya tab reads the seasons.
      queryClient.invalidateQueries({ queryKey: financeKeys.all }),
      // «Sahədə işlək» lists a tree row per planting (P:7508-7511).
      queryClient.invalidateQueries({ queryKey: materialKeys.all }),
      // The land list shows each parcel's live sorts and variety band (P:10595, P:10869; gate B12b G-1), and the land
      // rollup, group totals and parcels their live trees (S3 LF2, AN-274).
      queryClient.invalidateQueries({ queryKey: landKeys.farm(farmId) }),
      // The same reads over every orchard («Bütün bağlar»: the sort finder chips and hits).
      queryClient.invalidateQueries({ queryKey: landKeys.org() }),
    ]);
  };
}

export function useCreatePlantingMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: (body: Omit<CreatePlantingRequest, 'farmId'>) =>
      plantingsApi.create({ ...body, farmId }),
    // The materials reads are in it: NEW also took the saplings out of the orchard's stock (P:13538-13540, AN-32).
    onSuccess: invalidate,
  });
}

/** «Digər sort…»: the new variety joins the farm's list before the planting is saved with its id (AN-33). */
export function useCreateVarietyMutation(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<CreateVarietyRequest, 'farmId'>) =>
      plantingsApi.createVariety({ ...body, farmId }),
    // The registry «Sortlar» lists it too (S3 RC4).
    onSuccess: () =>
      Promise.all(
        [plantingKeys.varieties(farmId), catalogKeys.tab('varieties')].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

export function useUpdatePlantingMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      planting,
      body,
    }: {
      planting: Planting;
      body: Omit<UpdatePlantingRequest, 'farmId' | 'updatedAt'>;
    }) => plantingsApi.update(planting.id, { ...body, farmId, updatedAt: planting.updatedAt }),
    // Also after a failure: a 409 STALE_UPDATE means what is on screen is out of date.
    onSettled: invalidate,
  });
}

export function useAddLossMutation(farmId: string) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      plantingId,
      body,
    }: {
      plantingId: string;
      body: Omit<CreateLossRequest, 'farmId'>;
    }) => plantingsApi.addLoss(plantingId, { ...body, farmId }),
    onSuccess: async (_loss, { body }) => {
      // A typed reason joins «Reyestr › İtki səbəbləri» (P:13650; backend `planting.controller.ts:72-75`).
      if (body.reason !== undefined)
        await queryClient.invalidateQueries({ queryKey: catalogKeys.tab('losses') });
      await invalidate();
    },
  });
}

export function useMovePlantingMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      plantingId,
      body,
    }: {
      plantingId: string;
      body: Omit<CreateMoveRequest, 'farmId'>;
    }) => plantingsApi.move(plantingId, { ...body, farmId }),
    onSuccess: invalidate,
  });
}

export function useDeletePlantingMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: (plantingId: string) => plantingsApi.remove(plantingId, farmId),
    // A 409 means a work entry appeared since the check: refresh what is on screen.
    onSettled: invalidate,
  });
}

// After a write, and after a 409 that says what is on screen is out of date (a stale token, a mark already taken).
const refreshAfterWrite =
  (invalidate: () => Promise<void>) => (_data: unknown, error: Error | null) =>
    !error || (isApiError(error) && error.status === 409) ? invalidate() : undefined;

/** Sahib: the bearing year of a kvartal with its row's token, or null for automatic (Z-09 b, owner Q535 a). */
export function useSetBearingYearMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      seasonId,
      row,
      bearingYear,
    }: {
      seasonId: string;
      row: SeasonParcel;
      bearingYear: number | null;
    }) =>
      plantingsApi.setBearingYear(seasonId, row.parcelId, {
        farmId,
        updatedAt: row.updatedAt,
        bearingYear,
      }),
    onSettled: refreshAfterWrite(invalidate),
  });
}

/** The sort modal window (AN-141): the status read gives the new window, `windowEnded` and out-of-window count. */
export function useSetHarvestWindowMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({ varietyId, ...body }: SetHarvestWindowRequest & { varietyId: string }) =>
      plantingsApi.setHarvestWindow(farmId, varietyId, body),
    onSuccess: invalidate,
  });
}

/**
 * «Yığım bitdi» / «Geri al» of the sort modal (Y-04): `harvest-done` or `harvest-reopen` by the mark on screen; a 409 (a
 * closed season, or another tab marked it) refreshes the season. The close checks read the marks too.
 */
export function useSetHarvestDoneMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({
      seasonId,
      varietyId,
      done,
    }: {
      seasonId: string;
      varietyId: string;
      done: boolean;
    }) => plantingsApi.markHarvest(seasonId, varietyId, done, { farmId }),
    onSettled: refreshAfterWrite(invalidate),
  });
}

/** 422 3.5.5-loss-filled: the loss's place was filled meanwhile (backend `assertOpenPlace`, BW8f3). */
export const isLossFilled = (error: unknown) =>
  isApiError(error) && error.rule === '3.5.5-loss-filled';

// After a write, and after a refusal that says the loss on screen is out of date (gone, changed or filled).
const refreshAfterLoss =
  (invalidate: () => Promise<void>) => (_data: unknown, error: Error | null) =>
    !error ||
    isLossFilled(error) ||
    (isApiError(error) && (error.status === 404 || error.status === 409))
      ? invalidate()
      : undefined;

/** Loss void (P:13654-13664): the planting card, the history and the counts change. */
export function useVoidLossMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({ loss, reason }: { loss: LossRef; reason: string }) =>
      plantingsApi.voidLoss(loss.plantingId, loss.id, farmId, { reason }),
    onSettled: refreshAfterLoss(invalidate),
  });
}

export function useReplantMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({ loss, body }: { loss: LossRef; body: Omit<ReplantRequest, 'farmId'> }) =>
      plantingsApi.replant(loss.plantingId, loss.id, { ...body, farmId }),
    onSettled: refreshAfterLoss(invalidate),
  });
}

export function useFillLossMutation(farmId: string) {
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: (loss: LossRef) => plantingsApi.fill(loss.plantingId, loss.id, farmId),
    onSettled: refreshAfterLoss(invalidate),
  });
}

export function useCloseSeasonMutation(farmId: string) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateFarmPlantings(farmId);
  return useMutation({
    mutationFn: ({ season, body }: { season: Season; body: Omit<CloseSeasonRequest, 'farmId'> }) =>
      plantingsApi.closeSeason(season.id, { ...body, farmId }),
    // The Maya of that orchard · product goes back to its open season (P:7313).
    onSuccess: (_data, { season }) => {
      useMayaSeasonViewStore.getState().clearKey(`${season.farmId}|${season.productId}`);
      // The open dialog's checks: a closed season answers them 409, so the refresh below must not ask them again.
      queryClient.removeQueries({
        queryKey: [...plantingKeys.farm(farmId), 'close-checks', season.id],
      });
    },
    // Closing or reopening moves records between seasons, so the maya of both changes: the whole farm is read again;
    // not after the expected 422 R-07a-checks warnings or a 423.
    onSettled: refreshAfterWrite(invalidate),
  });
}

export function useReopenSeasonMutation(farmId: string) {
  const queryClient = useQueryClient();
  const invalidateFarm = useInvalidateFarmPlantings(farmId);
  // A reopen removes the open season of that product: the list is read first, so the removed season's block unmounts
  // and its status / maya / parcels reads are no longer active when the rest of the farm is read again (no 404s).
  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: plantingKeys.seasons(farmId) });
    await invalidateFarm();
  };
  return useMutation({
    mutationFn: ({ season, reason }: { season: Season; reason: string }) =>
      plantingsApi.reopenSeason(season.id, { farmId, reason } satisfies ReopenSeasonRequest),
    // A reopen clears every Maya archive view (P:7327).
    onSuccess: () => useMayaSeasonViewStore.getState().clearAll(),
    // Closing or reopening moves records between seasons, so the maya of both changes: the whole farm is read again;
    // not after the expected 422 R-07a-checks warnings or a 423.
    onSettled: refreshAfterWrite(invalidate),
  });
}
