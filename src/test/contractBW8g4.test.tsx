// Group BW8g, sub-slice BW8g4 (docs/inventory/drafts/bw8g-field-work-attendance.md «BW8g4», rows G4-1 .. G4-16): the
// PHI mark, the water fact, the cancel, the machinery options, the journal import and the rights move to the backend
// contract (api/openapi.json at 82533ed). The PHI lot is marked by `POST …/phi-resolution {farmId, reason}` and taken
// back by `POST …/phi-reopen {farmId}` (the PUT / DELETE are gone); the import stays called (`pending`, BR-49); the
// water fact moved inside the completion and `PUT …/water` is the Sahib / Menecer correction (FX2: owner Q538 b, Q30 b,
// backend cdf4568); the machine and tank options are paged (`MachineOptionResponseDTO` + `GET /v1/machine-types`,
// `FuelTankOptionResponseDTO`); the lake options (`GET /v1/lakes?active=true`) leave out an archived lake; a failed lake
// read holds «Tamamla» (owner Q587 a, replaces Q584 a).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { LAKES, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type Body = Record<string, unknown>;
type Row = ApiSchemas['WorkEntryResponseDTO'];
type Detail = ApiSchemas['WorkEntryDetailResponseDTO'];
type User = ReturnType<typeof renderApp>['user'];

const PAGE = { page: 1, limit: 100, total: 1, totalCapped: false };

/** Every body of this method whose path matches, from now to the end of the test (in send order). */
function bodiesOf(method: string, path: RegExp) {
  const seen: { url: string; body: Body | null }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry: { url: string; body: Body | null } = { url: request.url, body: null };
    seen.push(entry);
    void request
      .clone()
      .json()
      .then((body: Body) => {
        entry.body = body;
      })
      .catch(() => undefined);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const errorOf = (status: number, code: string, rule: string, details: Body = {}) =>
  HttpResponse.json({ error: { code, message: rule, requestId: 'r', rule, details } }, { status });

const userId = (email: string) => USERS.find((item) => item.email === email)!.id;

/** The mock backend called straight, as the given user. */
async function call(email: string, method: string, path: string, body?: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(userId(email)).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = (await response.json().catch(() => null)) as {
    data?: Record<string, unknown> & { name?: string }[];
    error?: { code?: string; rule?: string; details?: Body };
  } | null;
  return { status: response.status, json };
}

/** A completed harvest row exactly as the backend sends it (no task name, crew, staff or farm). */
const rowDto = (patch: Partial<Row> = {}): Row => ({
  id: 'we-dto-41',
  planId: 'wp-dto-41',
  docNo: 'Sİ-541',
  businessDate: '2026-10-23',
  parcelId: 'f1k3',
  parcelNo: 3,
  taskTypeId: 'tt-f1-harvest',
  varietyId: null,
  varietyAreas: null,
  rowRanges: null,
  planText: null,
  status: 'COMPLETED',
  cancelReason: null,
  actualMilli: 500_000,
  note: null,
  noMaterialReason: null,
  belowNorm: null,
  doseDeviation: null,
  phiFlag: null,
  phiResolution: null,
  reiFlag: null,
  harvestDoneFlag: null,
  solutionMilli: null,
  tankCount: null,
  wageStatus: 'PAYABLE',
  isCapex: false,
  assignedById: null,
  paidById: null,
  paidByUser: false,
  completedAt: '2026-10-23T15:00:00.000Z',
  wageShare: 4_000,
  machineId: null,
  implementId: null,
  driverId: null,
  driverWage: null,
  machineHoursMilli: null,
  waterHoursMilli: null,
  waterLakeId: null,
  payMode: 'DAILY',
  responsible: null,
  pieceUnit: null,
  pieceRateE4: null,
  pieceQtyMilli: null,
  pieceQtyCalcMilli: null,
  pieceEstimated: null,
  pieceRows: null,
  pieceRowsDiff: null,
  pieceWage: null,
  pieceSplit: null,
  pieceSplitDiff: null,
  ...patch,
});
const detailDto = (patch: Partial<Detail> = {}): Detail => ({
  ...rowDto(),
  planSize: 1,
  wageTotal: 4_000,
  workers: [],
  attendeeIds: [],
  harvest: [],
  materials: [],
  fuel: [],
  ...patch,
});
/** Sİ-027's PHI flag as the backend sends it (Topaz 100 EC, 21.10, safe from 04.11). */
const SEED_FLAG: Row['phiFlag'] = {
  reason: 'Yalnız şirəyə gedir, MRL analizi edilib',
  safeOn: '2026-11-04',
  items: [
    { materialId: 'mat-f1-topaz', appliedOn: '2026-10-21', phiDays: 14, safeOn: '2026-11-04' },
  ],
  spray: null,
};
/** The answer of a mark as the backend sends it: Sİ-027 with its flag and the given resolution. */
const markedRow = (resolution: Row['phiResolution']) =>
  HttpResponse.json({
    data: rowDto({ id: 'we-22', docNo: 'Sİ-027', phiFlag: SEED_FLAG, phiResolution: resolution }),
  });

const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/** The journal with the default range cleared (the October seed, independent of the clock). */
async function openJournal(email = 'sahib@shoomla.az', firstDoc = 'Sİ-001') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText(firstDoc);
  return app;
}
/** The detail of a line through its PHI chip (open or resolved). */
async function openPhi(user: User, docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', {
      name: new RegExp(`^(${t('fieldWork.flags.phi')}|${t('fieldWork.flags.phiResolved')})$`),
    }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
}
async function openDetail(user: User, docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo }),
    }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
}
/** «Partiya həll edildi», the reason, «Təsdiq et». */
async function resolve(user: User, detail: HTMLElement, reason: string) {
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolve') }));
  const input = within(detail).getByLabelText(t('fieldWork.phi.resolveReason'));
  await user.clear(input);
  await user.type(input, reason);
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') }));
}
/** Sİ-027 marked resolved in the mock before the screen opens. */
function seedResolved() {
  db.workEntries = db.workEntries.map((entry) =>
    entry.id === 'we-22' && entry.phi
      ? {
          ...entry,
          phi: {
            ...entry.phi,
            resolved: {
              reason: 'analiz №12',
              byName: 'Elçin Şəfa',
              byId: 'u-owner',
              at: '2026-11-01T09:00:00.000Z',
            },
          },
        }
      : entry,
  );
}
/** Switches a seed lake off for this test (`LAKES[].archived` is the mock's switched-off lake). */
function switchOff(id: string) {
  const lake = LAKES.find((item) => item.id === id)!;
  lake.archived = true;
  onTestFinished(() => {
    delete lake.archived;
  });
}
async function openComplete(user: User, docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  return screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
}
/** Search picker: focus opens the list, a click on the option picks. */
async function pick(user: User, combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}
/** The Owner's wage step: PAYABLE with who assigned. */
async function wageStep(user: User, dialog: HTMLElement) {
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
  await pick(
    user,
    within(dialog).getByLabelText(t('fieldWork.complete.assignedBy'), { exact: false }),
    'Elşən Quliyev',
  );
}

