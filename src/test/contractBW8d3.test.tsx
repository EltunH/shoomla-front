// Group BW8d, sub-slice BW8d3 (docs/inventory/drafts/bw8d-farm-settings-users.md «BW8d3», rows D3-1 .. D3-15): the
// settings write and the salary start move to the backend contract (api/openapi.json at 82533ed:
// `UpdateFarmSettingsRequestDTO`, `SetSalaryStartRequestDTO`). The wage schedule is written as `wagePayPeriod` /
// `wagePayWeekday`; a declared setting is never null (owner Q516 a: an empty field is a field error, no request); the
// fuel tolerance is a whole number (Q517 a); the settings the backend does not store (terminology BR-06, wizard
// defaults BR-07, tara / lot / below-norm days AN-269) are each sent alone in their row's PATCH with a `pending` drift
// entry (Q515 a). Salary start: the same month again 200, another 409 DUPLICATE, outside the 36-month window 422
// (`farm-settings.service.ts:415-430`, :456-469).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { farmSettingsFullSchema } from '@/features/farm-scope/api/farmSettings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { contractDrift } from '@/mocks/contractDrift';
import { FARM_SETTINGS, STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

async function api(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown>;
    error?: { code?: string; rule?: string; details?: unknown };
  };
  return { status: response.status, json };
}

/** Every body of a request to `path` with this method, from now on. */
function bodiesOf(method: string, path: string) {
  const bodies: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && new URL(request.url).pathname === path)
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  };
  server.events.on('request:start', on);
  return bodies;
}
const patches = () => bodiesOf('PATCH', '/v1/farm-settings');

async function openSettings(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const view = renderApp('/registry/config');
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
  return view;
}

const label = (key: string) => t(`registry.settings.rows.${key}.label` as ParseKeys, BASE_TERMS);
const field = (key: string) => screen.getByRole('textbox', { name: label(key) });
const group = (key: string) => screen.getByRole('group', { name: label(key) });
const SAVED = 'Yadda saxlanıldı';

/** Types into a settings field and leaves it. */
function typeAndLeave(key: string, value: string) {
  fireEvent.change(field(key), { target: { value } });
  fireEvent.blur(field(key));
}

/** `YYYY-MM` shifted by `months`. */
function shiftMonth(month: string, months: number) {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}
const thisMonth = () => todayIso().slice(0, 7);
const monthName = (month: string) =>
  `${t(`finance.salary.months.m${month.slice(5, 7)}` as ParseKeys)} ${month.slice(0, 4)}`;

const MONTH = 'Maaş uçotunun başlanğıc ayı';
const monthRow = () => screen.getByText(MONTH, { selector: 'p' }).parentElement!.parentElement!;

/** The Sahib types `month` on Şamaxı (no month yet) and confirms. */
async function confirmMonth(month: string) {
  await openSettings('sahib@shoomla.az', 'f2');
  fireEvent.change(within(monthRow()).getByLabelText(MONTH), { target: { value: month } });
  fireEvent.click(within(monthRow()).getByRole('button', { name: 'Təsdiqlə…' }));
  const dialog = await screen.findByRole('dialog', { name: MONTH });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Təsdiq edirəm' }));
}

describe('D3-1 .. D3-3 declared settings on the wire', () => {
  test('D3-1 «Norma» 25: body exactly {farmId, updatedAt, normPct: 25}; toast; the settings re-read', async () => {
    const bodies = patches();
    const reads = recordRequests('GET', '/v1/farm-settings');
    await openSettings();
    const before = reads.length;
    typeAndLeave('norm', '25');
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(bodies).toEqual([{ farmId: 'f1', updatedAt: STAMP, normPct: 25 }]);
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
    expect(field('norm')).toHaveProperty('value', '25');
  });

  test('D3-2 «Ödəniş dövrü» → «Aylıq»: {farmId, updatedAt, wagePayPeriod: MONTHLY}', async () => {
    const bodies = patches();
    await openSettings();
    fireEvent.click(within(group('payPeriod')).getByRole('button', { name: 'Aylıq' }));
    await waitFor(() =>
      expect(bodies).toEqual([{ farmId: 'f1', updatedAt: STAMP, wagePayPeriod: 'MONTHLY' }]),
    );
    await waitFor(() =>
      expect(
        within(group('payPeriod'))
          .getByRole('button', { name: 'Aylıq' })
          .getAttribute('aria-pressed'),
      ).toBe('true'),
    );
  });

  test('D3-3 «Ödəniş günü» → «B.e»: {farmId, updatedAt, wagePayWeekday: 1}', async () => {
    const bodies = patches();
    await openSettings();
    fireEvent.click(within(group('payDay')).getByRole('button', { name: 'B.e' }));
    await waitFor(() =>
      expect(bodies).toEqual([{ farmId: 'f1', updatedAt: STAMP, wagePayWeekday: 1 }]),
    );
    await waitFor(() =>
      expect(
        within(group('payDay')).getByRole('button', { name: 'B.e' }).getAttribute('aria-pressed'),
      ).toBe('true'),
    );
  });
});

