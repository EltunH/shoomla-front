import { HttpResponse } from 'msw';
import type { ApiErrorCode } from '@/shared/api';

// Envelope builders matching the backend (CONVENTIONS K-10), so mocked responses go through the same parsing.

export function ok(data: unknown, status = 200) {
  return HttpResponse.json({ data }, { status });
}

export function page(items: unknown[], meta: { page: number; limit: number; total: number }) {
  return HttpResponse.json({ data: items, meta: { ...meta, totalCapped: false } });
}

export function noContent() {
  return new HttpResponse(null, { status: 204 });
}

type ErrorExtra = { rule?: string; details?: unknown };

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  extra: ErrorExtra = {},
) {
  return HttpResponse.json(
    { error: { code, message, requestId: `mock-${crypto.randomUUID()}`, ...extra } },
    { status },
  );
}
