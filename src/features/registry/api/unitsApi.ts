import { apiRequest, queryRoots } from '@/shared/api';
import { unitSchema, unitUsageSchema } from '../schemas';
import { orderUnits } from '../systemLabels';
import type { Unit, UnitFields } from '../types';
import { catalogApi, catalogKeys } from './catalogApi';

/**
 * «Reyestr › Vahidlər» (openapi `/v1/units`): one organisation-wide list, no `farmId` (P:7645, P:9780); writes only by
 * a caller who covers every orchard (D20, else 403 FORBIDDEN_SCOPE). The backend orders by name; the tab shows the
 * system rows first in the label map's order, then the user rows by creation (AN-202, Q202 a).
 */
const api = catalogApi<Unit, UnitFields>('/units', unitSchema, 'organisation');

export const unitsSource = {
  segment: 'units',
  // The product and task rows show a unit's short (BW8b2, BW8b4), field work its task units.
  invalidates: [catalogKeys.tab('products'), catalogKeys.tab('tasks'), queryRoots.fieldWork],
  api: {
    ...api,
    list: async (farmId: string | null, signal?: AbortSignal) =>
      orderUnits(await api.list(farmId, signal)),
    /**
     * Stock lines that use the unit, every orchard (AN-205; owner Q205 a). Not in the backend yet (BR-25 / BR-30): a 404
     * shows «—» (owner Q494 a).
     */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, unitUsageSchema, signal ? { signal } : {}),
  },
} as const;

/** The organisation's units (every page), for another module's join by id (field work's task units, BW8b4). */
export const readUnits = (signal?: AbortSignal) => unitsSource.api.list(null, signal);
