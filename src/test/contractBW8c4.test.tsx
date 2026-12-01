// Group BW8c, sub-slice BW8c4 (docs/inventory/drafts/bw8c-parties-employees.md «BW8c4», rows C4-1 .. C4-15): the
// «Kassa icazəsi» writes move to the backend's per-person routes (api/openapi.json at 82533ed:
// `PUT /v1/employees/{id}/cash-permission`, `GET / PUT /v1/users/{id}/cash-permission`, both flags at once, the Owner
// only); the payer / receiver pickers read the employee's `cashPay` / `cashReceive`; a money write naming a person
// without the grant is 403 FORBIDDEN_SCOPE rule R-53 (BE cash-balance.service.ts:103-108). Drift d17
// (`PUT /v1/cash-permissions`, tagged BW8d) goes (owner Q513 a). Q512 a: the pickers list employees only.
import { screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { catalogKeys } from '@/features/registry/api/catalogApi';
import { usersKeys } from '@/features/registry/api/usersApi';
import { contractDrift } from '@/mocks/contractDrift';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { queryRoots } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const HINT = t('registry.kassa.hint');
const PAY = t('registry.kassa.OUT');
const RECEIVE = t('registry.kassa.IN');

type Sent = { url: string; body: Record<string, unknown> | null };

/** Every request of this method to a path under /v1 matching `path`, with its JSON body. */
function recordBodies(method: string, path: RegExp) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry: Sent = { url: request.url, body: null };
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

/** Every mocked answer to this method and path, with its status and JSON. */
function recordAnswers(method: string, path: RegExp) {
  const seen: { status: number; json: unknown }[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry = { status: response.status, json: null as unknown };
    seen.push(entry);
    void response
      .clone()
      .text()
      .then((text) => {
        entry.json = text ? JSON.parse(text) : null;
      });
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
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
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: { code: string; rule?: string; details?: unknown };
  };
  return { status: response.status, ...json };
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell', { hidden: true })
    .map((cell) => cell.textContent.trim());
const staffRowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => cellsOf(tr)[0] === name) as HTMLElement;
/** A users row: its «Ad» cell also holds the avatar, the e-mail and the note. */
const userRowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => tr.querySelector('td p')?.textContent === name) as HTMLElement;

async function openStaff(waitFor_ = 'Rauf Hüseynov') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('staff'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(staffRowOf(table, waitFor_)).toBeTruthy());
  return { ...rendered, table };
}

async function openStaffKassa(name: string) {
  const opened = await openStaff(name);
  await opened.user.click(
    within(staffRowOf(opened.table, name)).getByRole('button', { name: HINT }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.kassa.title') });
  return { ...opened, dialog };
}

async function openUsers() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(userRowOf(table, 'Rəşad Hüseynov')).toBeTruthy());
  return { ...rendered, table };
}

async function openUserKassa(name = 'Rəşad Hüseynov') {
  const opened = await openUsers();
  await opened.user.click(
    within(userRowOf(opened.table, name)).getByRole('button', { name: HINT }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.kassa.title') });
  return { ...opened, dialog };
}

const switchOf = (scope: HTMLElement, label: string) =>
  within(scope).getByRole('switch', { name: label });
const checked = (element: HTMLElement) => element.getAttribute('aria-checked');

/** An employee exactly as openapi `EmployeeResponseDTO`. */
const dto = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  createdAt: STAMP,
  updatedAt: STAMP,
  farmId: 'f1',
  name,
  surname: null,
  position: 'Fəhlə',
  salary: 70_000,
  isDriver: false,
  payMode: 'MONTHLY',
  payday: '5',
  gender: 'MALE',
  active: true,
  leftOn: null,
  hiredOn: '2026-09-01',
  payModeSince: null,
  employmentBreaks: [],
  cashPay: false,
  cashReceive: false,
  ...extra,
});

function stubEmployees(rows: unknown[]) {
  server.use(
    http.get(`${v1}/employees`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.get('farmId') !== 'f1' || params.has('similarTo')) return undefined;
      // `cashDirection` (openapi): the backend lists only those with the grant (the kassa lists read it, BW8j1).
      const direction = params.get('cashDirection');
      const listed = direction
        ? rows.filter(
            (row) =>
              (row as Record<string, unknown>)[direction === 'OUT' ? 'cashPay' : 'cashReceive'],
          )
        : rows;
      return HttpResponse.json({
        data: listed,
        meta: { page: 1, limit: 100, total: listed.length, totalCapped: false },
      });
    }),
  );
}

const startsWith = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