describe('G4-1 .. G4-6 PHI mark', () => {
  test('G4-1: «Partiya həll edildi» is `POST …/phi-resolution {farmId, reason}` (no PUT); the mark names me', async () => {
    const posts = bodiesOf('POST', /\/work-entries\/we-22\/phi-resolution$/);
    const puts = recordRequests('PUT', /\/phi-resolution$/);
    const { user } = await openJournal();
    const detail = await openPhi(user, 'Sİ-027');
    await resolve(user, detail, 'analiz №12');
    expect(await screen.findByText(t('fieldWork.phi.resolved'))).toBeInTheDocument();
    expect(within(detail).getByText(/HƏLL EDİLDİ: analiz №12 \(Elçin Şəfa, /)).toBeInTheDocument();
    await waitFor(() =>
      expect(posts.map((item) => item.body)).toEqual([{ farmId: 'f1', reason: 'analiz №12' }]),
    );
    expect(new URL(posts[0]!.url).search).toBe('');
    expect(puts).toEqual([]);
  });

  test('G4-1: the backend answer without the name: me by `resolvedBy`, another user «—»', async () => {
    const at = '2026-11-02T10:00:00.000Z';
    server.use(
      http.post(`${v1}/work-entries/:id/phi-resolution`, () =>
        markedRow({ reason: 'analiz №12', resolvedBy: 'u-owner', resolvedAt: at }),
      ),
    );
    const { user } = await openJournal();
    let detail = await openPhi(user, 'Sİ-027');
    await resolve(user, detail, 'analiz №12');
    expect(
      await within(detail).findByText(/HƏLL EDİLDİ: analiz №12 \(Elçin Şəfa, 02\.11\.2026\)/),
    ).toBeInTheDocument();
    await user.click(
      within(detail).getAllByRole('button', { name: t('common.actions.close') })[0]!,
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    server.use(
      http.post(`${v1}/work-entries/:id/phi-resolution`, () =>
        markedRow({
          reason: 'analiz №13',
          resolvedBy: '00000000-0000-0000-0000-000000000099',
          resolvedAt: at,
        }),
      ),
    );
    detail = await openPhi(user, 'Sİ-027');
    await resolve(user, detail, 'analiz №13');
    expect(
      await within(detail).findByText(/HƏLL EDİLDİ: analiz №13 \(—, 02\.11\.2026\)/),
    ).toBeInTheDocument();
  });

  // Gate BG4 G-17: the reason is 5..200 (openapi `ResolvePhiRequestDTO`); a 422 for a reason of 5+ names the maximum.
  test('W-G17: the PHI reason keeps 200 characters', async () => {
    const { user } = await openJournal();
    const detail = await openPhi(user, 'Sİ-027');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolve') }));
    const input = within(detail).getByLabelText<HTMLInputElement>(t('fieldWork.phi.resolveReason'));
    fireEvent.change(input, { target: { value: 'p'.repeat(195) } });
    await user.type(input, 'q'.repeat(10));
    expect(input.value).toHaveLength(200);
  });

  test('G4-2: a reason under 5 is refused on the form, no request; a 422 on `reason` names the 200 maximum', async () => {
    const posts = bodiesOf('POST', /\/phi-resolution$/);
    const { user } = await openJournal();
    const detail = await openPhi(user, 'Sİ-027');
    await resolve(user, detail, 'abc');
    expect(within(detail).getByText(t('fieldWork.phi.reasonShort'))).toBeInTheDocument();
    expect(posts).toEqual([]);

    server.use(
      http.post(`${v1}/work-entries/:id/phi-resolution`, () =>
        errorOf(422, 'VALIDATION', 'validation', { field: 'reason' }),
      ),
    );
    const input = within(detail).getByLabelText(t('fieldWork.phi.resolveReason'));
    await user.clear(input);
    await user.type(input, 'Partiya ayrıca');
    await user.click(
      within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') }),
    );
    expect(await within(detail).findByText(t('validation.textTooLong'))).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    expect(screen.queryByText(t('fieldWork.phi.resolved'))).toBeNull();
  });

  test('G4-3: «Geri al» is `POST …/phi-reopen` with the body `{farmId}` and no query; the mark is gone', async () => {
    seedResolved();
    const reopens = bodiesOf('POST', /\/work-entries\/we-22\/phi-reopen$/);
    const deletes = recordRequests('DELETE', /\/phi-resolution$/);
    const { user } = await openJournal();
    const detail = await openPhi(user, 'Sİ-027');
    expect(within(detail).getByText(/HƏLL EDİLDİ: analiz №12/)).toBeInTheDocument();
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.undo') }));
    await user.click(
      within(
        await screen.findByRole('dialog', {
          name: t('fieldWork.phi.undoTitle', { docNo: 'Sİ-027' }),
        }),
      ).getByRole('button', { name: t('fieldWork.phi.undo') }),
    );
    expect(await screen.findByText(t('fieldWork.phi.undone'))).toBeInTheDocument();
    expect(within(detail).getByText(/satışda xəbərdarlıq verilir/)).toBeInTheDocument();
    await waitFor(() => expect(reopens.map((item) => item.body)).toEqual([{ farmId: 'f1' }]));
    expect(new URL(reopens[0]!.url).search).toBe('');
    expect(deletes).toEqual([]);
    expect(db.workEntries.find((entry) => entry.id === 'we-22')?.phi?.resolved).toBeNull();
  });

  test('G4-3, G4-4: the mock answers the backend: 409 when not marked, 422 R-30 without a flag', async () => {
    const reopen = await call('sahib@shoomla.az', 'POST', '/work-entries/we-22/phi-reopen', {
      farmId: 'f1',
    });
    expect([reopen.status, reopen.json?.error?.code]).toEqual([409, 'STALE_UPDATE']);
    const noFlag = await call('sahib@shoomla.az', 'POST', '/work-entries/we-1/phi-resolution', {
      farmId: 'f1',
      reason: 'Partiya ayrıca satıldı',
    });
    expect([noFlag.status, noFlag.json?.error?.rule]).toEqual([422, 'R-30']);
    const marked = await call('sahib@shoomla.az', 'POST', '/work-entries/we-22/phi-resolution', {
      farmId: 'f1',
      reason: 'Partiya ayrıca satıldı',
    });
    expect(marked.status).toBe(200);
    expect(marked.json?.data).toMatchObject({
      phiResolution: { reason: 'Partiya ayrıca satıldı', resolvedBy: 'u-owner' },
    });
    const again = await call('sahib@shoomla.az', 'POST', '/work-entries/we-22/phi-resolution', {
      farmId: 'f1',
      reason: 'Partiya ayrıca satıldı',
    });
    expect([again.status, again.json?.error?.code]).toEqual([409, 'STALE_UPDATE']);
  });

  test('G4-4: a 409 toasts and reads the line again; a 422 R-30 toasts (not the reason text)', async () => {
    server.use(
      http.post(`${v1}/work-entries/:id/phi-resolution`, () =>
        errorOf(409, 'STALE_UPDATE', 'status-transition'),
      ),
    );
    const reads = recordRequests('GET', '/v1/work-entries/we-22');
    const { user } = await openJournal();
    const detail = await openPhi(user, 'Sİ-027');
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    const before = reads.length;
    await resolve(user, detail, 'Partiya ayrıca satıldı');
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));

    server.use(
      http.post(`${v1}/work-entries/:id/phi-resolution`, () =>
        errorOf(422, 'VALIDATION', 'R-30', { field: 'id' }),
      ),
    );
    await user.click(
      within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') }),
    );
    expect(await screen.findByText(t('fieldWork.phi.noFlag'))).toBeInTheDocument();
    expect(within(detail).queryByText(t('fieldWork.phi.reasonShort'))).toBeNull();
  });

  test('G4-5: the Menecer marks on the mock (BR-16 extra); a real 403 toasts and changes nothing', async () => {
    const posts = bodiesOf('POST', /\/phi-resolution$/);
    let { user } = await openJournal('menecer@shoomla.az');
    let detail = await openPhi(user, 'Sİ-027');
    await resolve(user, detail, 'Partiya ayrıca satıldı');
    expect(await screen.findByText(t('fieldWork.phi.resolved'))).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    cleanup();

    // A fresh journal, the line unmarked, the backend refusing the Menecer (`rbac-matrix.ts:207`).
    db.workEntries = db.workEntries.map((entry) =>
      entry.id === 'we-22' && entry.phi
        ? { ...entry, phi: { ...entry.phi, resolved: null } }
        : entry,
    );
    server.use(
      http.post(`${v1}/work-entries/:id/phi-resolution`, () =>
        errorOf(403, 'FORBIDDEN_SCOPE', 'forbidden'),
      ),
    );
    ({ user } = await openJournal('menecer@shoomla.az'));
    detail = await openPhi(user, 'Sİ-027');
    await waitFor(() =>
      expect(within(detail).getByText(/satışda xəbərdarlıq verilir/)).toBeInTheDocument(),
    );
    await resolve(user, detail, 'Partiya ayrıca satıldı');
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeInTheDocument();
    expect(within(detail).getByText(/satışda xəbərdarlıq verilir/)).toBeInTheDocument();
    expect(posts).toHaveLength(2);
  });

  test('G4-6: a harvest flagged by 2 materials: one line per item, the reason once', async () => {
    const row = rowDto({
      phiFlag: {
        reason: 'Şirəyə gedir',
        safeOn: '2026-11-04',
        items: [
          {
            materialId: 'mat-f1-topaz',
            appliedOn: '2026-10-21',
            phiDays: 14,
            safeOn: '2026-11-04',
          },
          { materialId: 'mat-f1-bordo', appliedOn: '2026-10-20', phiDays: 7, safeOn: '2026-10-27' },
        ],
        spray: { workEntryId: 'we-dto-40', docNo: 'Sİ-540' },
        soldSales: [{ saleId: 's-1', docNo: 'SAT-001' }],
      },
    });
    server.use(
      http.get(`${v1}/work-entries`, () => HttpResponse.json({ data: [row], meta: PAGE })),
      http.get(`${v1}/work-entries/:id`, ({ params }) =>
        params.id === row.id ? HttpResponse.json({ data: detailDto(row) }) : undefined,
      ),
    );
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await findJournal();
    await screen.findByText('Sİ-541');
    const detail = await openPhi(user, 'Sİ-541');
    expect(
      await within(detail).findByText(
        t('fieldWork.phi.item', {
          name: 'Topaz 100 EC',
          sprayed: '21.10.2026',
          days: 14,
          safe: '04.11.2026',
        }),
      ),
    ).toBeInTheDocument();
    expect(
      within(detail).getByText(
        t('fieldWork.phi.item', {
          name: 'Bordo qarışığı',
          sprayed: '20.10.2026',
          days: 7,
          safe: '27.10.2026',
        }),
      ),
    ).toBeInTheDocument();
    expect(within(detail).getAllByText(/Şirəyə gedir/)).toHaveLength(1);
    expect(within(detail).queryByText(/SAT-001|Sİ-540/)).toBeNull();
  });
});

