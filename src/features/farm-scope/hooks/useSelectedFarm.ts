import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import {
  accessOf,
  authKeys,
  useCurrentUser,
  type Access,
  type CurrentUser,
  type FarmSummary,
} from '@/features/auth';
import { ALL_FARMS, useFarmScopeStore } from '../store/useFarmScopeStore';

export type SelectedFarm = {
  farms: FarmSummary[];
  /** null = "Bütün bağlar" (all orchards). */
  farm: FarmSummary | null;
  farmId: string | null;
  isAllFarms: boolean;
  canSelectAll: boolean;
  select: (selection: string) => void;
};

function resolveFarm(selection: string | null, farms: FarmSummary[], canSelectAll: boolean) {
  if (selection === ALL_FARMS && canSelectAll) return null;
  const chosen = farms.find((farm) => farm.id === selection);
  if (chosen) return chosen;
  // Default after sign-in is the first orchard, not "all" (prototype L6868).
  return farms.find((farm) => farm.status === 'ACTIVE') ?? farms[0] ?? null;
}

/** The header farm id of a user for a stored choice (null = «Bütün bağlar»), as `useSelectedFarm` resolves it. */
export const selectedFarmIdOf = (
  user: Pick<CurrentUser, 'farms' | 'farmIds'>,
  selection: string | null,
) => resolveFarm(selection, user.farms, user.farmIds.length === 0)?.id ?? null;

/** The rights on the farm the app opens on after sign-in (the stored choice, else the first farm; P:16727-16732). */
export const landingAccessOf = (
  user: Pick<CurrentUser, 'role' | 'farms' | 'farmIds' | 'permissions'>,
) => accessOf(user, selectedFarmIdOf(user, useFarmScopeStore.getState().selection));

/** The orchard the whole UI is filtered by. A stale or out-of-scope stored choice falls back to the first farm. */
export function useSelectedFarm(): SelectedFarm {
  const user = useCurrentUser();
  const selection = useFarmScopeStore((state) => state.selection);
  const select = useFarmScopeStore((state) => state.select);
  // An empty farm scope means the user may see every orchard of the organisation (3.01 /auth/me).
  const canSelectAll = user.farmIds.length === 0;
  const farm = resolveFarm(selection, user.farms, canSelectAll);

  return {
    farms: user.farms,
    farm,
    farmId: farm?.id ?? null,
    isAllFarms: farm === null,
    canSelectAll,
    select,
  };
}

/**
 * The caller's rights on the screen (group RE5, AN-314): those of the header farm, or of every farm under «Bütün
 * bağlar» (a module shows when one farm shows it, a write needs every farm).
 */
export function useAccess(): Access {
  const user = useCurrentUser();
  const { farmId } = useSelectedFarm();
  return useMemo(() => accessOf(user, farmId), [user, farmId]);
}

/** A header farm switch reads the caller's permissions again (group RE5, owner Q492 a). Mounted once, in the shell. */
export function useRereadOnFarmSwitch() {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      useFarmScopeStore.subscribe((state, previous) => {
        if (state.selection !== previous.selection)
          void queryClient.invalidateQueries({ queryKey: authKeys.me() });
      }),
    [queryClient],
  );
}
