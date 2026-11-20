import { HttpResponse } from 'msw';
import type { ApiErrorCode } from '@/shared/api';

// Envelope builders matching the backend (CONVENTIONS K-10), so mocked responses go through the same parsing.

export function ok(data: unknown, status = 200) {
  return HttpResponse.json({ data }, { status });
}

export function page(items: unknown[], meta: { page: number; limit: number; total: number }) {
  return HttpResponse.json({ data: items, meta: { ...meta, totalCapped: false } });
}

/** One page of a list as the request asks it (`page`, `limit` 1..100, default 20; the guard refuses `limit` > 100). */
export function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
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
