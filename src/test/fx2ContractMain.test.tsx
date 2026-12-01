// Fix slice FX2 (docs/inventory/drafts/fx2-contract-main.md, rows FX2-1 .. FX2-26): the frontend follows the backend
// contract of `main` `cdf4568`. The water fact goes inside the completion (`waterHoursMilli`, `waterLakeId` key always
// sent, owner Q538 b); a failed lake read holds «Tamamla» (owner Q587 a); `PUT …/water` stays the Sahib / Menecer
// correction (Q30 b) with the backend's key names; rows carry the flat water keys and the lake name is joined from
// `GET /v1/lakes`; tenure money is hidden from a role without the finance read; «Bu sezon su» is the irrigation read;
// users carry `customRoleId`.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { LAKES, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type Body = Record<string, unknown>;
type User = ReturnType<typeof renderApp>['user'];

/** Every body of this method whose path matches, from now to the end of the test (in send order). */
function bodiesOf(method: string, path: RegExp) {
  const seen: Body[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    void request
      .clone()
      .json()
      .then((body: Body) => seen.push(body))
      .catch(() => undefined);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const errorOf = (status: number, code: string, rule: string | undefined, details: Body = {}) =>
  HttpResponse.json(
    { error: { code, message: rule ?? code, requestId: 'r', ...(rule ? { rule } : {}), details } },
    { status },
  );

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
    data?: unknown;
    error?: { code?: string; rule?: string; details?: Body };
  } | null;
  return { status: response.status, data: json?.data, error: json?.error };
}

const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/** The journal with the default range cleared (the October seed, independent of the clock). */
async function openJournal(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}
async function openComplete(user: User, docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  return screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
}
async function openDetail(user: User, docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo }),
    }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
}
/** Search picker: focus opens the list, a click on the option picks. */
async function pick(user: User, combobox: HTMLElement, option: string) {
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
const hoursOf = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false });
const lakeOf = (dialog: HTMLElement) =>
  within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') });
const submitOf = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') });

/** Sİ-016 (irrigation on f1k1, pending) filled: fact 10, the given hours, the wage step; the lake default loaded. */
async function fillIrrigation(user: User, hours: string) {
  const dialog = await openComplete(user, 'Sİ-016');
  await waitFor(() => expect(lakeOf(dialog)).toHaveValue('lake-f1-1'));
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await user.type(hoursOf(dialog), hours);
  await wageStep(user, dialog);
  return dialog;
}
/** Switches a seed lake off for this test (`LAKES[].archived` is the mock's switched-off lake). */
function switchOff(id: string) {
  const lake = LAKES.find((item) => item.id === id)!;
  lake.archived = true;
  onTestFinished(() => {
    delete lake.archived;
  });
}