// G4-7 and the lakes rows flipped in FX2 (owner Q538 b, Q587 a, Q30 b; backend cdf4568): `PUT …/water` is in the
// contract with `waterHoursMilli` / `waterLakeId`, the fact goes inside the completion, the options are `GET /v1/lakes`.
describe('G4-7 water fact (backend `PUT …/water`, Q30 b)', () => {
  test('G4-7: the detail write is no drift any more; a 404 toasts and leaves the detail unchanged', async () => {
    expect(
      contractDrift.find((entry) => entry.op === 'PUT /v1/work-entries/{id}/water'),
    ).toBeUndefined();
    const puts = bodiesOf('PUT', /\/work-entries\/we-13\/water$/);
    server.use(
      http.put(`${v1}/work-entries/:id/water`, () => errorOf(404, 'NOT_FOUND', 'not-found')),
    );
    const { user } = await openJournal();
    const detail = await openDetail(user, 'Sİ-018');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
    const lake = within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') });
    await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
    await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '3');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('common.errors.notFound'))).toBeInTheDocument();
    await waitFor(() =>
      expect(puts.map((item) => item.body)).toEqual([
        { farmId: 'f1', waterLakeId: 'lake-f1-1', waterHoursMilli: 3_000 },
      ]),
    );
    expect(within(detail).getByText(/Su yazılmayıb/)).toBeInTheDocument();
    expect(db.workEntries.find((entry) => entry.id === 'we-13')?.water).toBeNull();
  });

  test('G4-7: the Operator writes no fact through `PUT …/water`, a first one included (Q30 b)', async () => {
    const response = await call('operator@shoomla.az', 'PUT', '/work-entries/we-13/water', {
      farmId: 'f1',
      waterLakeId: 'lake-f1-1',
      waterHoursMilli: 3_000,
    });
    expect([response.status, response.json?.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    expect(db.workEntries.find((entry) => entry.id === 'we-13')?.water).toBeNull();
  });

  test('G4-7: the Sahib completes with the fact, the Menecer corrects it only with a reason', async () => {
    const completed = await call('sahib@shoomla.az', 'POST', '/work-entries/we-11/complete', {
      farmId: 'f1',
      actualMilli: 10_000,
      attendeeIds: [],
      wageStatus: 'PAYABLE',
      assignedById: 'emp-f1-1',
      waterHoursMilli: 4_000,
      waterLakeId: null,
    });
    expect([completed.status, completed.json?.error]).toEqual([200, undefined]);
    const noReason = await call('menecer@shoomla.az', 'PUT', '/work-entries/we-11/water', {
      farmId: 'f1',
      waterLakeId: 'lake-f1-1',
      waterHoursMilli: 5_000,
    });
    expect([noReason.status, noReason.json?.error?.rule]).toEqual([422, '3.6.5-water-reason']);
    const corrected = await call('menecer@shoomla.az', 'PUT', '/work-entries/we-11/water', {
      farmId: 'f1',
      waterLakeId: 'lake-f1-1',
      waterHoursMilli: 5_000,
      reason: 'Saat səhv yazılıb',
    });
    expect(corrected.status).toBe(200);
    expect(db.workEntries.find((entry) => entry.id === 'we-11')?.water).toMatchObject({
      lakeId: 'lake-f1-1',
      hoursMilli: 5_000,
    });
  });

  test('G4-7: a WATER completion without the fact is refused (3.6.5-water); another line refuses the keys', async () => {
    const noWater = await call('sahib@shoomla.az', 'POST', '/work-entries/we-11/complete', {
      farmId: 'f1',
      actualMilli: 10_000,
      attendeeIds: [],
      wageStatus: 'PAYABLE',
      assignedById: 'emp-f1-1',
      waterHoursMilli: 4_000,
    });
    expect([noWater.status, noWater.json?.error?.rule, noWater.json?.error?.details]).toEqual([
      422,
      '3.6.5-water',
      { field: 'waterLakeId' },
    ]);
  });
});

