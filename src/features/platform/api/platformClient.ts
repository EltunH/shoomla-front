import type { z } from 'zod';
import { ApiError, pageMetaSchema, type Page, type PageMeta, type QueryParams } from '@/shared/api';
import {
  dataEnvelopeSchema,
  errorEnvelopeSchema,
  pageEnvelopeSchema,
  toKnownCode,
} from '@/shared/api/envelope';
import { env } from '@/shared/config/env';
import { platformLoginResponseSchema } from '../schemas';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

const API_PREFIX = '/v1';

type PlatformRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
  skipAuth?: boolean;
  withCredentials?: boolean;
};

const PLATFORM_SIGNED_OUT_KEY = 'shoomla.platform.signed-out';

export const platformSignedOutMarker = {
  set: () => sessionStorage.setItem(PLATFORM_SIGNED_OUT_KEY, '1'),
  clear: () => sessionStorage.removeItem(PLATFORM_SIGNED_OUT_KEY),
  isSet: () => sessionStorage.getItem(PLATFORM_SIGNED_OUT_KEY) !== null,
};

let refreshInFlight: { sessionId: number; promise: Promise<boolean> } | null = null;
let restoreInFlight: Promise<boolean> | null = null;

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

async function send(path: string, options: PlatformRequestOptions): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const token = options.skipAuth ? null : usePlatformAuthStore.getState().accessToken;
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

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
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
  });
}

async function runRefresh(expectedSessionId: number): Promise<boolean> {
  if (platformSignedOutMarker.isSet()) return false;
  const startEpoch = usePlatformAuthStore.getState().epoch;
  try {
    const response = await send('/platform/auth/refresh', {
      method: 'POST',
      skipAuth: true,
      withCredentials: true,
    });
    if (!response.ok) return false;
    const payload = await readJson(response);
    const parsed = dataEnvelopeSchema(platformLoginResponseSchema).safeParse(payload);
    if (!parsed.success) return false;
    const current = usePlatformAuthStore.getState();
    if (current.epoch !== startEpoch || current.sessionId !== expectedSessionId) return false;
    current.rotateToken(parsed.data.data.accessToken);
    return true;
  } catch {
    return false;
  }
}

function refreshOnce(sessionId: number) {
  if (refreshInFlight?.sessionId !== sessionId) {
    const promise = runRefresh(sessionId).finally(() => {
      if (refreshInFlight?.promise === promise) refreshInFlight = null;
    });
    refreshInFlight = { sessionId, promise };
  }
  return refreshInFlight.promise;
}

/** Restores the platform admin session from the platform refresh cookie on reload (BR-178), deduplicated. */
export async function restorePlatformSession(): Promise<boolean> {
  if (usePlatformAuthStore.getState().accessToken !== null) return true;
  if (platformSignedOutMarker.isSet()) return false;
  if (restoreInFlight) return restoreInFlight;
  const startEpoch = usePlatformAuthStore.getState().epoch;
  restoreInFlight = (async () => {
    try {
      const response = await send('/platform/auth/refresh', {
        method: 'POST',
        skipAuth: true,
        withCredentials: true,
      });
      if (!response.ok) return false;
      const payload = await readJson(response);
      const parsed = dataEnvelopeSchema(platformLoginResponseSchema).safeParse(payload);
      if (!parsed.success) return false;
      if (usePlatformAuthStore.getState().epoch !== startEpoch) return false;
      usePlatformAuthStore.getState().startSession(parsed.data.data.accessToken);
      return true;
    } catch {
      return false;
    } finally {
      restoreInFlight = null;
    }
  })();
  return restoreInFlight;
}

async function respond(path: string, options: PlatformRequestOptions): Promise<Response> {
  const sentUnder = usePlatformAuthStore.getState().sessionId;
  let response = await send(path, options);

  if (response.status === 401 && !options.skipAuth) {
    if (usePlatformAuthStore.getState().sessionId !== sentUnder) throw await toApiError(response);
    const refreshed = await refreshOnce(sentUnder);
    if (!refreshed || usePlatformAuthStore.getState().sessionId !== sentUnder) {
      if (usePlatformAuthStore.getState().sessionId === sentUnder) {
        usePlatformAuthStore.getState().endSession();
      }
      throw await toApiError(response);
    }
    response = await send(path, options);
  }

  if (!response.ok) throw await toApiError(response);
  return response;
}

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, path: string): T {
  const result = schema.safeParse(payload);
  if (result.success) return result.data;
  console.error(
    `[platform-api] Response of ${path} does not match the contract`,
    result.error.issues,
  );
  throw new ApiError({
    status: 200,
    code: 'CONTRACT',
    message: `Unexpected response from ${path}`,
  });
}

export async function platformRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options: PlatformRequestOptions = {},
): Promise<T> {
  const payload = await readJson(await respond(path, options));
  return parseOrThrow(dataEnvelopeSchema(schema), payload, path).data;
}

export async function platformCommand(
  path: string,
  options: PlatformRequestOptions = {},
): Promise<void> {
  await respond(path, options);
}

export async function platformPage<T>(
  path: string,
  itemSchema: z.ZodType<T>,
  options: PlatformRequestOptions = {},
): Promise<Page<T>> {
  const payload = await readJson(await respond(path, options));
  const envelope = parseOrThrow(pageEnvelopeSchema(itemSchema, pageMetaSchema), payload, path);
  return { items: envelope.data, meta: envelope.meta };
}

export async function platformPageWith<T, M extends PageMeta>(
  path: string,
  itemSchema: z.ZodType<T>,
  metaSchema: z.ZodType<M>,
  options: PlatformRequestOptions = {},
): Promise<{ items: T[]; meta: M }> {
  const payload = await readJson(await respond(path, options));
  const envelope = parseOrThrow(pageEnvelopeSchema(itemSchema, metaSchema), payload, path);
  return { items: envelope.data, meta: envelope.meta };
}

const fileNameOf = (disposition: string | null) =>
  /filename="([^"]+)"/.exec(disposition ?? '')?.[1] ?? null;

export async function platformFile(
  path: string,
  options: PlatformRequestOptions = {},
): Promise<{ fileName: string | null; content: ArrayBuffer }> {
  const response = await respond(path, options);
  return {
    fileName: fileNameOf(response.headers.get('Content-Disposition')),
    content: await response.arrayBuffer(),
  };
}
