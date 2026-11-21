// Group BW8d, sub-slice BW8d1 (docs/inventory/drafts/bw8d-farm-settings-users.md «BW8d1», rows D1-1 .. D1-14): the
// farm settings read and the period lock answer move to the backend contract (api/openapi.json at 82533ed:
// `FarmSettingsResponseDTO`, `LockDateResponseDTO`, `OpenItemsDTO`). The settings the backend does not store yet
// (terminology BR-06, wizard defaults BR-07, tara / lot / below-norm days and `defaults` AN-269, the salary start's who /
// when AN-273) stay mock extras (owner Q494 a): with them every reader works as before, without them a row shows «—»
// with the coming-soon hint. Drift #13 (`POST /v1/farm-settings/lock-date/preview`) is re-tagged `pending` (BR-08),
// the harvest window's route entry goes to BW8f (decision D-d1, owner Q522 a).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { FARM_SETTINGS, STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type SettingsDto = ApiSchemas['FarmSettingsResponseDTO'];
type OpenItems = ApiSchemas['OpenItemsDTO'];

/** Exactly the backend's settings answer: no mock extra. */
const dto = (farmId: string, patch: Partial<SettingsDto> = {}): SettingsDto => ({
  farmId,
  timezone: 'Asia/Baku',
  normPct: 20,
  dosePct: 20,
  fuelTolPct: 2,
  leaseWarnDays: 180,
  lockDate: null,
  salaryStartMonth: null,
  wagePayPeriod: 'WEEKLY',
  wagePayWeekday: 5,
  updatedAt: STAMP,
  lockNotice: null,
  ...patch,
});

/** Every settings read answers `body(farmId)`. */
function serveSettings(body: (farmId: string) => object) {
  server.use(
    http.get(`${v1}/farm-settings`, ({ request }) =>
      HttpResponse.json({ data: body(new URL(request.url).searchParams.get('farmId') ?? '') }),
    ),
  );
}

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return (await response.json()) as { data?: Record<string, unknown>; error?: { code: string } };
}

/** No settings read of this render failed its schema (a CONTRACT error). */
function expectNoContractError(queryClient: ReturnType<typeof renderApp>['queryClient']) {
  const failed = queryClient
    .getQueryCache()
    .findAll({ queryKey: ['farm-settings'] })
    .map((query) => query.state.error as { code?: string } | null)
    .filter((error) => error?.code === 'CONTRACT');
  expect(failed).toEqual([]);
}

const links = () =>
  server.use(
    http.get(`${v1}/parcels/:id/links`, () =>
      HttpResponse.json({
        data: { plantings: 0, workEntries: 0, materials: 0, financeRecords: 0 },
      }),
    ),
  );

/** The delete dialog of Quba's first kvartal: its title carries the orchard's level-2 term. */
async function openParcelDelete() {
  links();
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const view = renderApp(ROUTES.parcel('f1k1'));
  await view.user.click(await screen.findByRole('button', { name: 'Sil' }));
  return { ...view, dialog: await screen.findByRole('dialog') };
}

const findFinance = () => screen.findByRole('heading', { name: t('shell.nav.finance') });
const strip = () => within(screen.getByRole('navigation', { name: t('finance.tabsLabel') }));

async function openFinance(selection: string, email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.finance);
  await findFinance();
  return view;
}

async function openLockDialog() {
  const view = await openFinance('f1');
  await view.user.click(await strip().findByRole('button', { name: t('finance.lock') }));
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  return { ...view, dialog };
}

/** Types a lock day into the dialog's date field. */
const typeLockDay = (dialog: { getByLabelText: (text: string) => HTMLElement }, day: string) =>
  fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), { target: { value: day } });

async function openSettings(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const view = renderApp('/registry/config');
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
  return view;
}

const label = (key: string) => t(`registry.settings.rows.${key}.label` as ParseKeys, BASE_TERMS);
/** The settings row whose label is `text`. */
const rowOf = (text: string) =>
  screen.getByText(text, { selector: 'p' }).parentElement!.parentElement as HTMLElement;
const SOON = t('common.soon');