describe('D3-4 .. D3-6 settings the backend does not store: alone in their PATCH, entries pending', () => {
  const PENDING = [
    'terminologyL2',
    'terminologyL3',
    'defaultStartPoint',
    'defaultRowSpacingCm',
    'taraWarnDays',
    'lotWarnDays',
    'belowNormWindowDays',
  ];

  test('D3-4 .. D3-6 every such key has a `pending` body entry; no BW8d entry is left on the settings PATCH', () => {
    const entries = contractDrift.filter((entry) => entry.op === 'PATCH /v1/farm-settings');
    expect(entries.map((entry) => [entry.key, entry.kind, entry.slice]).sort()).toEqual(
      PENDING.map((key) => [key, 'body', 'pending']).sort(),
    );
    for (const entry of entries) expect(entry.note).toMatch(/BR-06|BR-07|AN-269/);
  });

  test('D3-4 chip «Parsel» in Tənzimləmələr: {farmId, updatedAt, terminologyL2: Parsel} alone', async () => {
    const bodies = patches();
    await openSettings();
    fireEvent.click(within(group('level2')).getByRole('button', { name: 'Parsel' }));
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(bodies).toEqual([{ farmId: 'f1', updatedAt: STAMP, terminologyL2: 'Parsel' }]);
  });

  test('D3-4 a real backend 422 on the term: the error toast, the term unchanged', async () => {
    server.use(
      http.patch(`${v1}/farm-settings`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Validation failed',
              details: [{ field: 'terminologyL2', constraints: {} }],
            },
          },
          { status: 422 },
        ),
      ),
    );
    await openSettings();
    fireEvent.click(within(group('level2')).getByRole('button', { name: 'Parsel' }));
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    expect(
      within(group('level2')).getByRole('button', { name: 'Kvartal' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(FARM_SETTINGS.f1?.terminologyL2).toBeNull();
  });

  test('D3-5 the land screen’s term toggle: {farmId, updatedAt, terminologyL3: Blok} alone', async () => {
    const bodies = patches();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.orchards);
    const row = (await screen.findByText(t('land.terminology'))).parentElement!;
    fireEvent.click(await within(row).findByRole('button', { name: 'Seksiya' }));
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(bodies).toEqual([{ farmId: 'f1', updatedAt: STAMP, terminologyL3: 'Blok' }]);
  });

  test('D3-6 tara 14, lot 30, row spacing 3,5 m, start point: each alone in its PATCH, each saved', async () => {
    const bodies = patches();
    await openSettings();
    const steps: [string, string, Record<string, unknown>][] = [
      ['tara', '14', { taraWarnDays: 14 }],
      ['lot', '30', { lotWarnDays: 30 }],
      ['rowSpacing', '3,5', { defaultRowSpacingCm: 350 }],
      ['startPoint', 'Yol tərəfi', { defaultStartPoint: 'Yol tərəfi' }],
    ];
    for (const [index, [key, value]] of steps.entries()) {
      typeAndLeave(key, value);
      await waitFor(() => expect(bodies).toHaveLength(index + 1));
      await waitFor(() => expect(field(key).getAttribute('aria-invalid')).toBeNull());
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: /Yadda saxla:/ })).toBeNull(),
      );
    }
    expect(
      bodies.map(({ farmId, updatedAt, ...rest }) => [farmId, typeof updatedAt, rest]),
    ).toEqual(steps.map(([, , patch]) => ['f1', 'string', patch]));
    expect(FARM_SETTINGS.f1).toMatchObject({
      taraWarnDays: 14,
      lotWarnDays: 30,
      defaultRowSpacingCm: 350,
      defaultStartPoint: 'Yol tərəfi',
    });
  });

  test('D3-6 the below-norm window (disabled in the app) passes the guard alone: mock 200', async () => {
    const answer = await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt: FARM_SETTINGS.f1!.updatedAt,
      belowNormWindowDays: 30,
    });
    expect(answer.status).toBe(200);
    expect(answer.json.data).toMatchObject({ belowNormWindowDays: 30 });
  });
});

