import { apiAllPages, farmScopeQuery, queryRoots } from '@/shared/api';
import { staffRowSchema } from '../schemas';
import type { StaffFields, StaffRow } from '../types';
import { catalogApi } from './catalogApi';

const api = catalogApi<StaffRow, StaffFields>('/employees', staffRowSchema);

/**
 * «Reyestr › İşçilər» (AN-245): `GET /v1/employees`, the paged list field work, finance and materials read for their
 * person pickers (their own key, their own schema); no `farmId` = every held orchard («Bütün bağlar», AN-5). A write
 * (create, edit, switch, delete) reaches those pickers, the salary month and the «Bu gün» salary groups (AN-249).
 */
export const staffSource = {
  segment: 'staff',
  invalidates: [queryRoots.fieldWork, queryRoots.finance],
  api: {
    ...api,
    list: (farmId: string | null, signal?: AbortSignal) =>
      apiAllPages('/employees', staffRowSchema, farmScopeQuery(farmId), signal),
  },
} as const;
