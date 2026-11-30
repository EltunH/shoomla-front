import type { ParseKeys } from 'i18next';
import { isApiError, type ApiErrorCode } from './ApiError';

const MESSAGE_BY_CODE: Partial<Record<ApiErrorCode, ParseKeys>> = {
  NETWORK: 'common.errors.network',
  UNAVAILABLE: 'common.errors.unavailable',
  FORBIDDEN_SCOPE: 'common.errors.forbidden',
  NOT_FOUND: 'common.errors.notFound',
  STALE_UPDATE: 'common.errors.stale',
  // The last active Sahib of the organisation (3.02-users.md:77).
  LAST_OWNER: 'common.errors.lastOwner',
  RATE_LIMITED: 'common.errors.rateLimited',
  LOCKED: 'common.errors.locked',
  UNAUTHORIZED: 'common.errors.sessionExpired',
};

/** i18n key for a user-facing message; feature-specific rules (e.g. 3.10.5-unique) are mapped by the feature. */
export function errorMessageKey(error: unknown): ParseKeys {
  if (!isApiError(error)) return 'common.errors.generic';
  // R-53: the named payer / receiver has no cash grant (403, not a missing right of the signed-in user).
  if (error.code === 'FORBIDDEN_SCOPE' && error.rule === 'R-53')
    return 'common.errors.noCashPermission';
  // F09-1: a write on an archived farm, which takes settlement only (owner decision 6a; BE archived-farm.helper.ts).
  if (error.code === 'VALIDATION' && error.rule === 'F09-1') return 'common.errors.archivedFarm';
  return MESSAGE_BY_CODE[error.code] ?? 'common.errors.generic';
}

/**
 * A 423 R-52 (a write on or before the farm's lock date, S16:176): `details{farmId, lockDate}` for the prototype toast
 * «Dövr bağlıdır ({bağ}): {tarix} …» (P:7649); null for any other error.
 */
export function periodLockOf(error: unknown): { farmId: string | null; lockDate: string } | null {
  if (!isApiError(error) || error.code !== 'LOCKED' || error.rule !== 'R-52') return null;
  const { details } = error;
  if (typeof details !== 'object' || details === null) return null;
  const lockDate = 'lockDate' in details ? details.lockDate : null;
  const farmId = 'farmId' in details ? details.farmId : null;
  return typeof lockDate === 'string'
    ? { farmId: typeof farmId === 'string' ? farmId : null, lockDate }
    : null;
}