describe('lakes: the archived lake and the failed lake read (owner Q587 a)', () => {
  test('`GET /lakes?active=true` leaves out an archived lake; a line naming it still shows its name', async () => {
    switchOff('lake-f1-1');
    const options = await call('operator@shoomla.az', 'GET', '/lakes?farmId=f1&active=true');
    expect(options.status).toBe(200);
    expect((options.json?.data ?? []).map((item) => item.name)).toEqual(['Göl №2']);

    const { user } = await openJournal();
    expect(
      await within(rowOf('Sİ-017')).findByText(
        t('fieldWork.water.line', { lake: 'Göl №1', hours: '4' }),
      ),
    ).toBeInTheDocument();
    const detail = await openDetail(user, 'Sİ-017');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.correct') }));
    const lake = within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') });
    await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
    expect(
      within(lake)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      t('fieldWork.water.lakeUnavailable', { name: 'Göl №1' }),
      'Göl №2',
      t('fieldWork.water.noLake'),
    ]);
  });

  test('Q587 a: a failed lake read holds «Tamamla»; nothing is sent', async () => {
    server.use(http.get(`${v1}/lakes`, () => errorOf(404, 'NOT_FOUND', 'not-found')));
    const completes = bodiesOf('POST', /\/work-entries\/we-11\/complete$/);
    const waters = recordRequests('PUT', /\/water$/);
    const { user } = await openJournal();
    const dialog = await openComplete(user, 'Sİ-016');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      t('common.states.errorTitle'),
    );
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }),
      '4',
    );
    await wageStep(user, dialog);
    const submit = within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') });
    expect(submit).toBeDisabled();
    expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.PENDING'))).toBeInTheDocument();
    expect(completes).toEqual([]);
    expect(waters).toEqual([]);
  });
});

