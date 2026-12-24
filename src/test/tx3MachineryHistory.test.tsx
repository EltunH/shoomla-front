// TX3 «Texnika»: the «İş tarixçəsi» tab of an opened machine card (inventory
// docs/inventory/drafts/tx3-machinery-history.md, behaviour table B3-1 .. B3-14; map wiki/prototype/Machinery Logic.md
// §6). The backend has no machine filter on work entries (AN-372 / BR-143): the mock serves the proposed route
// `GET /v1/machines/{id}/work-entries?farmId&from&to&page&limit` with the rows and `meta.sum`; the app formats only.
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { addDaysIso } from '@/features/field-work';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;

type Work = {
  id: string;
  docNo: string;
  workDate: string;
  status: 'PENDING' | 'COMPLETED' | 'PARTIAL';
  taskTypeId: string;
  taskName: string;
  parcelId: string | null;
  parcelNo: number | null;
  productName: string | null;
  driverId: string | null;
  driverName: string | null;
  machineId: string;
  machineName: string;
  implementId: string | null;
  machineHoursMilli: number | null;
  fuelMilli: number;
};
type Sum = { doneCount: number; hoursMilli: number; fuelMilli: number; pendingCount: number };

const work = (n: number, over: Partial<Work> = {}): Work => ({
  id: `w-${String(n)}`,
  docNo: `Sİ-${String(900 - n)}`,
  workDate: addDaysIso(todayIso(), -n),
  status: 'COMPLETED',
  taskTypeId: 'tt-prune',
  taskName: 'Budama',
  parcelId: 'f1k2',
  parcelNo: 2,
  productName: 'Alma',
  driverId: 'emp-f1-3',
  driverName: 'Mirzə Hüseynli',
  machineId: 'mc-f1-mtz82',
  machineName: 'Belarus MTZ-82',
  implementId: null,
  machineHoursMilli: 2_000,
  fuelMilli: 15_000,
  ...over,
});

/**
 * The history route answered from `rows` (already the machine's, newest first) with a fixed `sum`; every request's
 * query is kept in `asked`.
 */
function serveHistory(rows: Work[], sum: Sum) {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get(`${v1}/machines/:id/work-entries`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      asked.push(params);
      const page = Number(params.get('page') ?? 1);
      const limit = Number(params.get('limit') ?? 20);
      return HttpResponse.json({
        data: rows.slice((page - 1) * limit, page * limit),
        meta: { page, limit, total: rows.length, totalCapped: false, sum },
      });
    }),
  );
  return asked;
}

const SUM_ALL: Sum = { doneCount: 27, hoursMilli: 53_000, fuelMilli: 405_000, pendingCount: 1 };
const NO_SUM: Sum = { doneCount: 0, hoursMilli: 0, fuelMilli: 0, pendingCount: 0 };

function open(email = 'sahib@shoomla.az', path: string = MODULE_PATHS.machinery) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(path);
}

async function openCard(user: ReturnType<typeof open>['user'], name: string) {
  await user.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }));
  return screen.findByRole('region', { name });
}

const panel = (box: HTMLElement) => within(within(box).getByRole('tabpanel'));
/** The 1280 table and the phone list (both in the DOM; CSS picks one at 820 px). */
const table = (box: HTMLElement) => within(panel(box).getByRole('table'));
const phone = (box: HTMLElement) => within(panel(box).getByRole('list'));

