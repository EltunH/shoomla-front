import { useState } from 'react';
import { PlantingDrawer, type PlantingDrawerTarget } from '../components/PlantingDrawer';
import type { Planting } from '../types';

/**
 * The planting drawer and its openers. Used by the plantings screen and, through the page layer, by the land detail
 * («Əkmə qeyd et», P:10592), which preselects the parcel and its first variety.
 */
export function usePlantingDrawer(farmId: string | null, onSaved?: (planting: Planting) => void) {
  const [target, setTarget] = useState<PlantingDrawerTarget | null>(null);
  const drawer =
    target && farmId ? (
      <PlantingDrawer
        farmId={farmId}
        target={target}
        onClose={() => setTarget(null)}
        onSaved={onSaved}
      />
    ) : null;
  return {
    openCreate: (parcelId: string | null) => setTarget({ kind: 'create', parcelId }),
    openEdit: (planting: Planting) => setTarget({ kind: 'edit', planting }),
    drawer,
  };
}
