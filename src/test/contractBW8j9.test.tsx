// Group BW8j, sub-slice BW8j9 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j9», rows J9-1 .. J9-15): the export
// drawer on the backend contract (api/openapi.json at cdf4568). The backend builds three CSV files on module routes
// (`text/csv` outside the envelope, the name in `Content-Disposition`, which its CORS exposes): the kvartal list is
// `GET /v1/parcels/export?farmId` (LAND EXPORT); the lease register and the attendance days have their own routes too,
// but the app has no lease register screen and keeps its monthly tabel sheet (owner Q571 b). Every other type stays on
// the frontend route `GET /v1/exports?type=` (pending, BR-09), and the row count hint on `GET /v1/exports/preview`
// (owner rule «frontend logic first»: the hint stays; a refused count shows «—» and the file still downloads, D-j1).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { exportsApi } from '@/features/exports/api/exportsApi';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { contractDrift } from '@/mocks/contractDrift';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ApiError, configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const BOM = String.fromCharCode(0xfeff);
const DRAWER = 'Hesabat ixracı';
const DONE = 'CSV yükləndi — Excel-də açılır';
const FAILED = 'Fayl hazırlanmadı — yenidən cəhd edin.';
const FEE = 'İcarə haqqı (₼/ha)';
const ALL_TYPES = [
  'ziyan',
  'fin',
  'fw',
  'maya',
  'mayaiz',
  'audit',
  'anbar',
  'cilame',
  'kvartal',
  'tabel',
];

/** Every GET whose path matches, from now to the end of the test. */
function sent(path: RegExp) {
  const seen: URL[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method === 'GET' && path.test(url.pathname)) seen.push(url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);
const PARCEL_EXPORT = /\/v1\/parcels\/export$/;
const EXPORTS = /\/v1\/exports$/;
const PREVIEW = /\/v1\/exports\/preview$/;

const saved: { name: string; text: string }[] = [];
beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    // Blob.text() drops a BOM: read the bytes and keep it.
    void blob
      .arrayBuffer()
      .then((bytes) =>
        saved.push({ name: '', text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) }),
      );
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, text: '' });
  });
});

async function openDrawer(email: string, path: string = MODULE_PATHS.orchards) {
  signInAs(email);
  const view = renderApp(path);
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  const drawer = within(await screen.findByRole('dialog', { name: DRAWER }));
  return { ...view, drawer };
}
type Drawer = Awaited<ReturnType<typeof openDrawer>>['drawer'];
const typeBox = (drawer: Drawer) => drawer.getByRole('combobox', { name: 'Hesabat tipi' });
const optionsOf = (drawer: Drawer) =>
  within(typeBox(drawer))
    .getAllByRole('option')
    .map((option) => (option as HTMLOptionElement).value);

async function download(view: Awaited<ReturnType<typeof openDrawer>>) {
  await view.drawer.findByText(/ · (\d+|—) sətir\./);
  await view.user.click(view.drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  return {
    name: saved.find((item) => item.name)?.name,
    text: saved.find((item) => item.text)!.text,
  };
}
const linesOf = (text: string) => text.slice(1).split('\r\n');

async function getAs(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  return fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
}

test('J9-1 the drawer lists only the types of the modules the role reads (Q131 b; money types for finance readers)', async () => {
  const cases: [string, string, string[]][] = [
    ['sahib@shoomla.az', MODULE_PATHS.orchards, ALL_TYPES],
    ['baxis@shoomla.az', MODULE_PATHS.orchards, ALL_TYPES],
    ['aqronom@shoomla.az', MODULE_PATHS.orchards, ['fw', 'cilame', 'kvartal', 'tabel']],
    ['operator@shoomla.az', MODULE_PATHS.fieldWork, ['fw', 'anbar', 'cilame', 'tabel']],
  ];
  for (const [email, path, types] of cases) {
    const { drawer } = await openDrawer(email, path);
    expect(optionsOf(drawer), email).toEqual(types);
    cleanup();
  }
});

test('J9-2 «Kvartallar» on Quba reads GET /v1/parcels/export?farmId=f1 and saves it under the Content-Disposition name', async () => {
  const files = sent(PARCEL_EXPORT);
  const legacy = sent(EXPORTS);
  const view = await openDrawer('sahib@shoomla.az');
  expect(typeBox(view.drawer)).toHaveValue('kvartal');
  const { name, text } = await download(view);
  expect(files).toHaveLength(1);
  expect(queryOf(files[0]!)).toEqual({ farmId: 'f1' });
  expect(legacy).toEqual([]);
  expect(name).toBe(`agri-kvartal-siyahisi-${todayIso()}.csv`);
  expect(linesOf(text)[1]).toBe(
    '"Quba Bağı";"1-ci kvartal";"Alma";"3,88";"84";"5710";"5880";"Golden, Fuji, Rozblov";"Damla";"Mülkiyyət";"";"";"";"aktiv"',
  );
  expect(await screen.findByText(DONE)).toBeVisible();
});

test('J9-3 the file call keeps the bearer, refreshes once on 401 and turns a JSON refusal into ApiError', async () => {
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
    http.get(`${v1}/parcels/export`, ({ request }) =>
      request.headers.get('Authorization') === 'Bearer new'
        ? new HttpResponse(`${BOM}"Bağ"\r\n"Quba Bağı"`, {
            headers: {
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="shoomla-kvartallar-2026-12-01.csv"',
            },
          })
        : HttpResponse.json(
            { error: { code: 'UNAUTHORIZED', message: 'expired' } },
            { status: 401 },
          ),
    ),
  );
  const file = await exportsApi.file('kvartal', { farmId: 'f1' });
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(file.fileName).toBe('shoomla-kvartallar-2026-12-01.csv');
  expect(await new Blob([file.content]).text()).toBe('"Bağ"\r\n"Quba Bağı"');

  server.use(
    http.get(`${v1}/parcels/export`, () =>
      HttpResponse.json(
        { error: { code: 'FORBIDDEN_SCOPE', message: 'no', requestId: 'r' } },
        { status: 403 },
      ),
    ),
  );
  const error: unknown = await exportsApi
    .file('kvartal', { farmId: 'f1' })
    .catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 403, code: 'FORBIDDEN_SCOPE' });
});

