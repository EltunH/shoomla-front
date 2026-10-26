// Error codes from the backend registry (CONVENTIONS K-10) plus two client-side codes:
// NETWORK (no response) and CONTRACT (response did not match the expected schema).
export const API_ERROR_CODES = [
  'VALIDATION',
  'UNAUTHORIZED',
  'FORBIDDEN',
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
  'RATE_LIMITED',
  'UNAVAILABLE',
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
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly rule: string | undefined;
  readonly details: unknown;
  readonly requestId: string | undefined;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.rule = init.rule;
    this.details = init.details;
    this.requestId = init.requestId;
  }

  /** The form field the backend blamed (`details.field`), if any. */
  get field(): string | undefined {
    const { details } = this;
    if (typeof details !== 'object' || details === null || !('field' in details)) return undefined;
    return typeof details.field === 'string' ? details.field : undefined;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