describe('D1-1 .. D1-2 the settings read and the terms', () => {
  test('D1-1 exactly FarmSettingsResponseDTO parses: base terms, no CONTRACT (detail, lock chip, wizard)', async () => {
    serveSettings((farmId) => dto(farmId));
    const detail = await openParcelDelete();
    expect(detail.dialog).toHaveAccessibleName('Bu kvartal silinsin?');
    expectNoContractError(detail.queryClient);
  });

  test('D1-1 the lock chip and the kvartal wizard read the DTO without a CONTRACT error', async () => {
    serveSettings((farmId) => dto(farmId, { lockDate: farmId === 'f1' ? '2026-09-30' : null }));
    const finance = await openFinance('f1');
    expect(
      await strip().findByRole('button', {
        name: t('finance.lockedUntil', { date: '30.09.2026' }),
      }),
    ).toBeVisible();
    expectNoContractError(finance.queryClient);
  });

  test('D1-1 the mock GET answers every DTO key (lockNotice null, timezone, the wage schedule)', async () => {
    const answer = await send('sahib@shoomla.az', 'GET', '/farm-settings?farmId=f1');
    const keys = Object.keys(dto('f1'));
    expect(Object.keys(answer.data ?? {})).toEqual(expect.arrayContaining(keys));
    expect(answer.data).toMatchObject({
      farmId: 'f1',
      timezone: 'Asia/Baku',
      lockNotice: null,
      wagePayPeriod: 'WEEKLY',
      wagePayWeekday: 5,
      salaryStartMonth: '2026-10',
    });
    expect(answer.data).not.toHaveProperty('payPeriod');
    expect(answer.data).not.toHaveProperty('payDay');
    expect(answer.data).not.toHaveProperty('salaryStart');
  });

  test('D1-2 the mock extra terminologyL2 «Blok» is read by every term reader as today', async () => {
    serveSettings((farmId) => ({ ...dto(farmId), terminologyL2: 'Blok', terminologyL3: null }));
    const { dialog, queryClient } = await openParcelDelete();
    expect(dialog).toHaveAccessibleName('Bu blok silinsin?');
    expectNoContractError(queryClient);
  });
});