describe('BW8c4 flags on the rows and in the pickers', () => {
  test('C4-1', async () => {
    stubEmployees([dto('emp-x-1', 'Rauf Hüseynov', { cashPay: true, cashReceive: false })]);
    const { table, user } = await openStaff();
    const button = within(staffRowOf(table, 'Rauf Hüseynov')).getByRole('button', { name: HINT });
    expect(button.textContent).toBe(t('registry.kassa.summary.out'));
    await user.click(button);
    const dialog = await screen.findByRole('dialog', { name: t('registry.kassa.title') });
    expect(checked(switchOf(dialog, PAY))).toBe('true');
    expect(checked(switchOf(dialog, RECEIVE))).toBe('false');
  });

  test('C4-2', async () => {
    stubEmployees([
      dto('emp-x-1', 'Aqil Nəbiyev', { cashPay: true }),
      dto('emp-x-2', 'Bəhruz Abbasov', { cashReceive: true }),
      dto('emp-x-3', 'Cavid Qasımov'),
    ]);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
    await user.click(screen.getByRole('button', { name: t('finance.tabs.cash.action') }));
    const host = await screen.findByRole('dialog', { name: t('finance.cashOp.title') });
    await user.selectOptions(
      within(host).getByRole('combobox', { name: t('finance.cashOp.kind') }),
      'CASH_IN',
    );
    await user.click(
      within(host).getByRole('combobox', { name: startsWith(t('finance.payment.receivedBy')) }),
    );
    const list = await screen.findByRole('listbox');
    expect(
      within(list)
        .getAllByRole('option')
        .map((item) => item.textContent),
      // BW8j1: the farm's cash list adds its system users with the grant (`/v1/users/cash-persons`, Q512 a).
    ).toEqual(['Bəhruz Abbasov', 'Elçin Şəfa', 'Leyla Məmmədova']);
  });
});

describe('BW8c4 an employee’s grants (PUT /v1/employees/{id}/cash-permission)', () => {
  test('C4-3', async () => {
    const { dialog, user, table } = await openStaffKassa('Elnur Məmmədov');
    const puts = recordBodies('PUT', /\/cash-permission/);
    await user.click(switchOf(dialog, PAY));
    expect(
      await screen.findByText(
        t('registry.kassa.granted.OUT', { name: 'Elnur Məmmədov', farm: 'Quba Bağı' }),
      ),
    ).toBeTruthy();
    expect(puts).toHaveLength(1);
    expect(new URL(puts[0]!.url).pathname).toMatch(/\/v1\/employees\/emp-f1-3\/cash-permission$/);
    await waitFor(() => expect(puts[0]?.body).toEqual({ farmId: 'f1', pay: true, receive: false }));
    await waitFor(() => expect(checked(switchOf(dialog, PAY))).toBe('true'));
    expect(checked(switchOf(dialog, RECEIVE))).toBe('false');
    await waitFor(() =>
      expect(cellsOf(staffRowOf(table, 'Elnur Məmmədov'))[5]).toBe(t('registry.kassa.summary.out')),
    );
  });

  test('C4-4', async () => {
    const { dialog, user } = await openStaffKassa('Rauf Hüseynov');
    const puts = recordBodies('PUT', /\/cash-permission/);
    await user.click(switchOf(dialog, PAY));
    const ask = await screen.findByRole('dialog', {
      name: t('registry.kassa.revokeAsk.OUT', { name: 'Rauf Hüseynov', farm: 'Quba Bağı' }),
    });
    expect(puts).toHaveLength(0);
    await user.click(within(ask).getByRole('button', { name: t('registry.kassa.revokeConfirm') }));
    expect(
      await screen.findByText(
        t('registry.kassa.revoked.OUT', { name: 'Rauf Hüseynov', farm: 'Quba Bağı' }),
      ),
    ).toBeTruthy();
    expect(puts).toHaveLength(1);
    expect(new URL(puts[0]!.url).pathname).toMatch(/\/v1\/employees\/emp-f1-2\/cash-permission$/);
    expect(puts[0]?.body).toEqual({ farmId: 'f1', pay: false, receive: false });
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-2')?.canPayOut).toBe(false);
  });

  test('C4-5 mock: a switched-off employee is granted nothing (422 3.10.5-inactive)', async () => {
    EMPLOYEES.find((item) => item.id === 'emp-f1-3')!.active = false;
    const answer = await send('sahib@shoomla.az', 'PUT', '/employees/emp-f1-3/cash-permission', {
      farmId: 'f1',
      pay: true,
      receive: false,
    });
    expect([answer.status, answer.error?.code, answer.error?.rule]).toEqual([
      422,
      'VALIDATION',
      '3.10.5-inactive',
    ]);
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-3')?.canPayOut).toBe(false);
  });

  test('C4-5 ui: the refusal toasts; the switches stay', async () => {
    const { dialog, user } = await openStaffKassa('Elnur Məmmədov');
    EMPLOYEES.find((item) => item.id === 'emp-f1-3')!.active = false;
    await user.click(switchOf(dialog, PAY));
    expect(await screen.findByText(t('registry.kassa.errors.inactive'))).toBeTruthy();
    await waitFor(() => expect(switchOf(dialog, PAY).hasAttribute('disabled')).toBe(false));
    expect(checked(switchOf(dialog, PAY))).toBe('false');
  });

  test('C4-10', async () => {
    const { dialog } = await openStaffKassa('Elnur Məmmədov');
    const puts = recordRequests('PUT', '/v1/employees/emp-f1-3/cash-permission');
    await slowDoubleClick(switchOf(dialog, PAY));
    await screen.findByText(
      t('registry.kassa.granted.OUT', { name: 'Elnur Məmmədov', farm: 'Quba Bağı' }),
    );
    expect(puts).toHaveLength(1);
  });

  test('C4-14', async () => {
    const { dialog, user, queryClient } = await openStaffKassa('Elnur Məmmədov');
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    await user.click(switchOf(dialog, RECEIVE));
    await screen.findByText(
      t('registry.kassa.granted.IN', { name: 'Elnur Məmmədov', farm: 'Quba Bağı' }),
    );
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        catalogKeys.tab('staff'),
        usersKeys.all,
        queryRoots.fieldWork,
        queryRoots.finance,
      ]),
    );
  });
});