test('T1 B3-1, B3-2: 28 entries show 20 rows, the sum from the answer and «Daha 8 göstər (8 qalıb)»; a click appends the rest', async () => {
  const rows = Array.from({ length: 28 }, (_, index) =>
    work(
      index + 1,
      index === 1 ? { status: 'PENDING', machineHoursMilli: null, fuelMilli: 0 } : {},
    ),
  );
  const asked = serveHistory(rows, SUM_ALL);
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  expect(await panel(box).findByText('27 iş · 53 saat · 405 L yanacaq · 1 gözləyir')).toBeVisible();
  await waitFor(() => expect(table(box).getAllByRole('row')).toHaveLength(21));
  // Head: «Tarix, İş, Kvartal (the orchard's term), Sürücü, Saat, Yanacaq».
  expect(
    table(box)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent),
  ).toEqual(['Tarix', 'İş', 'Kvartal', 'Sürücü', 'Saat', 'Yanacaq']);
  const first = within(table(box).getAllByRole('row')[1]!);
  expect(first.getByText(rows[0]!.docNo)).toBeVisible();
  expect(first.getByText('Alma bağı · 2-ci kvartal')).toBeVisible();
  expect(first.getByText('Mirzə Hüseynli')).toBeVisible();
  expect(first.getByText('2 saat')).toBeVisible();
  expect(first.getByText('15 L')).toBeVisible();
  expect(phone(box).getAllByRole('listitem')).toHaveLength(20);
  expect(asked[0]!.get('farmId')).toBe('f1');
  expect(asked[0]!.get('limit')).toBe('20');
  expect(asked[0]!.has('from')).toBe(false);
  await user.click(panel(box).getByRole('button', { name: 'Daha 8 göstər (8 qalıb)' }));
  await waitFor(() => expect(table(box).getAllByRole('row')).toHaveLength(29));
  expect(asked.at(-1)!.get('page')).toBe('2');
  expect(panel(box).queryByRole('button', { name: /^Daha/ })).toBeNull();
});

test('T2 B3-3 .. B3-6: the chips send the period, reset to the first page, and a repeated click sends nothing', async () => {
  const asked = serveHistory(
    Array.from({ length: 28 }, (_, index) => work(index + 1)),
    SUM_ALL,
  );
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  const chips = within(panel(box).getByRole('radiogroup'));
  expect(chips.getByRole('radio', { name: 'Hamısı' })).toHaveAttribute('aria-checked', 'true');
  await user.click(await panel(box).findByRole('button', { name: /^Daha 8/ }));
  await waitFor(() => expect(asked.at(-1)!.get('page')).toBe('2'));
  await user.click(chips.getByRole('radio', { name: 'Son 30 gün' }));
  await waitFor(() => expect(asked.at(-1)!.get('from')).toBe(addDaysIso(todayIso(), -30)));
  expect(asked.at(-1)!.has('to')).toBe(false);
  expect(asked.at(-1)!.get('page')).toBe('1');
  expect(chips.getByRole('radio', { name: 'Son 30 gün' })).toHaveAttribute('aria-checked', 'true');
  const year = todayIso().slice(0, 4);
  await user.click(chips.getByRole('radio', { name: 'Bu il' }));
  await waitFor(() => expect(asked.at(-1)!.get('from')).toBe(`${year}-01-01`));
  expect(asked.at(-1)!.get('to')).toBe(`${year}-12-31`);
  const count = asked.length;
  await user.click(chips.getByRole('radio', { name: 'Bu il' }));
  expect(asked).toHaveLength(count);
  // «Hamısı» again: the first page (20 rows and «Daha …»), read from the cache or again.
  await user.click(chips.getByRole('radio', { name: 'Hamısı' }));
  await waitFor(() => expect(table(box).getAllByRole('row')).toHaveLength(21));
  expect(panel(box).getByRole('button', { name: 'Daha 8 göstər (8 qalıb)' })).toBeVisible();
});

test('T3 B3-7: the period is kept when another card opens', async () => {
  const asked = serveHistory([work(1)], {
    doneCount: 1,
    hoursMilli: 2_000,
    fuelMilli: 15_000,
    pendingCount: 0,
  });
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  await user.click(
    within(panel(box).getByRole('radiogroup')).getByRole('radio', { name: 'Son 30 gün' }),
  );
  const other = await openCard(user, 'MTZ-80');
  expect(
    within(panel(other).getByRole('radiogroup')).getByRole('radio', { name: 'Son 30 gün' }),
  ).toHaveAttribute('aria-checked', 'true');
  await waitFor(() =>
    expect(asked.some((params) => params.has('from') && params.get('page') === '1')).toBe(true),
  );
});

