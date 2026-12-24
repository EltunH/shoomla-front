// Error codes from the backend registry (CONVENTIONS K-10, openapi `ApiErrorCode`) plus two client-side codes:
// NETWORK (no response) and CONTRACT (response did not match the expected schema). The only 403 is FORBIDDEN_SCOPE
// (cmp-core #7; the login form and the mocks moved in group RE5).
export const API_ERROR_CODES = [
  'BAD_REQUEST',
  'VALIDATION',
  'UNAUTHORIZED',
  'FORBIDDEN_SCOPE',
  'NOT_FOUND',
  'STALE_UPDATE',
  'DUPLICATE',
  'OVERDRAFT',
  'STOCK_INSUFFICIENT',
  'OVERLAP_CONFLICT',
  'HARD_CAP_RETRO',
  'LAST_OWNER',
  'LOCKED',
  'REFRESH_RETRY',
  'RATE_LIMITED',
  'UNAVAILABLE',
  'INTERNAL',
  'NETWORK',
  'CONTRACT',
  'UNKNOWN',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

type ApiErrorInit = {
  status: number;
  code: ApiErrorCode;
  message: string;
  rule?: string | undefined;
  details?: unknown;
  requestId?: string | undefined;
  retryAfter?: number | undefined;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly rule: string | undefined;
  readonly details: unknown;
  readonly requestId: string | undefined;
  /** Whole seconds of the `Retry-After` header (a 429, a 401 REFRESH_RETRY); undefined when absent or unreadable. */
  readonly retryAfter: number | undefined;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.rule = init.rule;
    this.details = init.details;
    this.requestId = init.requestId;
    this.retryAfter = init.retryAfter;
  }

  /**
   * The form field the backend blamed, if any: `details.field` of a domain refusal, or the first entry of a DTO
   * validation failure `details: [{field, constraints}]` (BE:src/app.module.ts:51-57).
   */
  get field(): string | undefined {
    const details: unknown = Array.isArray(this.details) ? this.details[0] : this.details;
    if (typeof details !== 'object' || details === null || !('field' in details)) return undefined;
    return typeof details.field === 'string' ? details.field : undefined;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * A refusal that names a form field: a 422 VALIDATION, or the 403 FORBIDDEN_SCOPE rule R-53 of a payer / receiver
 * without the Owner's cash grant (`details.field` = `paidById` / `receivedById`, BE cash-balance.service.ts:103-108).
 */
export function isFieldRefusal(error: unknown): error is ApiError {
  return (
    isApiError(error) &&
    (error.code === 'VALIDATION' || (error.code === 'FORBIDDEN_SCOPE' && error.rule === 'R-53'))
  );
}