describe('D3-7 .. D3-12 field rules, refusals, no stray request', () => {
  test('D3-7 empty «Norma»: the field error «Bu sahə məcburidir», no request (no null on the backend)', async () => {
    const bodies = patches();
    await openSettings();
    typeAndLeave('norm', '  ');
    expect(await screen.findByText(t('validation.required'))).toBeTruthy();
    expect(field('norm').getAttribute('aria-invalid')).toBe('true');
    expect(bodies).toHaveLength(0);
  });

  test('D3-7 the mock refuses null on a declared setting (422 on its field)', async () => {
    const answer = await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt: FARM_SETTINGS.f1!.updatedAt,
      normPct: null,
    });
    expect(answer.status).toBe(422);
    expect(answer.json.error?.details).toMatchObject({ field: 'normPct' });
  });

  test('D3-8 fuel tolerance: a whole number on the read and in the mock (1.5 refused 422)', async () => {
    const decimal = farmSettingsFullSchema.safeParse({
      ...(await api('sahib@shoomla.az', 'GET', '/farm-settings?farmId=f1')).json.data,
      fuelTolPct: 1.5,
    });
    expect(decimal.success).toBe(false);
    const answer = await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt: FARM_SETTINGS.f1!.updatedAt,
      fuelTolPct: 1.5,
    });
    expect(answer.status).toBe(422);
    expect(answer.json.error?.details).toMatchObject({ field: 'fuelTolPct' });
    expect(
      (
        await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
          farmId: 'f1',
          updatedAt: FARM_SETTINGS.f1!.updatedAt,
          fuelTolPct: 3,
        })
      ).status,
    ).toBe(200);
  });

  test.each([
    ['dose', '1001', '1–1000 arası tam ədəd yazın.'],
    ['norm', '0', '1–99 arası tam ədəd yazın.'],
    ['lease', '367', '1–366 arası tam ədəd yazın.'],
  ])('D3-9 %s «%s»: the field error, no request', async (key, value, error) => {
    const bodies = patches();
    await openSettings();
    typeAndLeave(key, value);
    expect(await screen.findByText(error)).toBeTruthy();
    expect(bodies).toHaveLength(0);
  });

  test('D3-10 another Sahib saved meanwhile: 409 → the stale toast, the settings re-read, the new token sent next', async () => {
    const bodies = patches();
    await openSettings();
    FARM_SETTINGS.f1!.updatedAt = '2026-11-20T08:00:00.000Z';
    FARM_SETTINGS.f1!.payPeriod = 'BIWEEKLY';
    fireEvent.click(within(group('payPeriod')).getByRole('button', { name: 'Aylıq' }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeTruthy();
    await waitFor(() =>
      expect(
        within(group('payPeriod'))
          .getByRole('button', { name: '2 həftəlik' })
          .getAttribute('aria-pressed'),
      ).toBe('true'),
    );
    fireEvent.click(within(group('payPeriod')).getByRole('button', { name: 'Aylıq' }));
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toEqual({
      farmId: 'f1',
      updatedAt: '2026-11-20T08:00:00.000Z',
      wagePayPeriod: 'MONTHLY',
    });
  });

  test('D3-11 the Manager reads only; the mock PATCH by the Manager 403 FORBIDDEN_SCOPE', async () => {
    await openSettings('menecer@shoomla.az');
    expect(screen.queryByRole('textbox', { name: label('norm') })).toBeNull();
    expect(screen.queryByRole('group', { name: label('payPeriod') })).toBeNull();
    const answer = await api('menecer@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt: FARM_SETTINGS.f1!.updatedAt,
      wagePayPeriod: 'MONTHLY',
    });
    expect([answer.status, answer.json.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });

  test('D3-12 Tab out of an unchanged field: no request', async () => {
    const bodies = patches();
    await openSettings();
    fireEvent.focus(field('dose'));
    fireEvent.blur(field('dose'));
    typeAndLeave('lease', '180');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toHaveLength(0);
  });

  test('D3-1 .. D3-3 the mock stores the wage schedule under the backend names, refuses the old ones', async () => {
    const updatedAt = FARM_SETTINGS.f1!.updatedAt;
    const saved = await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt,
      wagePayPeriod: 'BIWEEKLY',
      wagePayWeekday: 0,
    });
    expect(saved.status).toBe(200);
    expect(saved.json.data).toMatchObject({ wagePayPeriod: 'BIWEEKLY', wagePayWeekday: 0 });
    const old = await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt: saved.json.data?.updatedAt,
      payPeriod: 'MONTHLY',
    });
    expect(old.status).toBe(422);
    const empty = await api('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f1',
      updatedAt: saved.json.data?.updatedAt,
    });
    expect([empty.status, empty.json.error?.rule]).toEqual([422, '3.16.5-empty']);
  });
});