test('T4 B3-8: no entries → «0 iş · 0 saat» and the empty text', async () => {
  serveHistory([], NO_SUM);
  const { user } = open();
  const box = await openCard(user, 'MTZ-80');
  expect(await panel(box).findByText('0 iş · 0 saat')).toBeVisible();
  expect(
    panel(box).getByText(
      'Bu dövrdə bu texnika ilə iş qeydi yoxdur. İş qeydində texnika seçiləndə burada görünür.',
    ),
  ).toBeVisible();
  expect(panel(box).queryByRole('table')).toBeNull();
});

test('T5 B3-9, B3-10: a planned entry shows «gözləyir» and «—» litres; it is counted apart; a partial one as done', async () => {
  serveHistory(
    [
      work(1, { status: 'PARTIAL', machineHoursMilli: 2_500 }),
      work(2, { status: 'PENDING', machineHoursMilli: null, fuelMilli: 0, driverName: null }),
    ],
    { doneCount: 1, hoursMilli: 2_500, fuelMilli: 15_000, pendingCount: 1 },
  );
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  expect(await panel(box).findByText('1 iş · 2,5 saat · 15 L yanacaq · 1 gözləyir')).toBeVisible();
  const planned = within(table(box).getAllByRole('row')[2]!);
  expect(planned.getByText('gözləyir')).toHaveClass('text-warning');
  expect(planned.getAllByText('—')).toHaveLength(2);
  expect(within(phone(box).getAllByRole('listitem')[1]!).getByText('gözləyir')).toBeVisible();
});

test('T6 B3-11, B3-12: the implement’s history lists the tractor’s entries with «traktor: {ad}» at 1280 and on the phone (Q704 a)', async () => {
  const asked = serveHistory(
    [work(4, { implementId: 'mc-f1-sprayer', machineHoursMilli: 2_500 })],
    {
      doneCount: 1,
      hoursMilli: 2_500,
      fuelMilli: 15_000,
      pendingCount: 0,
    },
  );
  const { user } = open('sahib@shoomla.az', `${MODULE_PATHS.machinery}?tab=implements`);
  const box = await openCard(user, 'Çiləyici');
  expect(await panel(box).findByText('1 iş · 2,5 saat · 15 L yanacaq')).toBeVisible();
  expect(table(box).getByText('traktor: Belarus MTZ-82')).toBeVisible();
  expect(phone(box).getByText('traktor: Belarus MTZ-82')).toBeVisible();
  expect(asked[0]!.get('farmId')).toBe('f1');
});

test('T7 B3-13, B3-14: a failed read shows the error with a retry in the tab; a reader without the field-work right (403) is told so', async () => {
  let fail = true;
  server.use(
    http.get(`${v1}/machines/:id/work-entries`, ({ params }) =>
      params.id === 'mc-f1-mtz80'
        ? HttpResponse.json({ error: { code: 'FORBIDDEN_SCOPE', message: 'no' } }, { status: 403 })
        : fail
          ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 })
          : HttpResponse.json({
              data: [work(1)],
              meta: {
                page: 1,
                limit: 20,
                total: 1,
                totalCapped: false,
                sum: { doneCount: 1, hoursMilli: 2_000, fuelMilli: 15_000, pendingCount: 0 },
              },
            }),
    ),
  );
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  const retry = await panel(box).findByRole('button', { name: 'Yenidən cəhd et' });
  // The chips stay while the read fails.
  expect(panel(box).getByRole('radiogroup')).toBeVisible();
  fail = false;
  await user.click(retry);
  expect(await panel(box).findByText('1 iş · 2 saat · 15 L yanacaq')).toBeVisible();
  const other = await openCard(user, 'MTZ-80');
  expect(
    await panel(other).findByText(
      'İş tarixçəsini görmək üçün bu bağda «Sahə işləri» bölməsinə icazə lazımdır.',
    ),
  ).toBeVisible();
  expect(panel(other).queryByRole('button', { name: 'Yenidən cəhd et' })).toBeNull();
});