describe('G4-8, G4-9 cancel', () => {
  test('G4-8: `POST …/cancel {farmId, reason}` → CANCELLED; 422 3.6.5-fuel names the YN- numbers', async () => {
    const cancels = bodiesOf('POST', /\/cancel$/);
    const { user } = await openJournal();
    const cancel = async (docNo: string) => {
      await user.click(
        within(rowOf(docNo)).getByRole('button', {
          name: t('fieldWork.journal.cancelEntry', { docNo }),
        }),
      );
      const dialog = await screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
      await user.type(
        within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false }),
        'səhv plan',
      );
      await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
      return dialog;
    };
    await cancel('Sİ-011');
    await waitFor(() =>
      expect(
        within(rowOf('Sİ-011')).getByText(t('fieldWork.status.CANCELLED')),
      ).toBeInTheDocument(),
    );
    expect(cancels.map((item) => item.body)).toEqual([{ farmId: 'f1', reason: 'səhv plan' }]);

    server.use(
      http.post(`${v1}/work-entries/:id/cancel`, () =>
        errorOf(422, 'VALIDATION', '3.6.5-fuel', { fuelDocNos: ['YN-004'] }),
      ),
    );
    await cancel('Sİ-016');
    expect(
      await screen.findByText(t('fieldWork.cancel.fuelLinked', { docs: 'YN-004' })),
    ).toBeInTheDocument();
  });

  test('G4-9: the Operator cancels on the mock (BR-17 extra); a real 403 toasts, the line stays pending', async () => {
    const { user } = await openJournal('operator@shoomla.az');
    const cancel = async (docNo: string) => {
      await user.click(
        within(rowOf(docNo)).getByRole('button', {
          name: t('fieldWork.journal.cancelEntry', { docNo }),
        }),
      );
      const dialog = await screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
      await user.type(
        within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false }),
        'səhv plan',
      );
      await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
    };
    await cancel('Sİ-011');
    await waitFor(() =>
      expect(
        within(rowOf('Sİ-011')).getByText(t('fieldWork.status.CANCELLED')),
      ).toBeInTheDocument(),
    );
    server.use(
      http.post(`${v1}/work-entries/:id/cancel`, () =>
        errorOf(403, 'FORBIDDEN_SCOPE', 'forbidden'),
      ),
    );
    await cancel('Sİ-016');
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeInTheDocument();
    expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.PENDING'))).toBeInTheDocument();
  });
});