describe('FX2-1 .. FX2-9 water inside the completion (owner Q538 b, Q587 a)', () => {
  test('FX2-1: a WATER line sends `waterHoursMilli` and `waterLakeId` in the completion; no `PUT …/water`', async () => {
    const completes = bodiesOf('POST', /\/work-entries\/we-11\/complete$/);
    const waters = recordRequests('PUT', /\/water$/);
    const { user } = await openJournal();
    const dialog = await fillIrrigation(user, '4');
    await user.click(submitOf(dialog));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(completes).toHaveLength(1);
    expect(completes[0]).toMatchObject({ waterHoursMilli: 4_000, waterLakeId: 'lake-f1-1' });
    expect(waters).toEqual([]);
    expect(
      await within(rowOf('Sİ-016')).findByText(
        t('fieldWork.water.line', { lake: 'Göl №1', hours: '4' }),
      ),
    ).toBeInTheDocument();
  });

  test('FX2-2: «Göl yoxdur» sends the key `waterLakeId: null`', async () => {
    const completes = bodiesOf('POST', /\/work-entries\/we-11\/complete$/);
    const { user } = await openJournal();
    const dialog = await fillIrrigation(user, '4');
    await user.selectOptions(lakeOf(dialog), 'none');
    await user.click(submitOf(dialog));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(completes[0]).toHaveProperty('waterLakeId', null);
    expect(completes[0]).toHaveProperty('waterHoursMilli', 4_000);
    expect(
      await within(rowOf('Sİ-016')).findByText(t('fieldWork.water.lineNoLake', { hours: '4' })),
    ).toBeInTheDocument();
  });

  test('FX2-3 (Q587 a): a failed lake read shows the error and the retry, holds «Tamamla»; the retry opens it', async () => {
    let isDown = true;
    server.use(
      http.get(`${v1}/lakes`, () => (isDown ? errorOf(500, 'INTERNAL', undefined) : undefined)),
    );
    const completes = bodiesOf('POST', /\/work-entries\/we-11\/complete$/);
    const { user } = await openJournal();
    const dialog = await openComplete(user, 'Sİ-016');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      t('common.states.errorTitle'),
    );
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
    await user.type(hoursOf(dialog), '4');
    await wageStep(user, dialog);
    expect(submitOf(dialog)).toBeDisabled();
    isDown = false;
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.retry') }));
    await waitFor(() => expect(lakeOf(dialog)).toHaveValue('lake-f1-1'));
    expect(within(dialog).getByLabelText(t('fieldWork.complete.actual'))).toHaveValue('10');
    expect(hoursOf(dialog)).toHaveValue('4');
    expect(submitOf(dialog)).toBeEnabled();
    await user.click(submitOf(dialog));
    await waitFor(() => expect(completes).toHaveLength(1));
    expect(completes[0]).toMatchObject({ waterHoursMilli: 4_000, waterLakeId: 'lake-f1-1' });
  });

  test('FX2-4: 0 hours asks for the hours, nothing is sent', async () => {
    const completes = bodiesOf('POST', /\/complete$/);
    const { user } = await openJournal();
    const dialog = await fillIrrigation(user, '0');
    await user.click(submitOf(dialog));
    expect(await within(dialog).findByText(t('fieldWork.water.hoursMissing'))).toBeInTheDocument();
    expect(completes).toEqual([]);
  });

  test('FX2-5: 24 hours go out as 24000', async () => {
    const completes = bodiesOf('POST', /\/work-entries\/we-11\/complete$/);
    const { user } = await openJournal();
    const dialog = await fillIrrigation(user, '24');
    await user.click(submitOf(dialog));
    await waitFor(() => expect(completes).toHaveLength(1));
    expect(completes[0]).toMatchObject({ waterHoursMilli: 24_000 });
  });

  test('FX2-6: 24,5 hours are refused on the field before sending', async () => {
    const completes = bodiesOf('POST', /\/complete$/);
    const { user } = await openJournal();
    const dialog = await fillIrrigation(user, '24,5');
    await user.click(submitOf(dialog));
    expect(await within(dialog).findByText(t('fieldWork.water.hoursMax'))).toBeInTheDocument();
    expect(completes).toEqual([]);
  });

  test('FX2-7: a line outside the WATER group sends no water key and reads no lake options', async () => {
    const completes = bodiesOf('POST', /\/complete$/);
    const options = recordRequests('GET', /\/v1\/lakes/);
    const { user } = await openJournal();
    const dialog = await openComplete(user, 'Sİ-011');
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
    await wageStep(user, dialog);
    await user.click(submitOf(dialog));
    await waitFor(() => expect(completes).toHaveLength(1));
    expect(completes[0]).not.toHaveProperty('waterHoursMilli');
    expect(completes[0]).not.toHaveProperty('waterLakeId');
    // The journal names the lakes of its water lines (no `active`); the options of a form are `active=true`.
    expect(options.filter((url) => url.includes('active=true'))).toEqual([]);
  });

  test('FX2-8: 422 3.6.5-water on the hours and 3.10.5-fk on the lake land in the water block', async () => {
    let answer = errorOf(422, 'VALIDATION', '3.6.5-water', { field: 'waterHoursMilli' });
    server.use(http.post(`${v1}/work-entries/:id/complete`, () => answer));
    const { user } = await openJournal();
    const dialog = await fillIrrigation(user, '4');
    await user.click(submitOf(dialog));
    expect(await within(dialog).findByText(t('fieldWork.water.hoursMissing'))).toBeInTheDocument();
    answer = errorOf(422, 'VALIDATION', '3.10.5-fk', { field: 'waterLakeId' });
    await user.click(submitOf(dialog));
    expect(await within(dialog).findByText(t('fieldWork.water.rejected'))).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  test('FX2-9: the options are `GET /v1/lakes?farmId&active=true`, open to the Operator; no `/lakes/options`', async () => {
    const reads = recordRequests('GET', /\/v1\/lakes/);
    const { user } = await openJournal();
    const dialog = await openComplete(user, 'Sİ-016');
    await waitFor(() => expect(lakeOf(dialog)).toHaveValue('lake-f1-1'));
    const asked = reads.map((url) => new URL(url));
    expect(asked.some((url) => url.pathname.endsWith('/lakes/options'))).toBe(false);
    expect(
      asked.some(
        (url) =>
          url.pathname.endsWith('/v1/lakes') &&
          url.searchParams.get('farmId') === 'f1' &&
          url.searchParams.get('active') === 'true',
      ),
    ).toBe(true);
    const operator = await call('operator@shoomla.az', 'GET', '/lakes?farmId=f1&active=true');
    expect(operator.status).toBe(200);
  });
});

describe('FX2-10 .. FX2-14 the detail correction `PUT …/water` (Q30 b)', () => {
  test('FX2-10: the Sahib corrects Sİ-017 with a reason: the backend keys', async () => {
    const puts = bodiesOf('PUT', /\/work-entries\/we-12\/water$/);
    const { user } = await openJournal();
    const detail = await openDetail(user, 'Sİ-017');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.correct') }));
    const hours = within(detail).getByLabelText(t('fieldWork.water.hours'));
    await user.clear(hours);
    await user.type(hours, '5');
    await user.type(
      within(detail).getByLabelText(t('fieldWork.water.reason')),
      'Saat səhv yazılıb',
    );
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('fieldWork.water.saved'))).toBeInTheDocument();
    expect(puts).toEqual([
      {
        farmId: 'f1',
        waterHoursMilli: 5_000,
        waterLakeId: 'lake-f1-1',
        reason: 'Saat səhv yazılıb',
      },
    ]);
    expect(
      await within(detail).findByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '5' })),
    ).toBeInTheDocument();
  });

  test('FX2-11: a first fact on a line without hours goes without a reason', async () => {
    const puts = bodiesOf('PUT', /\/work-entries\/we-13\/water$/);
    const { user } = await openJournal();
    const detail = await openDetail(user, 'Sİ-018');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
    await waitFor(() =>
      expect(within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') })).toHaveValue(
        'lake-f1-1',
      ),
    );
    await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '3');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('fieldWork.water.saved'))).toBeInTheDocument();
    expect(puts).toEqual([{ farmId: 'f1', waterHoursMilli: 3_000, waterLakeId: 'lake-f1-1' }]);
  });

  test('FX2-12: the Menecer corrects through the API with the backend keys; the Operator has no button', async () => {
    const corrected = await call('menecer@shoomla.az', 'PUT', '/work-entries/we-12/water', {
      farmId: 'f1',
      waterHoursMilli: 5_000,
      waterLakeId: 'lake-f1-2',
      reason: 'Göl səhv seçilib',
    });
    expect(corrected.status).toBe(200);
    expect(corrected.data).toMatchObject({ waterHoursMilli: 5_000, waterLakeId: 'lake-f1-2' });
    const { user } = await openJournal('operator@shoomla.az');
    const detail = await openDetail(user, 'Sİ-017');
    expect(
      within(detail).getByText(t('fieldWork.water.line', { lake: 'Göl №2', hours: '5' })),
    ).toBeInTheDocument();
    expect(
      within(detail).queryByRole('button', { name: t('fieldWork.water.correct') }),
    ).not.toBeInTheDocument();
  });

  test('FX2-13: the mock refuses a correction without a reason (3.6.5-water-reason); 409 and 423 toast', async () => {
    const noReason = await call('sahib@shoomla.az', 'PUT', '/work-entries/we-12/water', {
      farmId: 'f1',
      waterHoursMilli: 5_000,
      waterLakeId: 'lake-f1-1',
    });
    expect([noReason.status, noReason.error?.rule, noReason.error?.details]).toEqual([
      422,
      '3.6.5-water-reason',
      { field: 'reason' },
    ]);
    let answer = errorOf(409, 'STALE_UPDATE', 'status-transition');
    server.use(http.put(`${v1}/work-entries/:id/water`, () => answer));
    const { user } = await openJournal();
    const detail = await openDetail(user, 'Sİ-017');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.correct') }));
    await user.type(within(detail).getByLabelText(t('fieldWork.water.reason')), 'Saat səhv');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    answer = errorOf(423, 'LOCKED', 'R-52');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('common.errors.locked'))).toBeInTheDocument();
  });

  test('FX2-14: 25 hours in the correction are refused on the field, nothing is sent', async () => {
    const puts = bodiesOf('PUT', /\/water$/);
    const { user } = await openJournal();
    const detail = await openDetail(user, 'Sİ-018');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
    await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '25');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    expect(await within(detail).findByText(t('fieldWork.water.hoursMax'))).toBeInTheDocument();
    expect(puts).toEqual([]);
  });
});