describe('BW8c4 a user’s grants (GET / PUT /v1/users/{id}/cash-permission)', () => {
  test('C4-6', async () => {
    const gets = recordRequests('GET', /\/v1\/users\/[^/]+\/cash-permission$/);
    server.use(
      http.get(`${v1}/users/u-op/cash-permission`, ({ request }) =>
        HttpResponse.json({
          data: {
            userId: 'u-op',
            farmId: new URL(request.url).searchParams.get('farmId'),
            cashPay: false,
            cashReceive: true,
          },
        }),
      ),
    );
    const { dialog } = await openUserKassa();
    const box = within(dialog).getByRole('group', { name: 'Quba Bağı' });
    await waitFor(() => expect(checked(switchOf(box, RECEIVE))).toBe('true'));
    expect(checked(switchOf(box, PAY))).toBe('false');
    expect(gets.map((url) => new URL(url).search)).toEqual(['?farmId=f1']);
    expect(gets.every((url) => url.includes('/v1/users/u-op/cash-permission'))).toBe(true);
  });

  test('C4-7', async () => {
    const { dialog, user } = await openUserKassa();
    const box = within(dialog).getByRole('group', { name: 'Quba Bağı' });
    await waitFor(() => expect(switchOf(box, RECEIVE).hasAttribute('disabled')).toBe(false));
    const puts = recordBodies('PUT', /\/cash-permission$/);
    const answers = recordAnswers('PUT', /\/cash-permission$/);
    await user.click(switchOf(box, RECEIVE));
    expect(
      await screen.findByText(
        t('registry.kassa.granted.IN', { name: 'Rəşad Hüseynov', farm: 'Quba Bağı' }),
      ),
    ).toBeTruthy();
    expect(new URL(puts[0]!.url).pathname).toMatch(/\/v1\/users\/u-op\/cash-permission$/);
    expect(puts[0]?.body).toEqual({ farmId: 'f1', pay: false, receive: true });
    await waitFor(() =>
      expect(answers[0]?.json).toEqual({
        data: { userId: 'u-op', farmId: 'f1', cashPay: false, cashReceive: true },
      }),
    );
    await waitFor(() => expect(checked(switchOf(box, RECEIVE))).toBe('true'));
    expect(ACCOUNTS['u-op']?.cash.f1).toEqual({ out: false, in: true });
  });

  test('C4-8', async () => {
    const sent = recordRequests('GET', /cash-permission/);
    const puts = recordRequests('PUT', /cash-permission/);
    const { table, user } = await openUsers();
    const own = userRowOf(table, 'Elçin Şəfa');
    // Cell 4 is «Son giriş» (BG1b G-20).
    expect(cellsOf(own)[5]).toBe(t('registry.kassa.summary.owner'));
    await user.click(within(own).getByRole('button', { name: HINT }));
    expect(await screen.findByText(t('registry.users.ownerKassa'))).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: t('registry.kassa.title') })).toBeNull();
    expect([...sent, ...puts]).toEqual([]);
  });

  test('C4-9', async () => {
    const body = { farmId: 'f2', pay: true, receive: false };
    const scope = await send('sahib@shoomla.az', 'PUT', '/users/u-op/cash-permission', body);
    expect([scope.status, scope.error?.rule]).toEqual([422, '3.2.5-scope']);
    const owner = await send('sahib@shoomla.az', 'PUT', '/users/u-owner/cash-permission', {
      ...body,
      farmId: 'f1',
    });
    expect([owner.status, owner.error?.rule]).toEqual([422, 'R-53']);
    const ownerRead = await send(
      'sahib@shoomla.az',
      'GET',
      '/users/u-owner/cash-permission?farmId=f1',
    );
    expect([ownerRead.status, ownerRead.error?.rule]).toEqual([422, 'R-53']);
    const inactive = await send('sahib@shoomla.az', 'PUT', '/users/u-sebuhi/cash-permission', {
      ...body,
      farmId: 'f1',
    });
    expect([inactive.status, inactive.error?.rule]).toEqual([422, '3.2.5-inactive']);
    const stranger = await send('sahib@shoomla.az', 'PUT', '/users/u-new/cash-permission', {
      ...body,
      farmId: 'f1',
    });
    expect(stranger.status).toBe(404);
    const read = await send('sahib@shoomla.az', 'GET', '/users/u-acc/cash-permission?farmId=f1');
    expect(read).toMatchObject({
      status: 200,
      data: { userId: 'u-acc', farmId: 'f1', cashPay: true, cashReceive: true },
    });
  });

  test('C4-13', async () => {
    const list = await send('sahib@shoomla.az', 'GET', '/users?page=1&limit=100');
    const rows = (list.data as Record<string, unknown>[]).map((row) =>
      row.id === 'u-op'
        ? Object.fromEntries(Object.entries(row).filter(([key]) => key !== 'cash'))
        : row,
    );
    server.use(
      http.get(`${v1}/users`, () =>
        HttpResponse.json({
          data: rows,
          meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
        }),
      ),
    );
    const { table } = await openUsers();
    expect(cellsOf(userRowOf(table, 'Rəşad Hüseynov'))[5]).toBe('—');
    expect(cellsOf(userRowOf(table, 'Leyla Məmmədova'))[5]).toBe(
      t('registry.kassa.summary.farm', { farm: 'Quba', text: t('registry.kassa.summary.both') }),
    );
  });
});