describe('G4-10, G4-11 machinery options', () => {
  async function openPlan() {
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.fieldWork);
    await findJournal();
    await app.user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    const machine = await within(drawer).findByLabelText(t('fieldWork.machine.machine'), {
      exact: false,
    });
    return { ...app, drawer, machine };
  }
  const labels = (select: HTMLElement) =>
    within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);

  test('G4-10: the machines are read paged with the machine types; the type label by `systemKey`', async () => {
    const machines = recordRequests('GET', '/v1/machines/options');
    const types = recordRequests('GET', '/v1/machine-types');
    const { machine, drawer } = await openPlan();
    expect(labels(machine)).toContain('Belarus MTZ-82 (Traktor)');
    expect(
      labels(within(drawer).getByLabelText(t('fieldWork.machine.implement'), { exact: false })),
    ).toContain('Çiləyici (Çiləyici)');
    for (const url of [machines[0], types[0]]) {
      expect(url).toBeDefined();
      expect(Object.fromEntries(new URL(url!).searchParams)).toEqual({
        farmId: 'f1',
        page: '1',
        limit: '100',
      });
    }
  });

  test('G4-10: exact DTOs: class from `machineClass`, a user type by its name, the card driver by `driverId`', async () => {
    server.use(
      http.get(`${v1}/machines/options`, () =>
        HttpResponse.json({
          data: [
            {
              id: 'mc-dto-1',
              name: 'Mini',
              machineClass: 'SELF_PROPELLED',
              typeId: 'mt-dto-own',
              driverId: 'emp-f1-3',
            },
            {
              id: 'mc-dto-2',
              name: 'MTZ',
              machineClass: 'SELF_PROPELLED',
              typeId: 'mt-dto-tractor',
              driverId: null,
            },
          ],
          meta: { ...PAGE, total: 2 },
        }),
      ),
      http.get(`${v1}/machine-types`, () =>
        HttpResponse.json({
          data: [
            {
              id: 'mt-dto-own',
              createdAt: '2026-09-01T08:00:00.000Z',
              updatedAt: '2026-09-01T08:00:00.000Z',
              farmId: 'f1',
              systemKey: null,
              machineClass: 'SELF_PROPELLED',
              name: 'Mini traktor',
            },
            {
              id: 'mt-dto-tractor',
              createdAt: '2026-09-01T08:00:00.000Z',
              updatedAt: '2026-09-01T08:00:00.000Z',
              farmId: 'f1',
              systemKey: 'TRACTOR',
              machineClass: 'SELF_PROPELLED',
              name: 'Tractor',
            },
          ],
          meta: { ...PAGE, total: 2 },
        }),
      ),
    );
    const { machine, drawer, user } = await openPlan();
    expect(labels(machine)).toEqual(
      expect.arrayContaining(['Mini (Mini traktor)', 'MTZ (Traktor)']),
    );
    await user.selectOptions(machine, 'mc-dto-1');
    expect(
      within(drawer).getByLabelText(t('fieldWork.machine.driver'), { exact: false }),
    ).toHaveValue('emp-f1-3');
  });

  test('G4-11: the fuel tanks are read paged; the balance from `leftMilli`', async () => {
    const tanks = recordRequests('GET', '/v1/fuel-tanks/options');
    const { user } = await openJournal();
    let dialog = await openComplete(user, 'Sİ-011');
    expect(await within(dialog).findByText(/^Əsas çən · qalıq 500 L/)).toBeInTheDocument();
    expect(Object.fromEntries(new URL(tanks[0]!).searchParams)).toEqual({
      farmId: 'f1',
      page: '1',
      limit: '100',
    });
    cleanup();

    server.use(
      http.get(`${v1}/fuel-tanks/options`, () =>
        HttpResponse.json({
          data: [{ id: 'tk-dto-1', name: 'Sınaq çəni', leftMilli: 100_000 }],
          meta: PAGE,
        }),
      ),
    );
    const reopened = await openJournal();
    dialog = await openComplete(reopened.user, 'Sİ-011');
    expect(await within(dialog).findByText(/^Sınaq çəni · qalıq 100 L/)).toBeInTheDocument();
  });
});