test('J9-4 the kvartal row count still comes from the pending preview; a refused count shows «—» and the file still downloads', async () => {
  const previews = sent(PREVIEW);
  let view = await openDrawer('sahib@shoomla.az');
  expect(
    await view.drawer.findByText(
      'Kvartal siyahısı (sahə, ağac, sort, torpaq sahibi, icarə) — Quba Bağı (yuxarıda seçilmiş bağ) · 4 sətir. «İxrac et» faylı yükləyir.',
    ),
  ).toBeVisible();
  expect(queryOf(previews[0]!)).toEqual({ type: 'kvartal', farmId: 'f1' });
  cleanup();

  server.use(
    http.get(`${v1}/exports/preview`, () =>
      HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 }),
    ),
  );
  view = await openDrawer('sahib@shoomla.az');
  expect(
    await view.drawer.findByText(
      'Kvartal siyahısı (sahə, ağac, sort, torpaq sahibi, icarə) — Quba Bağı (yuxarıda seçilmiş bağ) · — sətir. «İxrac et» faylı yükləyir.',
    ),
  ).toBeVisible();
  expect(view.drawer.getByRole('button', { name: 'İxrac et' })).toBeEnabled();
  const { name } = await download(view);
  expect(name).toBe(`agri-kvartal-siyahisi-${todayIso()}.csv`);
});

test('J9-5 «Tabel» keeps the monthly sheet on the pending /exports route (Q571 b); /attendance-days/export is not called', async () => {
  const files = sent(EXPORTS);
  const days = sent(/\/v1\/attendance-days\/export$/);
  const view = await openDrawer('sahib@shoomla.az', MODULE_PATHS.fieldWork);
  await view.user.selectOptions(typeBox(view.drawer), 'tabel');
  const { name } = await download(view);
  expect(files.map(queryOf)).toEqual([
    { type: 'tabel', farmId: 'f1', month: todayIso().slice(0, 7) },
  ]);
  expect(days).toEqual([]);
  expect(name).toBe(`agri-davamiyyet-tabeli-${todayIso()}.csv`);
});

test('J9-6 fin, maya, mayaiz, ziyan, fw and anbar stay on /exports?type= (pending, BR-09, AN-115)', async () => {
  for (const op of ['GET /v1/exports', 'GET /v1/exports/preview']) {
    const entry = contractDrift.find((item) => item.op === op);
    expect(entry?.slice, op).toBe('pending');
    expect(entry?.note, op).toMatch(/AN-115/);
    expect(entry?.note, op).toMatch(/BR-09$/);
  }
  const files = sent(EXPORTS);
  for (const type of ['fin', 'maya', 'mayaiz', 'ziyan', 'fw', 'anbar']) {
    saved.length = 0;
    const view = await openDrawer('sahib@shoomla.az');
    await view.user.selectOptions(typeBox(view.drawer), type);
    await view.drawer.findByText(/ · \d+ sətir\./);
    const { text } = await download(view);
    expect(text.startsWith(BOM), type).toBe(true);
    expect(queryOf(files.at(-1)!), type).toEqual({ type, farmId: 'f1' });
    cleanup();
  }
  expect(files).toHaveLength(6);
});

test('J9-7 audit and cilame name their need; «İxrac et» stays off', async () => {
  const view = await openDrawer('sahib@shoomla.az');
  for (const [type, need] of [
    ['audit', 'AN-174'],
    ['cilame', 'AN-175'],
  ] as const) {
    await view.user.selectOptions(typeBox(view.drawer), type);
    expect(
      view.drawer.getByText(
        `Bu hesabat tipi hələ qurulmayıb — backend ixracı gözlənilir (${need}).`,
      ),
    ).toBeVisible();
    expect(view.drawer.getByRole('button', { name: 'İxrac et' })).toBeDisabled();
  }
});