describe('D3-13 .. D3-15 salary start', () => {
  test('D3-13 «2026-03» confirmed: PUT body exactly {farmId, month}; the row shows the month, locked', async () => {
    const bodies = bodiesOf('PUT', '/v1/farm-settings/salary-start');
    await confirmMonth('2026-03');
    await waitFor(() => expect(within(monthRow()).getByText(/^Mart 2026-dən/)).toBeTruthy());
    expect(within(monthRow()).getByText('dəyişdirilmir')).toBeTruthy();
    expect(bodies).toEqual([{ farmId: 'f2', month: '2026-03' }]);
  });

  test('D3-14 mock: the same month again 200 and nothing changes; another 409 DUPLICATE 3.16.5-salary-start', async () => {
    const before = { ...FARM_SETTINGS.f1! };
    const same = await api('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
      farmId: 'f1',
      month: '2026-10',
    });
    expect(same.status).toBe(200);
    expect(same.json.data).toMatchObject({ salaryStartMonth: '2026-10' });
    expect(FARM_SETTINGS.f1).toEqual(before);
    const other = await api('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
      farmId: 'f1',
      month: '2026-09',
    });
    expect([other.status, other.json.error?.code, other.json.error?.rule]).toEqual([
      409,
      'DUPLICATE',
      '3.16.5-salary-start',
    ]);
    expect(other.json.error?.details).toMatchObject({
      field: 'month',
      salaryStartMonth: '2026-10',
    });
  });

  test('D3-14 another tab wrote a month meanwhile: «artıq yazılıb» toast, the dialog closes, the month shows', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    await openSettings('sahib@shoomla.az', 'f2');
    fireEvent.change(within(monthRow()).getByLabelText(MONTH), { target: { value: '2026-08' } });
    fireEvent.click(within(monthRow()).getByRole('button', { name: 'Təsdiqlə…' }));
    const dialog = await screen.findByRole('dialog', { name: MONTH });
    FARM_SETTINGS.f2!.salaryStart = {
      month: '2026-05',
      setByName: 'Elçin Şəfa',
      setAt: '2026-11-20T08:00:00.000Z',
    };
    fireEvent.click(within(dialog).getByRole('button', { name: 'Təsdiq edirəm' }));
    expect(await screen.findByText(t('registry.settings.salaryStart.duplicate'))).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: MONTH })).toBeNull());
    await waitFor(() => expect(within(monthRow()).getByText(/^May 2026-dən/)).toBeTruthy());
  });

  test('D3-15 mock: 37 months back and next month are 422 3.16.5-salary-start with {field, min, max}', async () => {
    const bounds = { field: 'month', min: shiftMonth(thisMonth(), -36), max: thisMonth() };
    for (const month of [shiftMonth(thisMonth(), -37), shiftMonth(thisMonth(), 1)]) {
      const answer = await api('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
        farmId: 'f2',
        month,
      });
      expect([month, answer.status, answer.json.error?.rule]).toEqual([
        month,
        422,
        '3.16.5-salary-start',
      ]);
      expect(answer.json.error?.details).toEqual(bounds);
    }
    expect(
      (
        await api('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
          farmId: 'f2',
          month: shiftMonth(thisMonth(), -36),
        })
      ).status,
    ).toBe(200);
  });

  test('D3-15 a month 37 back confirmed: the dialog closes, the field error names the window', async () => {
    await confirmMonth(shiftMonth(thisMonth(), -37));
    const error = t('registry.settings.salaryStart.window', {
      min: monthName(shiftMonth(thisMonth(), -36)),
      max: monthName(thisMonth()),
    });
    expect(await within(monthRow()).findByText(error)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: MONTH })).toBeNull());
    expect(FARM_SETTINGS.f2?.salaryStart).toBeNull();
  });
});
