import type { z } from 'zod';
import { env } from '@/shared/config/env';
import { ApiError } from './ApiError';
import {
  dataEnvelopeSchema,
  errorEnvelopeSchema,
  pageEnvelopeSchema,
  pageMetaSchema,
  toKnownCode,
  type Page,
  type PageMeta,
} from './envelope';

const API_PREFIX = '/v1';

/** A list value repeats its key (`qModule=a&qModule=b`, the backend's `@IsArray` query keys). */
export type QueryParams = Record<
  string,
  string | number | boolean | readonly string[] | null | undefined
>;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
  /** Auth endpoints (login, refresh) must not trigger the refresh-and-retry cycle. */
  skipAuth?: boolean;
  /** Sends and accepts cookies cross-origin: only the auth endpoints that carry the httpOnly refresh cookie. */
  withCredentials?: boolean;
};

// The session lives in the auth feature; shared code must not import it, so the app wires it in here.
type AuthHooks = {
  getAccessToken: () => string | null;
  /** Changes on login and logout only (not on token refresh): a request belongs to the session it was sent in. */
  getSessionId: () => number;
  /** True: a new access token; false: the session is over. Throws when the refresh itself failed (network, 429, 5xx). */
  refresh: () => Promise<boolean>;
  onSessionExpired: () => void;
};

let authHooks: AuthHooks | null = null;
let refreshInFlight: { sessionId: number; promise: Promise<boolean> } | null = null;

export function configureApiAuth(hooks: AuthHooks | null) {
  authHooks = hooks;
}

function buildUrl(path: string, query?: QueryParams) {
  const url = new URL(`${env.apiBaseUrl}${API_PREFIX}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (typeof value === 'object' && value !== null)
      for (const item of value) url.searchParams.append(key, item);
    else if (value !== undefined && value !== null && value !== '')
      url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const token = options.skipAuth ? null : authHooks?.getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? null : JSON.stringify(options.body),
      signal: options.signal ?? null,
      credentials: options.withCredentials ? 'include' : 'same-origin',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError({ status: 0, code: 'NETWORK', message: 'Network request failed' });
  }
}

// Concurrent 401s of one session share one refresh call.
function refreshOnce(hooks: AuthHooks, sessionId: number) {
  if (refreshInFlight?.sessionId !== sessionId) {
    const promise = hooks.refresh().finally(() => {
      if (refreshInFlight?.promise === promise) refreshInFlight = null;
    });
    refreshInFlight = { sessionId, promise };
  }
  return refreshInFlight.promise;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // A non-JSON body (proxy HTML error page) is reported by the caller as an UNKNOWN / CONTRACT error.
    return undefined;
  }
}

/** `Retry-After` in whole seconds (the backend sends no date form). */
function retryAfterOf(response: Response) {
  const header = response.headers.get('Retry-After') ?? '';
  return /^\d+$/.test(header) ? Number(header) : undefined;
}

async function toApiError(response: Response): Promise<ApiError> {
  const parsed = errorEnvelopeSchema.safeParse(await readJson(response));
  if (!parsed.success) {
    return new ApiError({
      status: response.status,
      code: response.status === 401 ? 'UNAUTHORIZED' : 'UNKNOWN',
      message: response.statusText || `HTTP ${response.status}`,
    });
  }
  const { code, message, details, requestId, rule } = parsed.data.error;
  return new ApiError({
    status: response.status,
    code: toKnownCode(code),
    message,
    details,
    requestId,
    rule,
    retryAfter: retryAfterOf(response),
  });
}

/** The answer of a call: the bearer, one refresh-and-retry on 401, a refusal thrown as `ApiError` (error envelope). */
async function respond(path: string, options: RequestOptions): Promise<Response> {
  const sentUnder = authHooks?.getSessionId();
  let response = await send(path, options);

  if (response.status === 401 && !options.skipAuth && authHooks && sentUnder !== undefined) {
    const hooks = authHooks;
    // Another account logged in (or this session ended) while the request was in flight: never resend it under that
    // session, and leave the new session alone (audit run-2).
    if (hooks.getSessionId() !== sentUnder) throw await toApiError(response);
    const refreshed = await refreshOnce(hooks, sentUnder);
    if (!refreshed || hooks.getSessionId() !== sentUnder) {
      if (hooks.getSessionId() === sentUnder) hooks.onSessionExpired();
      throw await toApiError(response);
    }
    response = await send(path, options);
  }

  if (!response.ok) throw await toApiError(response);
  return response;
}

async function request(path: string, options: RequestOptions): Promise<unknown> {
  return readJson(await respond(path, options));
}

/** `attachment; filename="shoomla-kvartallar-2026-12-01.csv"` → the name (the backend's CORS exposes the header). */
const fileNameOf = (disposition: string | null) =>
  /filename="([^"]+)"/.exec(disposition ?? '')?.[1] ?? null;

/**
 * A file endpoint (`text/csv` outside the envelope, cmp-core #28): the bytes as sent (a BOM kept: `text()` would drop
 * it) and the `Content-Disposition` file name, null when the answer names none.
 */
export async function apiFile(
  path: string,
  options: RequestOptions = {},
): Promise<{ fileName: string | null; content: ArrayBuffer }> {
  const response = await respond(path, options);
  return {
    fileName: fileNameOf(response.headers.get('Content-Disposition')),
    content: await response.arrayBuffer(),
  };
}

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, path: string): T {
  const result = schema.safeParse(payload);
  if (result.success) return result.data;
  // Contract drift between frontend and backend: surface it loudly, never render half-parsed data.
  console.error(`[api] Response of ${path} does not match the contract`, result.error.issues);
  throw new ApiError({
    status: 200,
    code: 'CONTRACT',
    message: `Unexpected response from ${path}`,
  });
}

/** Single-object endpoint: returns the validated `data` of the envelope. */
export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const payload = await request(path, options);
  return parseOrThrow(dataEnvelopeSchema(schema), payload, path).data;
}

/** Endpoint without a response body (204, or a body the caller ignores). */
export async function apiCommand(path: string, options: RequestOptions = {}): Promise<void> {
  await request(path, options);
}

/** Paginated list endpoint (`Page<T>`): validated items plus `{page, limit, total, totalCapped}`. */
export async function apiPage<T>(
  path: string,
  itemSchema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<Page<T>> {
  return apiPageWith(path, itemSchema, pageMetaSchema, options);
}

/** A page whose `meta` carries more than the window (pending list figures, owner Q494 a). */
export async function apiPageWith<T, M extends PageMeta>(
  path: string,
  itemSchema: z.ZodType<T>,
  metaSchema: z.ZodType<M>,
  options: RequestOptions = {},
): Promise<{ items: T[]; meta: M }> {
  const payload = await request(path, options);
  const parsed = parseOrThrow(pageEnvelopeSchema(itemSchema, metaSchema), payload, path);
  return { items: parsed.data, meta: parsed.meta };
}