test('J9-8 the backend CSV is saved byte for byte (BOM, «;», CRLF) under its own file name', async () => {
  const body = `${BOM}"Bağ";"Kvartal";"Status"\r\n"Quba Bağı";"1";"aktiv"\r\n"Quba Bağı";"2";"arxiv"`;
  server.use(
    http.get(
      `${v1}/parcels/export`,
      () =>
        new HttpResponse(body, {
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="shoomla-kvartallar-2026-12-01.csv"',
          },
        }),
    ),
  );
  const view = await openDrawer('sahib@shoomla.az');
  const { name, text } = await download(view);
  expect(name).toBe('shoomla-kvartallar-2026-12-01.csv');
  expect(text).toBe(body);
});

test('J9-9 a role that does not read Bağlar gets no kvartal type and a 403 FORBIDDEN_SCOPE from the file route', async () => {
  const { drawer } = await openDrawer('operator@shoomla.az', MODULE_PATHS.fieldWork);
  expect(optionsOf(drawer)).not.toContain('kvartal');
  const answer = await getAs('operator@shoomla.az', '/parcels/export?farmId=f1');
  expect(answer.status).toBe(403);
  expect(((await answer.json()) as { error: { code: string } }).error.code).toBe('FORBIDDEN_SCOPE');
});

test('J9-10 the lease fee column only for a role that sees money (the backend decides)', async () => {
  const files = sent(PARCEL_EXPORT);
  for (const [email, withFee] of [
    ['sahib@shoomla.az', true],
    ['aqronom@shoomla.az', false],
  ] as const) {
    saved.length = 0;
    const view = await openDrawer(email);
    const { text } = await download(view);
    expect(linesOf(text)[0]!.includes(FEE), email).toBe(withFee);
    cleanup();
  }
  expect(files).toHaveLength(2);
});

test('J9-11 «Bütün bağlar» asks the kvartal file with farmId=all (BR-05) and gets every orchard', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const files = sent(PARCEL_EXPORT);
  const view = await openDrawer('sahib@shoomla.az');
  const { text } = await download(view);
  expect(files.map(queryOf)).toEqual([{ farmId: 'all' }]);
  expect(linesOf(text)).toHaveLength(8 + 1);
});

test('J9-12 the Ziyan export carries the journal filters to the pending route (category, q)', async () => {
  const files = sent(EXPORTS);
  const previews = sent(PREVIEW);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await user.click(await screen.findByRole('button', { name: /^Material · / }));
  await user.type(screen.getByLabelText('axtar: obyekt, səbəb, kim…'), 'Golden');
  await user.click(screen.getByRole('button', { name: 'İxrac' }));
  const drawer = within(await screen.findByRole('dialog', { name: DRAWER }));
  // The search is debounced: the drawer takes it once the journal has it.
  await waitFor(() =>
    expect(previews.some((url) => url.searchParams.get('q') === 'Golden')).toBe(true),
  );
  await waitFor(() => expect(drawer.getByRole('button', { name: 'İxrac et' })).toBeEnabled());
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(files).toHaveLength(1));
  expect(queryOf(files[0]!)).toEqual({
    type: 'ziyan',
    farmId: 'f1',
    category: 'MATERIAL',
    q: 'Golden',
  });
});

test('J9-13 the Baxış exports «fin» (finance READ_EXPORT); the Operator never sees it', async () => {
  const files = sent(EXPORTS);
  const view = await openDrawer('baxis@shoomla.az', MODULE_PATHS.finance);
  expect(typeBox(view.drawer)).toHaveValue('fin');
  await download(view);
  expect(files.map(queryOf)).toEqual([{ type: 'fin', farmId: 'f1' }]);
  cleanup();
  const { drawer } = await openDrawer('operator@shoomla.az', MODULE_PATHS.fieldWork);
  expect(optionsOf(drawer)).not.toContain('fin');
});

test('J9-14 a 404 or a network error on the file keeps the drawer open with the error toast', async () => {
  for (const answer of [
    () => HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 }),
    () => HttpResponse.error(),
  ]) {
    server.use(http.get(`${v1}/parcels/export`, answer));
    const view = await openDrawer('sahib@shoomla.az');
    await view.drawer.findByText(/ · \d+ sətir\./);
    await view.user.click(view.drawer.getByRole('button', { name: 'İxrac et' }));
    expect(await screen.findByText(FAILED)).toBeVisible();
    expect(screen.getByRole('dialog', { name: DRAWER })).toBeVisible();
    cleanup();
  }
});

test('J9-15 a slow double click on «İxrac et» asks the kvartal file once', async () => {
  const files = sent(PARCEL_EXPORT);
  const view = await openDrawer('sahib@shoomla.az');
  await view.drawer.findByText(/ · \d+ sətir\./);
  const release = holdRequests('get' as never, '/v1/parcels/export');
  await slowDoubleClick(view.drawer.getByRole('button', { name: 'İxrac et' }));
  expect(view.drawer.getByRole('button', { name: 'İxrac et' })).toBeDisabled();
  release();
  expect(await screen.findByText(DONE)).toBeVisible();
  expect(files).toHaveLength(1);
});