describe('FX2-15 .. FX2-18 the reads', () => {
  test('FX2-15, FX2-17: rows carry the flat keys and no `water`; the journal joins the lake name', async () => {
    const list = await call('sahib@shoomla.az', 'GET', '/work-entries?farmId=f1&page=1&limit=100');
    const rows = list.data as Body[];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row).not.toHaveProperty('water');
      expect(row).toHaveProperty('waterHoursMilli');
      expect(row).toHaveProperty('waterLakeId');
    }
    expect(rows.find((row) => row.id === 'we-12')).toMatchObject({
      waterHoursMilli: 4_000,
      waterLakeId: 'lake-f1-1',
    });
    await openJournal();
    expect(
      within(rowOf('Sİ-017')).getByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '4' })),
    ).toBeInTheDocument();
    expect(within(rowOf('Sİ-018')).getByText(t('fieldWork.water.missing'))).toBeInTheDocument();
  });

  test('FX2-15: another lake and hours on the row: the name joined by `waterLakeId`; a null lake «göl yoxdur»', async () => {
    db.workEntries = db.workEntries.map((entry) =>
      entry.id === 'we-12'
        ? { ...entry, water: { lakeId: 'lake-f1-2', hoursMilli: 2_500 } }
        : entry.id === 'we-13'
          ? { ...entry, water: { lakeId: null, hoursMilli: 1_000 } }
          : entry,
    );
    await openJournal();
    expect(
      await within(rowOf('Sİ-017')).findByText(
        t('fieldWork.water.line', { lake: 'Göl №2', hours: '2,50' }),
      ),
    ).toBeInTheDocument();
    expect(
      within(rowOf('Sİ-018')).getByText(t('fieldWork.water.lineNoLake', { hours: '1' })),
    ).toBeInTheDocument();
  });

  test('FX2-16: an archived lake is still named on its line, and kept by the correction', async () => {
    switchOff('lake-f1-1');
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

  test('FX2-18: lake rows carry the six W12 keys', async () => {
    const answer = await call('sahib@shoomla.az', 'GET', '/lakes?farmId=f1');
    const rows = answer.data as Body[];
    expect(rows.length).toBe(2);
    for (const row of rows)
      for (const key of [
        'volumeMilli',
        'dimensions',
        'note',
        'archiveReason',
        'archivedAt',
        'archivedById',
      ])
        expect(row).toHaveProperty(key);
  });
});