describe('D1-3 .. D1-6, D1-13 the lock chip, the dialog and the lock answer', () => {
  test('D1-3 Quba «Kilid: 30.09.2026», Şamaxı no date, «Bütün bağlar» reads each farm', async () => {
    serveSettings((farmId) => dto(farmId, { lockDate: farmId === 'f1' ? '2026-09-30' : null }));
    await openFinance('f1');
    expect(
      await strip().findByRole('button', {
        name: t('finance.lockedUntil', { date: '30.09.2026' }),
      }),
    ).toBeVisible();
    cleanup();
    await openFinance('f2');
    expect(await strip().findByRole('button', { name: t('finance.lock') })).toBeVisible();
  });

  test('D1-3 «Bütün bağlar»: the chip reads every farm (dates differ: «Kilid: bağ-bağ»)', async () => {
    serveSettings((farmId) => dto(farmId, { lockDate: farmId === 'f1' ? '2026-09-30' : null }));
    await openFinance(ALL_FARMS);
    expect(await strip().findByRole('button', { name: t('finance.lockPerFarm') })).toBeVisible();
  });

  test('D1-4 the open items: four nullable counts; the line shows only the non-null parts', async () => {
    const open: OpenItems = {
      pendingWorkRows: null,
      pendingAttendanceDays: 1,
      unpricedBatches: 2,
      unbookedSalaryMonths: 3,
    };
    server.use(
      http.post(`${v1}/farm-settings/lock-date/preview`, () =>
        HttpResponse.json({ data: { openItems: open } }),
      ),
    );
    const { dialog } = await openLockDialog();
    await waitFor(() => expect(dialog.getByLabelText(t('finance.lockDialog.date'))).toBeEnabled());
    typeLockDay(dialog, '2026-09-30');
    expect(
      await dialog.findByText(
        t('finance.lockDialog.open', { list: t('finance.lockDialog.openBatches', { n: 2 }) }),
      ),
    ).toBeVisible();
  });

  test('D1-4 the lock PUT answers LockDateResponseDTO with nullable open items: saved, toast', async () => {
    server.use(
      http.put(`${v1}/farm-settings/lock-date`, () =>
        HttpResponse.json({
          data: {
            farms: [
              {
                ...dto('f1', { lockDate: '2026-09-30', updatedAt: '2026-11-20T10:00:00.000Z' }),
                openItems: {
                  pendingWorkRows: 1,
                  pendingAttendanceDays: null,
                  unpricedBatches: 2,
                  unbookedSalaryMonths: 0,
                },
              },
            ],
          },
        }),
      ),
    );
    const { dialog, user } = await openLockDialog();
    typeLockDay(dialog, '2026-09-30');
    await user.click(dialog.getByRole('button', { name: t('finance.lockDialog.save') }));
    expect(
      await screen.findByText(
        t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '30.09.2026' }),
      ),
    ).toBeVisible();
  });

  test('D1-4 the mock lock PUT: the Sahib gets four counts; a delegate gets null for what the role does not read', async () => {
    const owner = await send('sahib@shoomla.az', 'PUT', '/farm-settings/lock-date', {
      farmId: 'f1',
      lockDate: '2026-09-30',
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
    });
    const farm = (owner.data!.farms as Record<string, unknown>[])[0]!;
    expect(farm).toMatchObject({ farmId: 'f1', lockDate: '2026-09-30', lockNotice: null });
    const ownerOpen = farm.openItems as OpenItems;
    expect(Object.keys(ownerOpen).toSorted()).toEqual([
      'pendingAttendanceDays',
      'pendingWorkRows',
      'unbookedSalaryMonths',
      'unpricedBatches',
    ]);
    expect(Object.values(ownerOpen).every((count) => typeof count === 'number')).toBe(true);

    ACCOUNTS['u-man']!.periodLockDelegate = true;
    onTestFinished(() => {
      ACCOUNTS['u-man']!.periodLockDelegate = false;
    });
    // Z-20 (BW8d2): a delegate's move goes through `/forward`.
    const delegate = await send('menecer@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-10-10',
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
    });
    const managerOpen = (delegate.data!.farms as { openItems: OpenItems }[])[0]!.openItems;
    // The Manager reads field work, attendance and materials, not salaries (BE rbac-matrix.ts:183-208).
    expect(managerOpen.unbookedSalaryMonths).toBeNull();
    expect(typeof managerOpen.pendingWorkRows).toBe('number');
    expect(typeof managerOpen.unpricedBatches).toBe('number');
  });

  test('D1-5 unbookedSalaryMonths has no prototype text (P:16127 lists plans and batches): parsed, not shown', async () => {
    server.use(
      http.post(`${v1}/farm-settings/lock-date/preview`, () =>
        HttpResponse.json({
          data: {
            openItems: {
              pendingWorkRows: 0,
              pendingAttendanceDays: 0,
              unpricedBatches: 0,
              unbookedSalaryMonths: 3,
            },
          },
        }),
      ),
    );
    const { dialog } = await openLockDialog();
    typeLockDay(dialog, '2026-09-30');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(dialog.queryByText(/Bağlanan dövrdə açıq işlər/)).toBeNull();
  });

  test('D1-6 the preview answers 404: no open-items line, the save still works; drift #13 is pending (BR-08)', async () => {
    server.use(
      http.post(`${v1}/farm-settings/lock-date/preview`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
    );
    const { dialog, user } = await openLockDialog();
    typeLockDay(dialog, '2026-09-30');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(dialog.queryByText(/Bağlanan dövrdə açıq işlər/)).toBeNull();
    await user.click(dialog.getByRole('button', { name: t('finance.lockDialog.save') }));
    expect(
      await screen.findByText(
        t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '30.09.2026' }),
      ),
    ).toBeVisible();
    const entry = contractDrift.find(
      (item) => item.op === 'POST /v1/farm-settings/lock-date/preview',
    );
    expect(entry?.slice).toBe('pending');
    expect(entry?.note).toMatch(/BR-08/);
  });

  test('D-d1 the harvest window route entry left BW8d (BW8f4 re-tagged it pending, BR-39); no BW8d entry left for BW8d1', () => {
    const harvest = contractDrift.find(
      (item) => item.op === 'PUT /v1/farms/{id}/varieties/{id}/harvest-window',
    );
    expect(harvest?.slice).toBe('pending');
    expect(harvest?.note).toMatch(/BR-39/);
    expect(
      contractDrift.filter((item) => item.slice === 'BW8d' && item.op.includes('lock-date')),
    ).toEqual([]);
  });

  test('D1-13 a refused read (403): no lock state in the chip, the terms fall back, no crash', async () => {
    server.use(
      http.get(`${v1}/farm-settings`, () =>
        HttpResponse.json(
          { error: { code: 'FORBIDDEN_SCOPE', message: 'Farm out of scope' } },
          { status: 403 },
        ),
      ),
    );
    await openFinance('f1');
    await waitFor(() =>
      expect(strip().queryByRole('button', { name: t('finance.lock') })).toBeNull(),
    );
    expect(strip().queryByRole('button', { name: /Kilid:/ })).toBeNull();
    expect(strip().getByRole('button', { name: t('finance.tabs.income.label') })).toBeVisible();
  });
});

