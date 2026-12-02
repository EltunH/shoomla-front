import { z } from 'zod';
import { API_ERROR_CODES, type ApiErrorCode } from './ApiError';

// Backend response envelope (CONVENTIONS K-10): success `{data, meta}`, failure `{error: {...}}`.

export const pageMetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  // true = `total` is a lower bound ("N or more"), not an exact count.
  totalCapped: z.boolean(),
});

export type PageMeta = z.infer<typeof pageMetaSchema>;

/**
 * Qepik the caller may not read: the backend leaves the key out (FINAL-2026-12 «Money read», item 1), the mock sends
 * null; both reach the screen as null («—»).
 */
export const hiddenMoneySchema = z.number().int().nullable().default(null);

export type Page<T> = {
  items: T[];
  meta: PageMeta;
};

export function dataEnvelopeSchema<T extends z.ZodType>(data: T) {
  return z.object({ data, meta: z.unknown().optional() });
}

/** `meta`: a list may read the mock's pending extras beside the page window (owner Q494 a). */
export function pageEnvelopeSchema<T extends z.ZodType, M extends z.ZodType<PageMeta>>(
  item: T,
  meta: M,
) {
  return z.object({ data: z.array(item), meta });
}

export const errorEnvelopeSchema = z.object({
  error: z.object({
    // Unknown codes still parse so that a new backend code degrades to UNKNOWN instead of CONTRACT.
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
    rule: z.string().optional(),
  }),
});

const knownCodes = new Set<string>(API_ERROR_CODES);

function isKnownCode(code: string): code is ApiErrorCode {
  return knownCodes.has(code);
}

export function toKnownCode(code: string): ApiErrorCode {
  return isKnownCode(code) ? code : 'UNKNOWN';
}
