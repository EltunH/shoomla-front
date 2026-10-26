import type { ParseKeys } from 'i18next';
import { isApiError, type ApiErrorCode } from './ApiError';

const MESSAGE_BY_CODE: Partial<Record<ApiErrorCode, ParseKeys>> = {
  NETWORK: 'common.errors.network',
  UNAVAILABLE: 'common.errors.unavailable',
  FORBIDDEN: 'common.errors.forbidden',
  FORBIDDEN_SCOPE: 'common.errors.forbidden',
  NOT_FOUND: 'common.errors.notFound',
  STALE_UPDATE: 'common.errors.stale',
  RATE_LIMITED: 'common.errors.rateLimited',
  LOCKED: 'common.errors.locked',
  UNAUTHORIZED: 'common.errors.sessionExpired',
};

/** i18n key for a user-facing message; feature-specific rules (e.g. 3.10.5-unique) are mapped by the feature. */
export function errorMessageKey(error: unknown): ParseKeys {
  if (!isApiError(error)) return 'common.errors.generic';
  return MESSAGE_BY_CODE[error.code] ?? 'common.errors.generic';
}
