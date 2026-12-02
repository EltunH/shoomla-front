// Group BW8f, sub-slice BW8f4 (docs/inventory/drafts/bw8f-plantings.md «BW8f4», rows F4-1 .. F4-19): seasons, the
// «yığım bitdi» marks, the harvest windows, the bearing year and close / reopen move to the backend contract
// (api/openapi.json at 82533ed: `SeasonResponseDTO` with `harvestDone[]`, `SeasonParcelResponseDTO`,
// `UpdateSeasonParcelRequestDTO`, `POST /v1/seasons/{id}/varieties/{varietyId}/harvest-done` / `harvest-reopen`,
// `CloseSeasonRequestDTO`, `ReopenSeasonRequestDTO`). The marks come from the season row and the bearing years from
// `GET /v1/seasons/{id}/parcels` (owner Q534 a); the windows, «hazır N / M» and the young cost stay on the pending
// status read; `PUT /parcels/{id}/maturity` is replaced by `PATCH /v1/seasons/{id}/parcels/{parcelId}` (owner Q535 a);
// the close checks read stays (`pending`, BR-08, owner Q533 a) and a 422 R-07a-checks names the backend's checks.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { contractDrift } from '@/mocks/contractDrift';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const s = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.sortDialog.${key}` as never, options as never) as unknown as string;
const c = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.closeDialog.${key}` as never, options as never) as unknown as string;
const p = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.season.parcels.${key}` as never, options as never) as unknown as string;

const SEASON_KEYS = [
  'createdAt',
  'endOn',
  'farmId',
  'harvestDone',
  'id',
  'productId',
  'startOn',
  'status',
  'updatedAt',
] satisfies (keyof ApiSchemas['SeasonResponseDTO'])[];

type Sent = { url: URL; body: Record<string, unknown> | null };
/** Every request of this method whose path matches, with its JSON body, from now to the end of the test. */
function sent(method: string, path: RegExp) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    const entry: Sent = { url, body: null };
    seen.push(entry);
    void request
      .clone()
      .text()
      .then((text) => {
        entry.body = text ? (JSON.parse(text) as Record<string, unknown>) : null;
      });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const keysOf = (body: object | null | undefined) => Object.keys(body ?? {}).toSorted();
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);

/** The mock backend called straight, as the given user (the Sahib by default). */
async function send(path: string, init: RequestInit = {}, userId = 'u-owner') {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${issueSession(userId).accessToken}`);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${v1}${path}`, { ...init, headers });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: Record<string, unknown>;
  };
  return { status: response.status, data: json.data, error: json.error ?? {} };
}
const post = (path: string, body: object, userId?: string) =>
  send(path, { method: 'POST', body: JSON.stringify(body) }, userId);
const refusal = (status: number, code: string, rule?: string, details?: object) =>
  HttpResponse.json(
    {
      error: {
        code,
        message: rule ?? code,
        ...(rule ? { rule } : {}),
        ...(details ? { details } : {}),
      },
    },
    { status },
  );
const notFound = () => refusal(404, 'NOT_FOUND');
const pageOf = (rows: unknown[]) =>
  HttpResponse.json({
    data: rows,
    meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
  });

/** Seasons exactly as the backend sends them: no product name, no closed-by / at / reason, no suspect flag. */
const dto = (patch: Partial<ApiSchemas['SeasonResponseDTO']>): ApiSchemas['SeasonResponseDTO'] => ({
  id: 'sz-f1-alma',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  farmId: 'f1',
  productId: 'prd-f1-alma',
  startOn: '2026-01-01',
  endOn: null,
  status: 'OPEN',
  harvestDone: [],
  ...patch,
});
const answerSeasons = (rows: ApiSchemas['SeasonResponseDTO'][]) =>
  server.use(http.get(`${v1}/seasons`, () => pageOf(rows)));

async function openPanel(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.plantings);
  await rendered.user.click(
    await screen.findByRole('button', { name: t('plantings.season.manage') }),
  );
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  return { ...rendered, panel };
}
type Opened = Awaited<ReturnType<typeof openPanel>>;

