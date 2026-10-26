import { useCurrentUser, type FarmSummary } from '@/features/auth';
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