describe('FX2-19 .. FX2-23 land: tenure money and «Bu sezon su»', () => {
  const openParcel = (parcelId: string, login: string) => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(login);
    return renderApp(ROUTES.parcel(parcelId));
  };
  const cell = async (label: string) => {
    const term = await screen.findByText(label, { selector: 'dt' });
    return term.nextElementSibling as HTMLElement;
  };
  const LEASE = 'İcarə şərtləri';
  const SEASON = 'Bu sezon su';

  test('FX2-19, FX2-21: the Aqronom gets no fee keys and reads no lease schedule; the cell keeps the dates', async () => {
    const tenure = await call('aqronom@shoomla.az', 'GET', '/parcels/f1k2/tenure?farmId=f1');
    expect(tenure.status).toBe(200);
    expect(tenure.data).not.toHaveProperty('leaseFee');
    expect(tenure.data).not.toHaveProperty('leasePay');
    const schedule = await call(
      'aqronom@shoomla.az',
      'GET',
      '/parcels/f1k2/lease-schedule?farmId=f1',
    );
    expect([schedule.status, schedule.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    const reads = recordRequests('GET', /\/lease-schedule$/);
    openParcel('f1k2', 'aqronom@shoomla.az');
    await waitFor(async () =>
      expect(await cell(LEASE)).toHaveTextContent(/^müqavilə: 1 Mart 2021 → 1 Mart 2031$/),
    );
    expect(reads).toEqual([]);
  });

  test('FX2-20: the Sahib still reads the fee, the annual sum and the pay schedule', async () => {
    openParcel('f1k2', 'sahib@shoomla.az');
    await waitFor(async () =>
      expect(await cell(LEASE)).toHaveTextContent(
        /^120 ₼\/ha\/il · illik ≈ 475 ₼ \(sistem 3,96 ha\) · İllik · müqavilə: /,
      ),
    );
  });

  test('FX2-22: «Bu sezon su» is the irrigation read; zero irrigations hide the cell', async () => {
    let answer: { seasonStartOn: string | null; count: number; hoursMilli: number } = {
      seasonStartOn: '2026-03-01',
      count: 2,
      hoursMilli: 6_500,
    };
    const reads = recordRequests('GET', /\/v1\/irrigation\/parcels\/f1k2\/season-water$/);
    server.use(
      http.get(`${v1}/irrigation/parcels/:parcelId/season-water`, () =>
        HttpResponse.json({ data: answer, meta: { requestId: 'r' } }),
      ),
    );
    openParcel('f1k2', 'sahib@shoomla.az');
    await waitFor(async () =>
      expect(await cell(SEASON)).toHaveTextContent('6,5 saat2 suvarma · sezon 01.03.2026-dən'),
    );
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('f1');
    cleanup();
    answer = { seasonStartOn: null, count: 0, hoursMilli: 0 };
    openParcel('f1k2', 'muhasib@shoomla.az');
    await screen.findByText('Ölçü', { selector: 'dt' });
    await waitFor(() => expect(reads.length).toBeGreaterThan(1));
    expect(screen.queryByText(SEASON, { selector: 'dt' })).not.toBeInTheDocument();
  });

  test('FX2-22: the mock serves the season water from the completed water lines; the parcel read has no `seasonWater`', async () => {
    const season = await call(
      'aqronom@shoomla.az',
      'GET',
      '/irrigation/parcels/f1k2/season-water?farmId=f1',
    );
    expect(season.status).toBe(200);
    expect(season.data).toEqual({ seasonStartOn: '2026-01-01', count: 1, hoursMilli: 4_000 });
    const parcel = await call('sahib@shoomla.az', 'GET', '/parcels/f1k2?farmId=f1');
    expect(parcel.data).not.toHaveProperty('seasonWater');
  });
});

describe('FX2-24, FX2-25 users: `customRoleId`', () => {
  // FX3a: the answer is the role's row (`RoleResponseDTO`); the created role is its `customRole`.
  const createRole = async (name: string) =>
    (
      (
        await call('sahib@shoomla.az', 'POST', '/custom-roles', {
          clientUuid: crypto.randomUUID(),
          name,
        })
      ).data as { customRole: { id: string; name: string } }
    ).customRole;

  test('FX2-24: the users read carries `role` = a system role and `customRoleId`', async () => {
    const role = await createRole('FX2 Rol');
    const list = await call('sahib@shoomla.az', 'GET', '/users?page=1&limit=100');
    const nigar = (list.data as Body[]).find((row) => row.name === 'Nigar Həsənova')!;
    const patched = await call('sahib@shoomla.az', 'PATCH', `/users/${String(nigar.id)}`, {
      updatedAt: nigar.updatedAt,
      role: 'VIEWER',
      customRoleId: role.id,
    });
    expect(patched.status).toBe(200);
    expect(patched.data).toMatchObject({ role: 'VIEWER', customRoleId: role.id });
    const others = (list.data as Body[]).filter((row) => row.name !== 'Nigar Həsənova');
    for (const row of others) expect(row).toHaveProperty('customRoleId', null);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.registryTab('users'));
    const users = await screen.findByRole('table', { name: 'İstifadəçilər' });
    const row = (await within(users).findByText('Nigar Həsənova')).closest('tr')!;
    expect(await within(row).findByText('FX2 Rol')).toBeInTheDocument();
  });

  test('FX2-25: a created role goes out as its base `role` + `customRoleId`', async () => {
    const role = await createRole('FX2 Rol');
    const bodies = bodiesOf('POST', /\/v1\/users$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('users'));
    await user.click(await screen.findByRole('button', { name: 'Yeni istifadəçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'FX2 Nəfər');
    await user.type(within(dialog).getByLabelText(/^E-poçt/), 'fx2.nefer@shoomla.az');
    // No orchard on open (BG1b G-19, Q354 b).
    await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
    await user.selectOptions(within(dialog).getByLabelText(/^Rol/), role.id);
    await user.click(within(dialog).getByRole('button', { name: 'Əlavə et' }));
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ role: 'VIEWER', customRoleId: role.id });
    const users = await screen.findByRole('table', { name: 'İstifadəçilər' });
    const row = (await within(users).findByText('FX2 Nəfər')).closest('tr')!;
    expect(await within(row).findByText('FX2 Rol')).toBeInTheDocument();
  });
});

test('FX2-26: the drift the new contract satisfies is gone', () => {
  const ops = contractDrift.map((entry) => entry.op);
  for (const op of [
    'POST /v1/custom-roles',
    'DELETE /v1/custom-roles/{id}',
    'PUT /v1/work-entries/{id}/water',
    'GET /v1/lakes/options',
  ])
    expect(ops).not.toContain(op);
});