/** The sort row of the first block whose text starts with the variety. */
const sortRow = async (panel: HTMLElement, variety: string) => {
  const rows = await within(panel).findAllByRole('button', {
    hidden: true,
    name: new RegExp(`^${variety}(?![A-Za-zəƏ])`),
  });
  return rows[0]!;
};
async function openSort({ user, panel }: Opened, variety: string) {
  await user.click(await sortRow(panel, variety));
  return screen.findByRole('dialog', { name: `Alma · ${variety}` });
}

/** Opens «▸ Kvartallar» of the Quba apple block and returns the row of the parcel label. */
async function parcelRows({ user, panel }: Opened) {
  const [toggle] = await within(panel).findAllByRole('button', { name: /Kvartal: 3/ });
  await user.click(toggle!);
  return (label: string) => within(panel).getByText(`Alma · ${label}`).parentElement!;
}

const drift = (op: string) => contractDrift.find((entry) => entry.op === op);

describe('F4-1 .. F4-4 the season rows', () => {
  test('F4-1 `GET /v1/seasons?farmId=f1&page=1&limit=100`; the mock answers every `SeasonResponseDTO` key', async () => {
    const reads = sent('GET', /\/v1\/seasons$/);
    await openPanel();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(queryOf(reads[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const answer = await send('/seasons?farmId=f1&page=1&limit=100');
    const rows = answer.data as Record<string, unknown>[];
    for (const row of rows) expect(keysOf(row)).toEqual(expect.arrayContaining(SEASON_KEYS));
    // The marks of the season come from the store the finance Maya reads (sz-f1-alma: Golden done 25.09.2026).
    expect(rows.find((row) => row.id === 'sz-f1-alma')?.harvestDone).toEqual([
      { varietyId: 'var-f1-golden', doneOn: '2026-09-25' },
    ]);
  });

  test('F4-1, F4-2 rows exactly the DTO parse; the product label comes from the products list', async () => {
    answerSeasons([dto({})]);
    const { panel } = await openPanel();
    expect(await within(panel).findByRole('button', { name: /Quba Bağı · Alma/ })).toBeVisible();
    expect(await sortRow(panel, 'Fuji')).toBeInTheDocument();
  });

  test('F4-2 a season of a product the list no longer has shows «—»', async () => {
    answerSeasons([dto({ id: 'sz-f1-gone', productId: 'prd-gone' })]);
    const { panel } = await openPanel();
    expect(await within(panel).findByRole('button', { name: /Quba Bağı · —/ })).toBeVisible();
  });

  test('F4-3 a closed season without who / when / why: dates, «—» for the missing parts, no reason line', async () => {
    answerSeasons([
      dto({}),
      dto({
        id: 'sz-f1-alma-2025',
        startOn: '2025-01-01',
        endOn: '2025-12-31',
        status: 'CLOSED',
      }),
    ]);
    const { user, panel } = await openPanel();
    await user.click(
      await within(panel).findByRole('button', {
        name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
      }),
    );
    expect(
      within(panel).getByText(
        t('plantings.season.rangeClosed', { start: '01.01.2025', end: '31.12.2025' }),
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(t('plantings.season.closedBy', { who: '—', when: '—' })),
    ).toBeInTheDocument();
    expect(within(panel).queryByText(/^səbəb:/)).toBeNull();
    expect(within(panel).queryByText(t('plantings.season.suspect'))).toBeNull();
  });

  test('F4-4 a mark of the season row shows, also when the status read fails', async () => {
    answerSeasons([dto({ harvestDone: [{ varietyId: 'var-f1-fuji', doneOn: '2026-10-05' }] })]);
    server.use(http.get(`${v1}/seasons/:id/status`, notFound));
    const { panel } = await openPanel();
    await waitFor(async () =>
      expect((await sortRow(panel, 'Fuji')).textContent).toContain(
        t('plantings.season.state.done', { date: '05.10.2026' }),
      ),
    );
  });
});

describe('F4-5 .. F4-9 marks, windows, the status read', () => {
  test('F4-5, F4-6 «Yığım bitdi» posts `harvest-done {farmId}`, «Geri al» posts `harvest-reopen {farmId}`; no PUT …/done', async () => {
    const marks = sent('POST', /\/v1\/seasons\/[^/]+\/varieties\/[^/]+\/harvest-(done|reopen)$/);
    const puts = sent('PUT', /\/done$/);
    const opened = await openPanel();
    const dialog = await openSort(opened, 'Fuji');
    await opened.user.click(within(dialog).getByRole('button', { name: s('done') }));
    expect(await screen.findByText(s('saved'))).toBeInTheDocument();
    await waitFor(async () =>
      expect((await sortRow(opened.panel, 'Fuji')).textContent).toContain(
        t('plantings.season.state.done', { date: formatDate(todayIso()) }),
      ),
    );
    await opened.user.click(await within(dialog).findByRole('button', { name: s('undo') }));
    expect(await within(dialog).findByRole('button', { name: s('done') })).toBeInTheDocument();
    expect(marks.map((call) => call.url.pathname)).toEqual([
      '/v1/seasons/sz-f1-alma/varieties/var-f1-fuji/harvest-done',
      '/v1/seasons/sz-f1-alma/varieties/var-f1-fuji/harvest-reopen',
    ]);
    await waitFor(() =>
      expect(marks.map((call) => call.body)).toEqual([{ farmId: 'f1' }, { farmId: 'f1' }]),
    );
    expect(puts).toHaveLength(0);
  });

  test('F4-6 «Geri al» after another tab took the mark back: 409 → toast, the season is read again', async () => {
    const opened = await openPanel();
    const dialog = await openSort(opened, 'Fuji');
    await opened.user.click(within(dialog).getByRole('button', { name: s('done') }));
    await within(dialog).findByRole('button', { name: s('undo') });
    // The other tab.
    expect(
      (await post('/seasons/sz-f1-alma/varieties/var-f1-fuji/harvest-reopen', { farmId: 'f1' }))
        .status,
    ).toBe(200);
    const reads = sent('GET', /\/v1\/seasons$/);
    await opened.user.click(within(dialog).getByRole('button', { name: s('undo') }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(await within(dialog).findByRole('button', { name: s('done') })).toBeInTheDocument();
    // The second take-back of the same mark is refused too.
    const again = await post('/seasons/sz-f1-alma/varieties/var-f1-fuji/harvest-reopen', {
      farmId: 'f1',
    });
    expect(again.status).toBe(409);
  });

  test('F4-7 a mark on a closed season is 409; a variety of another product is 422 R-07g', async () => {
    const closed = await post('/seasons/sz-f1-alma-2025/varieties/var-f1-fuji/harvest-done', {
      farmId: 'f1',
    });
    expect(closed.status).toBe(409);
    const other = await post('/seasons/sz-f1-alma/varieties/var-f1-redhaven/harvest-done', {
      farmId: 'f1',
    });
    expect(other.status).toBe(422);
    expect(other.error.rule).toBe('R-07g');
    const done = await post('/seasons/sz-f1-alma/varieties/var-f1-golden/harvest-done', {
      farmId: 'f1',
    });
    expect(done.status).toBe(409);
  });

  test('F4-8 the window still writes `PUT /farms/{farmId}/varieties/{id}/harvest-window` (pending, BR-39)', async () => {
    expect(drift('PUT /v1/farms/{id}/varieties/{id}/harvest-window')?.slice).toBe('pending');
    expect(drift('PUT /v1/farms/{id}/varieties/{id}/harvest-window')?.note).toMatch(/BR-39/);
    const puts = sent('PUT', /\/v1\/farms\/f1\/varieties\/var-f1-fuji\/harvest-window$/);
    const opened = await openPanel();
    const dialog = await openSort(opened, 'Fuji');
    fireEvent.change(within(dialog).getByLabelText(s('windowFrom')), {
      target: { value: '2026-09-01' },
    });
    expect(await screen.findByText(s('windowSaved'))).toBeInTheDocument();
    expect(puts).toHaveLength(1);
  });

  test('F4-9 the status read answers 404: no window, no warning, no «N/M bitdi», the strip says «açıq»', async () => {
    server.use(http.get(`${v1}/seasons/:id/status`, notFound));
    const opened = await openPanel();
    const fuji = await sortRow(opened.panel, 'Fuji');
    expect(fuji.textContent).toContain(t('plantings.season.windowUnset'));
    expect(fuji.textContent).toContain(t('plantings.season.state.ongoing'));
    expect((await sortRow(opened.panel, 'Golden')).textContent).toContain(
      t('plantings.season.state.done', { date: '25.09.2026' }),
    );
    expect(within(opened.panel).queryByText(/sort bitdi|bağlamağa hazır/)).toBeNull();
    expect(
      within(opened.panel).queryByRole('button', { name: t('common.actions.retry') }),
    ).toBeNull();
    expect(screen.getAllByText(t('plantings.season.statusOpen')).length).toBeGreaterThan(0);
    const dialog = await openSort(opened, 'Fuji');
    expect(within(dialog).queryByText(/pəncərə bitib|pəncərədən kənar/)).toBeNull();
    expect(drift('GET /v1/seasons/{id}/status')?.slice).toBe('pending');
    expect(drift('GET /v1/seasons/{id}/status')?.note).toMatch(/BR-39/);
  });
});

describe('F4-10 .. F4-12 the bearing year', () => {
  test('F4-10 the rows come from `GET /v1/seasons/{id}/parcels?farmId&page&limit`', async () => {
    const reads = sent('GET', /\/v1\/seasons\/sz-f1-alma\/parcels$/);
    server.use(
      http.get(`${v1}/seasons/:id/parcels`, () =>
        pageOf([
          {
            parcelId: 'f1k1',
            position: 1,
            plantYear: 2020,
            bearingYear: 2022,
            ownerSet: false,
            young: false,
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            parcelId: 'f1k2',
            position: 2,
            plantYear: 2024,
            bearingYear: 2027,
            ownerSet: true,
            young: true,
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            parcelId: 'f1k3',
            position: 3,
            plantYear: null,
            bearingYear: null,
            ownerSet: false,
            young: false,
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ]),
      ),
    );
    const opened = await openPanel();
    const row = await parcelRows(opened);
    expect(queryOf(reads[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const young = row('2-ci kvartal');
    expect(within(young).getByText(p('YOUNG'))).toBeInTheDocument();
    expect(within(young).getByRole('spinbutton')).toHaveValue(2027);
    expect(within(young).getByText(p('MANUAL'))).toBeInTheDocument();
    const auto = row('1-ci kvartal');
    expect(within(auto).getByText(p('MATURE'))).toBeInTheDocument();
    expect(within(auto).getByText(p('AUTO'))).toBeInTheDocument();
    expect(within(auto).getByText(p('plantYear', { year: 2020 }))).toBeInTheDocument();
    expect(within(row('3-cü kvartal')).getByText(p('noPlantYear'))).toBeInTheDocument();
  });

  test('F4-11 2028 then «Avtomatik» send `PATCH /v1/seasons/{id}/parcels/{parcelId}` with the row token; no PUT maturity', async () => {
    const token = (
      (await send('/seasons/sz-f1-alma/parcels?farmId=f1&page=1&limit=100')).data as {
        parcelId: string;
        updatedAt: string;
      }[]
    ).find((item) => item.parcelId === 'f1k1')!.updatedAt;
    const patches = sent('PATCH', /\/v1\/seasons\/sz-f1-alma\/parcels\/f1k1$/);
    const puts = sent('PUT', /\/maturity$/);
    const opened = await openPanel();
    const row = await parcelRows(opened);
    const input = within(row('1-ci kvartal')).getByRole('spinbutton');
    await opened.user.clear(input);
    await opened.user.type(input, '2028');
    await opened.user.tab();
    expect(await screen.findByText(p('saved'))).toBeInTheDocument();
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(patches[0]!.body).toEqual({ farmId: 'f1', updatedAt: token, bearingYear: 2028 });
    const reset = await within(row('1-ci kvartal')).findByRole('button', { name: p('reset') });
    await opened.user.click(reset);
    await waitFor(() =>
      expect(patches[1]?.body).toEqual(expect.objectContaining({ bearingYear: null })),
    );
    expect(keysOf(patches[1]!.body)).toEqual(['bearingYear', 'farmId', 'updatedAt']);
    // The second write carries the token the first one gave back.
    expect(patches[1]!.body!.updatedAt).not.toBe(token);
    await waitFor(() =>
      expect(within(row('1-ci kvartal')).getByText(p('AUTO'))).toBeInTheDocument(),
    );
    expect(puts).toHaveLength(0);
  });

  test('F4-12 another tab changed the year: 409 → toast, the rows are read again; 1900 on an automatic row reverts', async () => {
    server.use(
      http.patch(`${v1}/seasons/:id/parcels/:parcelId`, () => refusal(409, 'STALE_UPDATE'), {
        once: true,
      }),
    );
    const opened = await openPanel();
    const row = await parcelRows(opened);
    const reads = sent('GET', /\/v1\/seasons\/sz-f1-alma\/parcels$/);
    const input = within(row('1-ci kvartal')).getByRole('spinbutton');
    const before = (input as HTMLInputElement).value;
    await opened.user.clear(input);
    await opened.user.type(input, '2028');
    await opened.user.tab();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    // The refused year goes back to the saved one.
    await waitFor(() =>
      expect(within(row('1-ci kvartal')).getByRole('spinbutton')).toHaveValue(Number(before)),
    );
    const patches = sent('PATCH', /\/parcels\//);
    const field = within(row('1-ci kvartal')).getByRole('spinbutton');
    await opened.user.clear(field);
    await opened.user.type(field, '1900');
    await opened.user.tab();
    await waitFor(() =>
      expect(within(row('1-ci kvartal')).getByRole('spinbutton')).toHaveValue(Number(before)),
    );
    expect(patches).toHaveLength(0);
    // The backend refuses a year out of 1901..2199 (plantings.constant.ts:46).
    const out = await send('/seasons/sz-f1-alma/parcels/f1k1', {
      method: 'PATCH',
      body: JSON.stringify({
        farmId: 'f1',
        updatedAt: '2026-01-01T00:00:00.000Z',
        bearingYear: 1900,
      }),
    });
    expect(out.status).toBe(422);
  });
});

describe('F4-13 .. F4-17 close and reopen', () => {
  const allOk = () =>
    server.use(
      http.get(`${v1}/seasons/:id/close-checks`, () =>
        HttpResponse.json({
          data: {
            harvest: { ok: true, harvestGram: 15_000, noHarvestCostQepik: 0, seasonCostQepik: 0 },
            varieties: { ok: true, unfinished: [] },
            openWork: { ok: true, count: 0, entries: [] },
            lateSales: { ok: true, count: 0, sales: [] },
            carry: null,
            denominator: { ok: true, harvestGram: 15_000, saleGram: 0 },
          },
        }),
      ),
    );
  async function openClose() {
    const opened = await openPanel();
    const [button] = await within(opened.panel).findAllByRole('button', {
      name: t('plantings.season.close'),
    });
    await opened.user.click(button!);
    const dialog = await screen.findByRole('dialog', {
      name: c('title', { name: 'Quba Bağı · Alma' }),
    });
    return { ...opened, dialog };
  }
  const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: c('submit') });

  test('F4-13 «Sezonu bağla» still reads `GET /seasons/{id}/close-checks` (pending, BR-08); the six rows show', async () => {
    expect(drift('GET /v1/seasons/{id}/close-checks')?.slice).toBe('pending');
    expect(drift('GET /v1/seasons/{id}/close-checks')?.note).toMatch(/BR-08/);
    const reads = sent('GET', /\/v1\/seasons\/sz-f1-alma\/close-checks$/);
    const { dialog } = await openClose();
    await waitFor(() => expect(within(dialog).getAllByRole('listitem')).toHaveLength(6));
    expect(queryOf(reads[0]!.url)).toEqual(expect.objectContaining({ farmId: 'f1' }));
  });

  // FINAL-2026-12 FF-c-2 (docs/inventory/drafts/ff-frontend-fixes.md FF-c2): a hidden amount is left out («Money
  // read»); the checks still read and show, the amounts as «—» or not named.
  test('FF-c-2: close checks without the money keys still show the six rows; the carry cost «—»', async () => {
    server.use(
      http.get(`${v1}/seasons/:id/close-checks`, () =>
        HttpResponse.json({
          data: {
            harvest: { ok: false, harvestGram: 0 },
            varieties: { ok: true, unfinished: [] },
            openWork: { ok: true, count: 0, entries: [] },
            lateSales: { ok: true, count: 0, sales: [] },
            carry: {},
            denominator: { ok: true, harvestGram: 15_000, saleGram: 0 },
          },
        }),
      ),
    );
    const { dialog } = await openClose();
    await waitFor(() => expect(within(dialog).getAllByRole('listitem')).toHaveLength(6));
    expect(within(dialog).getByText(c('checks.harvestNone'))).toBeInTheDocument();
    expect(within(dialog).getByText(c('checks.carry', { cost: '—' }))).toBeInTheDocument();
  });

  test('F4-14 the checks read answers 404: the reason box shows, the save after 3 letters posts `{endOn, farmId, reason}`', async () => {
    server.use(http.get(`${v1}/seasons/:id/close-checks`, notFound));
    const closes = sent('POST', /\/v1\/seasons\/sz-f1-alma\/close$/);
    const { user, dialog } = await openClose();
    const reason = await within(dialog).findByLabelText(c('reason'));
    // No route is «—», not the «Qeyd tapılmadı.» alert (Q494 a, BW8f1; gate BG3 G-25).
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    expect(within(dialog).getByText('—')).toBeInTheDocument();
    await user.type(reason, 'ab');
    expect(save(dialog)).toBeDisabled();
    await user.type(reason, 'c');
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    await user.click(save(dialog));
    expect(await screen.findByText(c('done'))).toBeInTheDocument();
    await waitFor(() => expect(closes[0]?.body).not.toBeNull());
    expect(closes[0]!.body).toEqual({ endOn: todayIso(), farmId: 'f1', reason: 'abc' });
  });

  test('F4-14b a failed checks read (500) keeps the error alert and the reason box (BW8f1)', async () => {
    server.use(http.get(`${v1}/seasons/:id/close-checks`, () => refusal(500, 'INTERNAL')));
    const { dialog } = await openClose();
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(t('common.errors.generic'));
    expect(within(dialog).getByLabelText(c('reason'))).toBeInTheDocument();
  });

  test('F4-15 a 422 R-07a-checks opens the reason box and names the backend checks', async () => {
    allOk();
    server.use(
      http.post(
        `${v1}/seasons/:id/close`,
        () =>
          refusal(422, 'VALIDATION', 'R-07a-checks', {
            field: 'reason',
            warnings: [
              { check: 'NO_HARVEST' },
              { check: 'UNFINISHED_VARIETIES', varietyIds: ['var-f1-fuji', 'var-f1-gala'] },
              { check: 'OPEN_WORK', count: 2 },
              { check: 'OVERSOLD' },
            ],
          }),
        { once: true },
      ),
    );
    const { user, dialog } = await openClose();
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    expect(within(dialog).queryByLabelText(c('reason'))).toBeNull();
    await user.click(save(dialog));
    expect(await within(dialog).findByLabelText(c('reason'))).toBeInTheDocument();
    for (const text of [
      c('warnings.NO_HARVEST'),
      c('warnings.UNFINISHED_VARIETIES', { names: 'Fuji, Gala' }),
      c('warnings.OPEN_WORK', { count: 2 }),
      c('warnings.OVERSOLD'),
    ]) {
      expect(within(dialog).getByText(text)).toBeInTheDocument();
    }
    expect(save(dialog)).toBeDisabled();
    await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    await user.click(save(dialog));
    expect(await screen.findByText(c('done'))).toBeInTheDocument();
  });

  test('F4-15 the mock answers R-07a-checks with `warnings[{check, varietyIds?, count?}]`', async () => {
    const answer = await post('/seasons/sz-f1-alma/close', { farmId: 'f1', endOn: todayIso() });
    expect(answer.status).toBe(422);
    expect(answer.error.rule).toBe('R-07a-checks');
    const details = answer.error.details as {
      field: string;
      warnings: { check: string; varietyIds?: string[] }[];
    };
    expect(details.field).toBe('reason');
    expect(details.warnings.map((item) => item.check)).toEqual([
      'UNFINISHED_VARIETIES',
      'OPEN_WORK',
    ]);
    expect(details.warnings[0]!.varietyIds).toEqual(
      expect.arrayContaining(['var-f1-fuji', 'var-f1-gala', 'var-f1-rozblov']),
    );
  });

  test('F4-16 a 422 R-07a shows the date error and keeps the dialog; a 409 says so and closes', async () => {
    allOk();
    const yesterday = addDaysIso(todayIso(), -1);
    server.use(
      http.post(
        `${v1}/seasons/:id/close`,
        () =>
          refusal(422, 'VALIDATION', 'R-07a', {
            field: 'endOn',
            startOn: '2026-01-01',
            today: yesterday,
          }),
        { once: true },
      ),
    );
    const { user, dialog } = await openClose();
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    await user.click(save(dialog));
    expect(await within(dialog).findByText(c('endInFuture'))).toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: c('title', { name: 'Quba Bağı · Alma' }) }),
    ).toBeVisible();
    server.use(
      http.post(`${v1}/seasons/:id/close`, () => refusal(409, 'STALE_UPDATE'), { once: true }),
    );
    fireEvent.change(within(dialog).getByLabelText(c('endOn')), { target: { value: yesterday } });
    await waitFor(() => expect(within(dialog).queryByText(c('endInFuture'))).toBeNull());
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    await user.click(save(dialog));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // The mock names the range like the backend.
    const early = await post('/seasons/sz-f1-alma/close', {
      farmId: 'f1',
      endOn: '2025-06-01',
      reason: 'abc',
    });
    expect(early.error.rule).toBe('R-07a');
    expect(early.error.details).toEqual({
      field: 'endOn',
      startOn: '2026-01-01',
      today: todayIso(),
    });
  });

  test('F4-17 «Yenidən aç» posts `{farmId, reason}`; 409 R-07a-reopen → toast + refetch; 423 → toast, no refetch', async () => {
    const reopens = sent('POST', /\/v1\/seasons\/[^/]+\/reopen$/);
    const opened = await openPanel();
    const archive = await within(opened.panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
    });
    await opened.user.click(archive);
    const openReopen = async () => {
      await opened.user.click(
        within(opened.panel).getByRole('button', { name: t('plantings.season.reopen') }),
      );
      return screen.findByRole('dialog', {
        name: t('plantings.reopenDialog.title', { name: 'Quba Bağı · Alma' }),
      });
    };
    const submit = async (dialog: HTMLElement) => {
      await opened.user.type(within(dialog).getByRole('textbox'), 'səhv bağlanıb');
      await opened.user.click(
        within(dialog).getByRole('button', { name: t('plantings.reopenDialog.submit') }),
      );
    };
    server.use(
      http.post(
        `${v1}/seasons/:id/reopen`,
        () => refusal(423, 'LOCKED', 'R-07a-reopen', { seasonId: 'sz-f1-alma' }),
        {
          once: true,
        },
      ),
    );
    let reads = sent('GET', /\/v1\/seasons$/);
    await submit(await openReopen());
    expect(await screen.findByText(t('plantings.reopenDialog.blocked'))).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(reads).toHaveLength(0);
    server.use(
      http.post(`${v1}/seasons/:id/reopen`, () => refusal(409, 'STALE_UPDATE', 'R-07a-reopen'), {
        once: true,
      }),
    );
    reads = sent('GET', /\/v1\/seasons$/);
    await submit(await openReopen());
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(keysOf(reopens[0]!.body)).toEqual(['farmId', 'reason']);
    expect(reopens[0]!.body).toEqual({ farmId: 'f1', reason: 'səhv bağlanıb' });
  });

  test('F4-17b a reopen that removes the open season reads the season list first: no read of the removed season', async () => {
    const opened = await openPanel();
    await opened.user.click(
      await within(opened.panel).findByRole('button', {
        name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
      }),
    );
    await opened.user.click(
      within(opened.panel).getByRole('button', { name: t('plantings.season.reopen') }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: t('plantings.reopenDialog.title', { name: 'Quba Bağı · Alma' }),
    });
    const removedReads = sent('GET', /\/v1\/seasons\/sz-f1-alma\/(status|parcels)$/);
    const lists = sent('GET', /\/v1\/seasons$/);
    await opened.user.type(within(dialog).getByRole('textbox'), 'səhv bağlanıb');
    await opened.user.click(
      within(dialog).getByRole('button', { name: t('plantings.reopenDialog.submit') }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(lists.length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(removedReads).toHaveLength(0);
  });
});

describe('F4-18, F4-19 rights and the maya read', () => {
  test('F4-18 Manager and Viewer: no close / reopen / mark / window / year control', async () => {
    for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
      const opened = await openPanel(email);
      expect(await sortRow(opened.panel, 'Fuji')).toBeInTheDocument();
      expect(
        within(opened.panel).queryByRole('button', { name: t('plantings.season.close') }),
      ).toBeNull();
      const row = await parcelRows(opened);
      expect(within(row('1-ci kvartal')).getByRole('spinbutton')).toBeDisabled();
      expect(within(opened.panel).queryByRole('button', { name: p('reset') })).toBeNull();
      await opened.user.click(
        within(opened.panel).getByRole('button', {
          name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
        }),
      );
      expect(
        within(opened.panel).queryByRole('button', { name: t('plantings.season.reopen') }),
      ).toBeNull();
      const dialog = await openSort(opened, 'Fuji');
      expect(within(dialog).queryByRole('button', { name: s('done') })).toBeNull();
      expect(within(dialog).getByLabelText(s('windowFrom'))).toBeDisabled();
      cleanup();
    }
  });

  test('F4-18 the mock refuses every season write of the Manager with 403 FORBIDDEN_SCOPE', async () => {
    const writes = [
      () =>
        post('/seasons/sz-f1-alma/varieties/var-f1-fuji/harvest-done', { farmId: 'f1' }, 'u-man'),
      () =>
        post(
          '/seasons/sz-f1-alma/varieties/var-f1-golden/harvest-reopen',
          { farmId: 'f1' },
          'u-man',
        ),
      () =>
        send(
          '/seasons/sz-f1-alma/parcels/f1k1',
          {
            method: 'PATCH',
            body: JSON.stringify({
              farmId: 'f1',
              updatedAt: '2026-01-01T00:00:00.000Z',
              bearingYear: 2028,
            }),
          },
          'u-man',
        ),
      () =>
        send(
          '/farms/f1/varieties/var-f1-fuji/harvest-window',
          { method: 'PUT', body: JSON.stringify({ from: '09-01', to: '09-30' }) },
          'u-man',
        ),
      () =>
        post(
          '/seasons/sz-f1-alma/close',
          { farmId: 'f1', endOn: todayIso(), reason: 'abc' },
          'u-man',
        ),
      () => post('/seasons/sz-f1-alma-2025/reopen', { farmId: 'f1', reason: 'abc' }, 'u-man'),
    ];
    for (const write of writes) {
      const answer = await write();
      expect(answer.status).toBe(403);
      expect(answer.error.code).toBe('FORBIDDEN_SCOPE');
    }
  });

  test('F4-19 the sort table figures still read `GET /v1/finance/maya?farmId&seasonId`', async () => {
    const reads = sent('GET', /\/v1\/finance\/maya$/);
    await openPanel();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(reads.map((call) => queryOf(call.url))).toContainEqual({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
    });
  });
});

test('drift: no BW8f entry left; the done and maturity routes are gone, the pending reads named', () => {
  expect(contractDrift.filter((entry) => entry.slice === 'BW8f')).toEqual([]);
  expect(drift('PUT /v1/seasons/{id}/varieties/{id}/done')).toBeUndefined();
  expect(drift('PUT /v1/parcels/{id}/maturity')).toBeUndefined();
});
