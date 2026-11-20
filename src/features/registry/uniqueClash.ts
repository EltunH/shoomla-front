import { isApiError, type ApiError } from '@/shared/api';
import { partyDuplicateSchema } from './schemas';

/**
 * A catalogue name clash on a create or a rename: 422 `VALIDATION` rule `3.10.5-unique` with the existing row in
 * `details` (3.10-registry.md:93; PLAN-registry R-e; AN-206). Product categories keep their own answer (:93).
 */
export const isUniqueClash = (error: unknown): error is ApiError =>
  isApiError(error) && error.code === 'VALIDATION' && error.rule === '3.10.5-unique';

/** The party holding a used name, when the 422 names it (AN-278): the party form and the quick add read it. */
export const partyHolderOf = (error: unknown) =>
  isUniqueClash(error) ? partyDuplicateSchema.safeParse(error.details).data?.existing : undefined;