describe('D1-7 .. D1-12, D1-14 «Tənzimləmələr» and the wizard', () => {
  test('D1-7 the DTO without extras: DTO rows show, the extra rows «—» with the coming-soon hint', async () => {
    serveSettings((farmId) => dto(farmId));
    const { queryClient } = await openSettings();
    expect(screen.getByRole('textbox', { name: label('norm') })).toHaveValue('20');
    expect(screen.getByRole('textbox', { name: label('dose') })).toHaveValue('20');
    expect(screen.getByRole('textbox', { name: label('lease') })).toHaveValue('180');
    const period = screen.getByRole('group', { name: label('payPeriod') });
    expect(
      within(period).getByRole('button', { name: t('registry.settings.payPeriods.WEEKLY') }),
    ).toHaveAttribute('aria-pressed', 'true');
    const day = screen.getByRole('group', { name: label('payDay') });
    expect(
      within(day).getByRole('button', { name: t('registry.settings.payDays.5') }),
    ).toHaveAttribute('aria-pressed', 'true');
    for (const key of ['tara', 'lot', 'window', 'rowSpacing', 'startPoint']) {
      const row = rowOf(label(key));
      expect([key, within(row).queryByRole('textbox')]).toEqual([key, null]);
      expect([key, within(row).getByText('—').textContent]).toEqual([key, '—']);
      expect([key, row.querySelector(`[title="${SOON}"]`) !== null]).toEqual([key, true]);
    }
    expect(screen.queryByText(t('registry.settings.allFarms'))).toBeNull();
    expectNoContractError(queryClient);
  });

  test('D1-8 with the mock extras every row is as today', async () => {
    await openSettings();
    expect(screen.getByRole('textbox', { name: label('tara') })).toHaveValue('30');
    expect(screen.getByRole('textbox', { name: label('lot') })).toHaveValue('90');
    expect(screen.getByRole('textbox', { name: label('rowSpacing') })).toHaveValue('2,2');
    expect(screen.getByRole('textbox', { name: label('startPoint') })).toHaveValue('Kənd tərəfi');
    expect(screen.getByRole('textbox', { name: label('lease') }).getAttribute('placeholder')).toBe(
      '180',
    );
    const window = screen.getByRole('group', { name: label('window') });
    expect(within(window).getByRole('button', { name: 'Son 7 gün' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('D1-9 wagePayPeriod BIWEEKLY and wagePayWeekday 5 read as today’s texts', async () => {
    serveSettings((farmId) => dto(farmId, { wagePayPeriod: 'BIWEEKLY', wagePayWeekday: 5 }));
    await openSettings('muhasib@shoomla.az');
    expect(
      within(rowOf(label('payPeriod'))).getByText(t('registry.settings.payPeriods.BIWEEKLY')),
    ).toBeVisible();
    expect(
      within(rowOf(label('payDay'))).getByText(t('registry.settings.payDays.5')),
    ).toBeVisible();
  });

  test('D1-10 salaryStartMonth 2026-03: «Mart 2026», who and when «—» without the extra (Q518 a)', async () => {
    serveSettings((farmId) => dto(farmId, { salaryStartMonth: '2026-03' }));
    await openSettings();
    expect(
      screen.getByText(
        t('registry.settings.salaryStart.set', {
          month: t('finance.salary.months.m03'),
          year: '2026',
          who: '—',
          when: '—',
        }),
      ),
    ).toBeVisible();
    expect(screen.getByText(t('registry.settings.salaryStart.locked'))).toBeVisible();
  });

  test('D1-10 with the mock extra the who and when show as today', async () => {
    await openSettings();
    expect(screen.getByText(/Oktyabr 2026-dən · Elçin Şəfa · /)).toBeVisible();
  });

  test('D1-11 the kvartal wizard without the row-spacing extra uses its own base default', async () => {
    serveSettings((farmId) => dto(farmId));
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.orchards);
    await user.click(
      await screen.findByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
    );
    const drawer = within(await screen.findByRole('dialog'));
    expect(drawer.getByLabelText(t('land.wizard.rowSpacing'), { exact: false })).toHaveValue('2,2');
    expect(drawer.getByLabelText(t('land.wizard.startPoint'), { exact: false })).toHaveValue(
      t('land.wizard.defaultStartPoint'),
    );
  });

  test('D1-12 a Manager and a delegate read lockNotice null: no notice, the page renders', async () => {
    serveSettings((farmId) => dto(farmId));
    ACCOUNTS['u-acc']!.periodLockDelegate = true;
    onTestFinished(() => {
      ACCOUNTS['u-acc']!.periodLockDelegate = false;
    });
    const manager = await openSettings('menecer@shoomla.az');
    expect(screen.getByText('180')).toBeVisible();
    expectNoContractError(manager.queryClient);
    cleanup();
    const answer = await send('muhasib@shoomla.az', 'GET', '/farm-settings?farmId=f1');
    expect(answer.data).toMatchObject({ lockNotice: null });
  });

  test('D1-14 timezone parsed, not shown', async () => {
    serveSettings((farmId) => dto(farmId, { timezone: 'Asia/Baku' }));
    await openSettings();
    expect(screen.getByRole('textbox', { name: label('norm') })).toHaveValue('20');
    expect(screen.queryByText(/Asia\/Baku/)).toBeNull();
  });
});