describe('G4-12 .. G4-16 import, rights, drift', () => {
  test('G4-12: the journal import stays called (`pending` BR-49); a 404 dry run shows the error, nothing written', async () => {
    expect(
      contractDrift.find((entry) => entry.op === 'POST /v1/imports/work-entries'),
    ).toMatchObject({ kind: 'route', slice: 'pending' });
    server.use(
      http.post(`${v1}/imports/work-entries`, () => errorOf(404, 'NOT_FOUND', 'not-found')),
    );
    const imports = recordRequests('POST', '/v1/imports/work-entries');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await user.click(await screen.findByRole('button', { name: 'İmport' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByRole<HTMLTextAreaElement>('textbox'), {
      target: { value: 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd\n20.08.2026;Budama' },
    });
    expect(
      await within(dialog).findByText(t('common.errors.notFound'), { exact: false }),
    ).toBeInTheDocument();
    expect(imports.length).toBeGreaterThan(0);
    expect(db.workEntries.some((entry) => entry.imported)).toBe(false);
  });

  test('G4-13: the Aqronom reads the journal and a detail on the mock without money; a real 403 is the error state', async () => {
    const { user } = await openJournal('aqronom@shoomla.az');
    expect(within(rowOf('Sİ-010')).queryByText(/₼/)).toBeNull();
    const detail = await openDetail(user, 'Sİ-010');
    expect(within(detail).queryByText(/67,50/)).toBeNull();
    await user.click(
      within(detail).getAllByRole('button', { name: t('common.actions.close') })[0]!,
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    server.use(http.get(`${v1}/work-entries`, () => errorOf(403, 'FORBIDDEN_SCOPE', 'forbidden')));
    cleanup();
    signInAs('aqronom@shoomla.az');
    renderApp(MODULE_PATHS.fieldWork);
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('alert')
          .some((item) => item.textContent.includes(t('common.states.errorTitle'))),
      ).toBe(true),
    );
  });

  test('G4-14: the Viewer reads the journal and a detail with no write control; the Accountant has no module', async () => {
    const { user } = await openJournal('baxis@shoomla.az');
    expect(screen.queryByRole('button', { name: t('fieldWork.add') })).toBeNull();
    expect(
      within(rowOf('Sİ-011')).queryByRole('button', { name: t('fieldWork.journal.complete') }),
    ).toBeNull();
    expect(
      within(rowOf('Sİ-011')).queryByRole('button', {
        name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
      }),
    ).toBeNull();
    let detail = await openPhi(user, 'Sİ-027');
    expect(within(detail).queryByRole('button', { name: t('fieldWork.phi.resolve') })).toBeNull();
    await user.click(
      within(detail).getAllByRole('button', { name: t('common.actions.close') })[0]!,
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    detail = await openDetail(user, 'Sİ-018');
    expect(within(detail).getByText(/Su yazılmayıb/)).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: t('fieldWork.water.write') })).toBeNull();
  });

  test('G4-14: the Accountant has no «Sahə işləri» at the default level (owner levels, P:7871)', async () => {
    signInAs('muhasib@shoomla.az');
    const { router } = renderApp(MODULE_PATHS.fieldWork);
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.fieldWork));
    expect(within(nav).queryByRole('link', { name: t('shell.nav.fieldWork') })).toBeNull();
  });

  test('G4-15: a mock refusal for a role is 403 FORBIDDEN_SCOPE', async () => {
    const cancel = await call('baxis@shoomla.az', 'POST', '/work-entries/we-22/cancel', {
      farmId: 'f1',
      reason: 'səhv plan',
    });
    expect([cancel.status, cancel.json?.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    const mark = await call('operator@shoomla.az', 'POST', '/work-entries/we-22/phi-resolution', {
      farmId: 'f1',
      reason: 'Partiya ayrıca satıldı',
    });
    expect([mark.status, mark.json?.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });

  test('G4-16: after BW8g4 (and BW8g5, the attendance days `status`) no BW8g entry is left; import `pending`, water in the contract (FX2)', () => {
    expect(
      contractDrift
        .filter((entry) => entry.slice === 'BW8g')
        .map((entry) => `${entry.op} ${entry.key ?? ''}`.trim()),
    ).toEqual([]);
    expect(
      contractDrift.filter(
        (entry) => entry.op.includes('phi-resolution') || entry.op.includes('phi-reopen'),
      ),
    ).toEqual([]);
    expect(contractDrift.find((entry) => entry.op === 'POST /v1/imports/work-entries')?.slice).toBe(
      'pending',
    );
    // FX2: `PUT …/water` is in the backend contract (cdf4568) with the keys the app sends.
    expect(
      contractDrift.find((entry) => entry.op === 'PUT /v1/work-entries/{id}/water'),
    ).toBeUndefined();
  });
});
