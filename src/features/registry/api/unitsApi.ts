import { apiRequest } from '@/shared/api';
import { unitSchema, unitUsageSchema } from '../schemas';
import type { Unit, UnitFields } from '../types';
import { catalogApi } from './catalogApi';

/** «Reyestr › Vahidlər» (AN-203): one organisation-wide list, no `farmId` (P:7645, P:9780). */
const api = catalogApi<Unit, UnitFields>('/units', unitSchema, 'organisation');

export const unitsSource = {
  segment: 'units',
  api: {
    ...api,
    /** Stock lines that use the unit, every orchard, by name or short (AN-205; owner Q205 a, planned). */
    usage: (id: string, signal?: AbortSignal) =>
      apiRequest(`${api.one(id)}/usage`, unitUsageSchema, signal ? { signal } : {}),
  },
} as const;