// The mock's own route (inventory «MSW mock the build needs»).
async function read(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

test('T8 mock: machine or implement match, CANCELLED out, newest first, pages of 20, the sum over every row, the period, rights', async () => {
  const base = db.workEntries.find((entry) => entry.id === 'we-2')!;
  const today = todayIso();
  for (let n = 1; n <= 24; n += 1)
    db.workEntries.push({
      ...base,
      id: `we-h${String(n)}`,
      docNo: `Sİ-${String(700 + n)}`,
      businessDate: addDaysIso(today, -n),
      machineHoursMilli: 1_000,
      implementId: n === 3 ? 'mc-f1-sprayer' : null,
      status: n === 5 ? 'CANCELLED' : 'COMPLETED',
    });
  const path = '/machines/mc-f1-mtz82/work-entries?farmId=f1';
  const all = await read('sahib@shoomla.az', `${path}&limit=20`);
  expect(all.status).toBe(200);
  const rows = all.body.data as Work[];
  const meta = all.body.meta as { total: number; sum: Sum };
  const mine = db.workEntries.filter(
    (entry) =>
      (entry.machineId === 'mc-f1-mtz82' || entry.implementId === 'mc-f1-mtz82') &&
      entry.status !== 'CANCELLED',
  );
  expect(meta.total).toBe(mine.length);
  expect(rows).toHaveLength(20);
  expect(rows.map((row) => row.workDate)).toEqual(
    [...rows.map((row) => row.workDate)].sort().reverse(),
  );
  expect(rows.some((row) => row.docNo === 'Sİ-705')).toBe(false);
  const done = mine.filter((entry) => entry.status !== 'PENDING');
  expect(meta.sum.doneCount).toBe(done.length);
  expect(meta.sum.pendingCount).toBe(mine.length - done.length);
  expect(meta.sum.hoursMilli).toBe(
    done.reduce((total, entry) => total + (entry.machineHoursMilli ?? 0), 0),
  );
  // YN-010 (20 L) is bound to Sİ-007 (we-2): its litres are in the row and the sum.
  expect(meta.sum.fuelMilli).toBe(20_000);
  const page2 = await read('sahib@shoomla.az', `${path}&limit=20&page=2`);
  expect((page2.body.data as Work[]).length).toBe(mine.length - 20);
  // The period: from today − 10 → the ten newest clones but the cancelled one (and any seed row of those days).
  const from = addDaysIso(today, -10);
  const last = await read('sahib@shoomla.az', `${path}&from=${from}&to=${today}`);
  const inPeriod = mine.filter(
    (entry) => entry.businessDate >= from && entry.businessDate <= today,
  );
  expect(inPeriod.length).toBeGreaterThanOrEqual(9);
  expect((last.body.meta as { total: number }).total).toBe(inPeriod.length);
  // The implement's history: the row where it was pulled, with the tractor's hours.
  const sprayer = await read('sahib@shoomla.az', '/machines/mc-f1-sprayer/work-entries?farmId=f1');
  const sprayerRows = sprayer.body.data as Work[];
  expect(sprayerRows.map((row) => row.docNo)).toContain('Sİ-703');
  expect(sprayerRows.find((row) => row.docNo === 'Sİ-703')).toMatchObject({
    machineId: 'mc-f1-mtz82',
    machineName: 'Belarus MTZ-82',
    implementId: 'mc-f1-sprayer',
    machineHoursMilli: 1_000,
  });
  // MACHINERY read: the Mühasib and the Viewer read; the Operator and the Aqronom 403; another farm's machine 404.
  expect((await read('muhasib@shoomla.az', path)).status).toBe(200);
  expect((await read('baxis@shoomla.az', path)).status).toBe(200);
  const operator = await read('operator@shoomla.az', path);
  expect(operator.status).toBe(403);
  expect((operator.body.error as { code: string }).code).toBe('FORBIDDEN_SCOPE');
  expect((await read('aqronom@shoomla.az', path)).status).toBe(403);
  expect(
    (await read('sahib@shoomla.az', '/machines/mc-f2-mtz892/work-entries?farmId=f1')).status,
  ).toBe(404);
});
