import type { z } from 'zod';
import { ApiError, pageMetaSchema, type Page, type PageMeta, type QueryParams } from '@/shared/api';
import {
  dataEnvelopeSchema,
  errorEnvelopeSchema,
  pageEnvelopeSchema,
  toKnownCode,
} from '@/shared/api/envelope';
import { env } from '@/shared/config/env';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

const API_PREFIX = '/v1';

type PlatformRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
  skipAuth?: boolean;
};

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

async function respond(path: string, options: PlatformRequestOptions): Promise<Response> {
  const sentUnder = usePlatformAuthStore.getState().sessionId;
  const response = await send(path, options);
  // The platform token lasts an hour and is not renewed (ADR-0016, BR-178): a refused one ends the session, and
  // `RequirePlatformAuth` goes to sign-in. An answer to an earlier session leaves the current one alone.
  if (
    response.status === 401 &&
    !options.skipAuth &&
    usePlatformAuthStore.getState().sessionId === sentUnder
  ) {
    usePlatformAuthStore.getState().endSession();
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
