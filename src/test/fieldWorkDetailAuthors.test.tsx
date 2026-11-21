import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { createSessionBridge } from '@/features/auth';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import { todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDateTime, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B19a (audit FW-05, AN-162; draft docs/inventory/drafts/fieldwork-detail-authors-b19a.md, map
// wiki/prototype/Field Work Detail Logic.md §3.4, P:15262-15271): the entry detail «KİM» cells «Səhər yazan»,
// «Tamamlayan» and one cell per live finance record of the line (owner Q129 a, Q130 a).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const byDoc = (docNo: string) => db.workEntries.find((entry) => entry.docNo === docNo)!;
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/** A read as the Sahib, past the app (the shape the backend sends, AN-162). */
async function read<T>(path: string): Promise<T> {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(owner.id).accessToken}` },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

async function openEntry(email: string, docNo: string) {
  signInAs(email);
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await user.click(clear);
  await screen.findByText(docNo);
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
}

/** The «KİM» cells as «k | v | sub», the full-width «İcra edənlər» cell left out (P:4545-4553). */
function kimCells(dialog: HTMLElement) {
  const grid = within(dialog).getByText(t('fieldWork.detail.who')).nextElementSibling!;
  return [...grid.children]
    .slice(0, -1)
    .map((cell) => [...cell.children].map((part) => part.textContent).join(' | '));
}
const at = (day: string, hour: string) => formatDateTime(`${day}T${hour}:00:00.000Z`);
const RESPONSIBLE = 'Məsul şəxs | Elşən Quliyev | işin üstündə duran';
const ASSIGNED = 'Tapşırıq verən | Elşən Quliyev | haqqı təsdiqləyən';

test('B-1, B-11: a completed day-wage line: planner, completer, assigner and its unpaid wage record (Sİ-010)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-010');
  expect(kimCells(dialog)).toEqual([
    RESPONSIBLE,
    `Səhər yazan | Rəşad Hüseynov | ${at('2026-10-25', '07')}`,
    `Tamamlayan | Rəşad Hüseynov | ${at('2026-10-25', '08')}`,
    ASSIGNED,
    `İş haqqı · ${formatMoney(6750)} | Həmyəlidən gələnlər + Göylərdən · 5 nəfər | hələ ödənilməyib (borc) · MS-030`,
  ]);
});

test('B-2, B-4: a paid wage record and the driver record, wage first (Sİ-007)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-007');
  expect(kimCells(dialog)).toEqual([
    RESPONSIBLE,
    `Səhər yazan | Rəşad Hüseynov | ${at('2026-10-20', '07')}`,
    `Tamamlayan | Elçin Şəfa | ${at('2026-10-20', '08')}`,
    ASSIGNED,
    `İş haqqı · ${formatMoney(20000)} | Həmyəlidən gələnlər 8 nəfər | verildi — ödəyən: Elşən Quliyev · MS-027`,
    `Sürücü haqqı · ${formatMoney(5200)} | Elnur Məmmədov | hələ ödənilməyib (borc) · MS-060`,
  ]);
});

test('B-3: a paid record without a payer reads «verildi — ödəyən: —»', async () => {
  const items = await read<Record<string, unknown>[]>('/work-entries?farmId=f1&limit=100');
  const patched = items.map((entry) =>
    entry.docNo === 'Sİ-007'
      ? {
          ...entry,
          financeRecords: (entry.financeRecords as Record<string, unknown>[]).map((record) => ({
            ...record,
            paidByName: null,
          })),
        }
      : entry,
  );
  server.use(
    http.get(`${v1}/work-entries`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const limit = Number(query.get('limit') ?? 20);
      const pageNo = Number(query.get('page') ?? 1);
      return HttpResponse.json({
        data: patched.slice((pageNo - 1) * limit, pageNo * limit),
        meta: { page: pageNo, limit, total: patched.length, totalCapped: false },
      });
    }),
  );
  // The detail is read by id (BW8g1): its answer carries the same record.
  const one = patched.find((entry) => entry.docNo === 'Sİ-007')!;
  const detail = await read<Record<string, unknown>>(`/work-entries/${String(one.id)}?farmId=f1`);
  server.use(
    http.get(`${v1}/work-entries/:id`, () =>
      HttpResponse.json({ data: { ...detail, financeRecords: one.financeRecords } }),
    ),
  );
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-007');
  expect(kimCells(dialog)).toContain(
    `İş haqqı · ${formatMoney(20000)} | Həmyəlidən gələnlər 8 nəfər | verildi — ödəyən: — · MS-027`,
  );
});

test('B-5: a driver record only (monthly staff): no «Tapşırıq verən», one «Sürücü haqqı» cell', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-007'
      ? {
          ...entry,
          crew: [],
          staffIds: ['emp-f1-2'],
          wageStatus: null,
          wageTotal: null,
          wageShare: null,
          wageDocNo: null,
          assignedById: null,
          paidById: null,
        }
      : entry,
  );
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-007');
  const cells = kimCells(dialog);
  expect(cells.some((cell) => cell.startsWith('Tapşırıq verən'))).toBe(false);
  expect(cells.slice(3)).toEqual([
    `Sürücü haqqı · ${formatMoney(5200)} | Elnur Məmmədov | hələ ödənilməyib (borc) · MS-060`,
  ]);
});

test('B-6 (Q129 a): a cancelled duplicate wage record is left out; the live one stays (Sİ-017)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-017');
  const cells = kimCells(dialog);
  expect(cells.filter((cell) => cell.startsWith('İş haqqı'))).toEqual([
    `İş haqqı · ${formatMoney(5000)} | Qonaqkənddən 2 nəfər | hələ ödənilməyib (borc) · MS-037`,
  ]);
  expect(dialog.textContent).not.toContain('MS-061');
});

test('B-7: a pending line: «Səhər yazan», no «Tamamlayan», no record cell (Sİ-011)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-011');
  expect(kimCells(dialog)).toEqual([
    RESPONSIBLE,
    `Səhər yazan | Rəşad Hüseynov | ${at('2026-10-26', '07')}`,
  ]);
});

test('B-8: a cancelled line: «Səhər yazan», no «Tamamlayan», no record cell (Sİ-006)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-006');
  expect(kimCells(dialog)).toEqual([
    RESPONSIBLE,
    `Səhər yazan | Rəşad Hüseynov | ${at('2026-10-15', '07')}`,
  ]);
});

test('B-9 (Q130 a): an observation names who completed it (Sİ-032)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-032');
  expect(kimCells(dialog)).toEqual([
    RESPONSIBLE,
    `Səhər yazan | Elçin Şəfa | ${at('2026-10-23', '07')}`,
    `Tamamlayan | Rəşad Hüseynov | ${at('2026-10-23', '08')}`,
  ]);
});

test('B-10: a legacy line with no author: «—» and an empty sub (Sİ-008)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-008');
  expect(kimCells(dialog)).toEqual([RESPONSIBLE, 'Səhər yazan | — | ', 'Tamamlayan | — | ']);
});

test('B-11: an amount of 1 000 ₼ and more is the app money format', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-017' ? { ...entry, wageShare: 1_520_000, wageTotal: 1_520_000 } : entry,
  );
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-017');
  expect(kimCells(dialog)).toContain(
    `İş haqqı · ${formatMoney(1_520_000)} | Qonaqkənddən 2 nəfər | hələ ödənilməyib (borc) · MS-037`,
  );
});

test.each(['operator@shoomla.az', 'aqronom@shoomla.az'])(
  'B-12 (Q120 a, Q27 b): %s sees «İş haqqı» without the amount and the driver pay amount',
  async (email) => {
    const dialog = await openEntry(email, 'Sİ-007');
    expect(kimCells(dialog).slice(3)).toEqual([
      ASSIGNED,
      'İş haqqı | Həmyəlidən gələnlər 8 nəfər | verildi — ödəyən: Elşən Quliyev · MS-027',
      `Sürücü haqqı · ${formatMoney(5200)} | Elnur Məmmədov | hələ ödənilməyib (borc) · MS-060`,
    ]);
  },
);

test('B-13: the Baxış reads every cell with the amounts', async () => {
  const dialog = await openEntry('baxis@shoomla.az', 'Sİ-007');
  expect(kimCells(dialog).slice(4)).toEqual([
    `İş haqqı · ${formatMoney(20000)} | Həmyəlidən gələnlər 8 nəfər | verildi — ödəyən: Elşən Quliyev · MS-027`,
    `Sürücü haqqı · ${formatMoney(5200)} | Elnur Məmmədov | hələ ödənilməyib (borc) · MS-060`,
  ]);
});

test('B-15: «Bütün bağlar» shows the same cells', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-017');
  expect(kimCells(dialog)).toEqual([
    RESPONSIBLE,
    `Səhər yazan | Rəşad Hüseynov | ${at('2026-10-18', '07')}`,
    `Tamamlayan | Rəşad Hüseynov | ${at('2026-10-18', '08')}`,
    ASSIGNED,
    `İş haqqı · ${formatMoney(5000)} | Qonaqkənddən 2 nəfər | hələ ödənilməyib (borc) · MS-037`,
  ]);
});

test('S-1: a plan names who wrote it, a completion who completed it, with the server time', async () => {
  signInAs('operator@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // The 201 is the plan (openapi `WorkPlanResponseDTO`, BW8g2); its first row carries the mock's author extras.
  const plan = await fieldWorkApi.createPlan({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: todayIso(),
    responsibleId: 'emp-f1-1',
    payMode: 'DAILY',
    workers: [{ categoryId: 'wc-f1-hemyeli', headcount: 1, gender: 'MALE' }],
    staffIds: [],
    entries: [{ parcelId: 'f1k2', taskTypeId: 'tt-f1-scout', planText: 'Tələlər' }],
  });
  const created = plan.entries[0];
  expect(created!.createdBy).toMatchObject({ name: 'Rəşad Hüseynov' });
  expect(Date.parse(created!.createdBy!.at)).not.toBeNaN();
  expect(created!.completedBy).toBeNull();
  signInAs('sahib@shoomla.az');
  const done = await fieldWorkApi.complete(created!.id, {
    farmId: 'f1',
    attendeeIds: [],
    note: 'Tələlər boşdur',
    wageStatus: 'PAYABLE',
    assignedById: 'emp-f1-1',
  });
  expect(done.completedBy).toMatchObject({ name: 'Elçin Şəfa' });
  expect(Date.parse(done.completedBy!.at)).toBeGreaterThanOrEqual(
    Date.parse(created!.createdBy!.at),
  );
  expect(done.createdBy?.name).toBe('Rəşad Hüseynov');
  // The wage record the completion wrote is on the answer at once (AN-162).
  expect(done.financeRecords).toEqual([
    expect.objectContaining({ kind: 'WAGE', paid: false, assignedByName: 'Elşən Quliyev' }),
  ]);
});

test('AN-162: the entry read carries the live records only and no mock-internal void field', async () => {
  const entry = await read<Record<string, unknown>>(
    `/work-entries/${byDoc('Sİ-017').id}?farmId=f1`,
  );
  expect(entry).not.toHaveProperty('voidedWage');
  expect(entry.financeRecords).toEqual([
    {
      docNo: 'MS-037',
      kind: 'WAGE',
      amount: 5_000,
      party: 'Qonaqkənddən 2 nəfər',
      paid: false,
      paidByName: null,
      assignedByName: 'Elşən Quliyev',
    },
  ]);
});