describe('BW8c4 rights and refusals', () => {
  test.each(['menecer@shoomla.az', 'muhasib@shoomla.az'])('C4-11 %s', async (email) => {
    const body = { farmId: 'f1', pay: true, receive: true };
    for (const answer of [
      await send(email, 'PUT', '/employees/emp-f1-3/cash-permission', body),
      await send(email, 'PUT', '/users/u-op/cash-permission', body),
      await send(email, 'GET', '/users/u-op/cash-permission?farmId=f1'),
    ]) {
      expect([answer.status, answer.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    }
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-3')?.canPayOut).toBe(false);
  });

  test('C4-12', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.materials);
    await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
    await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') }),
    );
    const field = (key: ParseKeys) => drawer.getByLabelText(startsWith(t(key)));
    const pick = async (key: ParseKeys, label: string) => {
      await user.click(field(key));
      await user.click(await drawer.findByRole('option', { name: label }));
    };
    await pick('materials.purchaseForm.material', 'Topaz 100 EC');
    await user.type(field('materials.purchaseForm.quantity'), '10');
    await user.type(field('materials.purchaseForm.price'), '48');
    await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
    await pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
    // The Owner took the grant away after the list was read: the backend refuses the write.
    EMPLOYEES.find((item) => item.id === 'emp-f1-2')!.canPayOut = false;
    const answers = recordAnswers('POST', /\/v1\/purchases$/);
    const save = drawer.getByRole('button', { name: t('common.actions.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(
      await drawer.findByText(t('materials.purchaseForm.errors.noCashPermission')),
    ).toBeVisible();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(answers[0]?.status).toBe(403);
    expect(answers[0]?.json).toMatchObject({
      error: {
        code: 'FORBIDDEN_SCOPE',
        rule: 'R-53',
        details: { field: 'paidById', employeeId: 'emp-f1-2', direction: 'OUT' },
      },
    });
  });

  test('C4-15', () => {
    expect(contractDrift.filter((entry) => entry.op === 'PUT /v1/cash-permissions')).toEqual([]);
  });
});
