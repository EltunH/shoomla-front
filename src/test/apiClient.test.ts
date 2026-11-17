import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { ApiError, apiPage, apiRequest, configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { server } from './server';

const url = (path: string) => `${env.apiBaseUrl}/v1${path}`;
const itemSchema = z.object({ id: z.string() });

afterEach(() => configureApiAuth(null));

test('unwraps the data envelope and validates it', async () => {
  server.use(http.get(url('/things/1'), () => HttpResponse.json({ data: { id: '1' } })));
  await expect(apiRequest('/things/1', itemSchema)).resolves.toEqual({ id: '1' });
});

test('returns items and page meta for list endpoints', async () => {
  server.use(
    http.get(url('/things'), ({ request }) => {
      expect(new URL(request.url).searchParams.get('farmId')).toBe('f1');
      return HttpResponse.json({
        data: [{ id: '1' }],
        meta: { page: 1, limit: 20, total: 1, totalCapped: false },
      });
    }),
  );
  const page = await apiPage('/things', itemSchema, { query: { farmId: 'f1', q: '' } });
  expect(page.items).toEqual([{ id: '1' }]);
  expect(page.meta.total).toBe(1);
});

test('normalizes the error envelope into ApiError with rule and field', async () => {
  server.use(
    http.post(url('/things'), () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'duplicate',
            rule: '3.10.5-unique',
            details: { field: 'name' },
            requestId: 'req-1',
          },
        },
        { status: 422 },
      ),
    ),
  );
  const error: unknown = await apiRequest('/things', itemSchema, {
    method: 'POST',
    body: {},
  }).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 422, code: 'VALIDATION', rule: '3.10.5-unique' });
  expect((error as ApiError).field).toBe('name');
});

test('maps an unknown backend code to UNKNOWN instead of failing the contract', async () => {
  server.use(
    http.get(url('/things/1'), () =>
      HttpResponse.json({ error: { code: 'BRAND_NEW', message: 'x' } }, { status: 409 }),
    ),
  );
  await expect(apiRequest('/things/1', itemSchema)).rejects.toMatchObject({ code: 'UNKNOWN' });
});

test('rejects a response that breaks the contract', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  server.use(http.get(url('/things/1'), () => HttpResponse.json({ data: { id: 1 } })));
  await expect(apiRequest('/things/1', itemSchema)).rejects.toMatchObject({ code: 'CONTRACT' });
});

test('refreshes once on 401 and retries with the new token', async () => {
  let token = 'old';
  const refresh = vi.fn(() => {
    token = 'new';
    return Promise.resolve(true);
  });
  configureApiAuth({
    getAccessToken: () => token,
    getSessionId: () => 1,
    refresh,
    onSessionExpired: vi.fn(),
  });
  server.use(
    http.get(url('/things/1'), ({ request }) =>
      request.headers.get('Authorization') === 'Bearer new'
        ? HttpResponse.json({ data: { id: '1' } })
        : HttpResponse.json(
            { error: { code: 'UNAUTHORIZED', message: 'expired' } },
            { status: 401 },
          ),
    ),
  );
  await expect(apiRequest('/things/1', itemSchema)).resolves.toEqual({ id: '1' });
  expect(refresh).toHaveBeenCalledTimes(1);
});

test('reports an expired session when refresh fails', async () => {
  const onSessionExpired = vi.fn();
  configureApiAuth({
    getAccessToken: () => 'old',
    getSessionId: () => 1,
    refresh: () => Promise.resolve(false),
    onSessionExpired,
  });
  server.use(
    http.get(url('/things/1'), () =>
      HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'expired' } }, { status: 401 }),
    ),
  );
  await expect(apiRequest('/things/1', itemSchema)).rejects.toMatchObject({ status: 401 });
  expect(onSessionExpired).toHaveBeenCalledTimes(1);
});

test('turns a failed fetch into a NETWORK error', async () => {
  server.use(http.get(url('/things/1'), () => HttpResponse.error()));
  await expect(apiRequest('/things/1', itemSchema)).rejects.toMatchObject({ code: 'NETWORK' });
});
