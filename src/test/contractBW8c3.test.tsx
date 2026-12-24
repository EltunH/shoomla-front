// Group BW8c, sub-slice BW8c3 (docs/inventory/drafts/bw8c-parties-employees.md «BW8c3», rows C3-1 .. C3-17): the
// employees list, form, switch, detail and delete move to the backend contract (api/openapi.json at 82533ed, openapi
// `EmployeeResponseDTO`, `CreateEmployeeRequestDTO`, `UpdateEmployeeRequestDTO`). A delete
// impact 404 is an error (sync A2 F8). BR-14: the Agronomist reads no employees.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { employeeSchema } from '@/features/field-work/schemas';
import { staffRowSchema } from '@/features/registry/schemas';
import { contractRows } from '@/mocks/contract.gen';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const m = (qepik: number) => formatMoney(qepik);
const staffPath = ROUTES.registryTab('staff');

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
  const seen: { url: string; status: number; json: unknown }[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry = { url: request.url, status: response.status, json: null as unknown };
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

const keysOf = (body: Record<string, unknown> | null) => Object.keys(body ?? {}).toSorted();
const queryOf = (url: string) =>
  [...new URL(url).searchParams.entries()].toSorted(([a], [b]) => a.localeCompare(b));
/** The body keys openapi declares for an operation (the generated contract rows). */
const declared = (method: string, path: string) =>
  (contractRows.find((row) => row[0] === method && row[1] === path)?.[5] ?? '').split(' ');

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

/** An employee exactly as openapi `EmployeeResponseDTO` (no mock extras `workEntryCount`, `balance`). */
const dto = (name: string, extra: Record<string, unknown> = {}) => ({
  id: `emp-dto-${name}`,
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

/** The employees list of f1 answered with these rows (one page). */
function stubList(rows: unknown[], farmId = 'f1') {
  server.use(
    http.get(`${v1}/employees`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.get('farmId') !== farmId || params.has('similarTo')) return undefined;
      return HttpResponse.json({
        data: rows,
        meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
      });
    }),
  );
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name) as HTMLElement;
const detailRows = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dl > div')].map((row) =>
    [...row.children].map((part) => part.textContent).join(' | '),
  );

async function openStaff(email = 'sahib@shoomla.az', farm = 'f1', first = 'Elşən Quliyev') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(staffPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, first)).toBeTruthy());
  return { ...rendered, table };
}

const field = (dialog: HTMLElement, label: RegExp) =>
  within(dialog).getByLabelText<HTMLInputElement>(label);

async function openCreate() {
  const rendered = await openStaff();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni işçi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
  return { ...rendered, dialog };
}

describe('BW8c3 list', () => {
  test('C3-1: `GET /v1/employees?farmId=f1&page=1&limit=100`; a DTO row parses; «Bağ» from the session farms', async () => {
    const lists = recordRequests('GET', /\/v1\/employees$/);
    stubList([dto('Tural')]);
    const { table, user } = await openStaff('sahib@shoomla.az', 'f1', 'Tural');
    const reads = lists.filter((url) => !new URL(url).searchParams.has('similarTo'));
    expect(queryOf(reads[0]!)).toEqual([
      ['farmId', 'f1'],
      ['limit', '100'],
      ['page', '1'],
    ]);
    expect(cellsOf(rowOf(table, 'Tural')).slice(0, 4)).toEqual([
      'Tural',
      'Fəhlə · Kişi · Quba Bağı',
      `${m(70_000)}/ay`,
      '5',
    ]);
    await user.click(within(rowOf(table, 'Tural')).getByRole('button', { name: 'Tural' }));
    const dialog = await screen.findByRole('dialog', { name: 'Tural' });
    expect(detailRows(dialog)).toContain('Bağ | Quba Bağı');
  });

  test('C3-1: the mock answers the DTO keys (+ the BR extras), no `farmName`, `systemKey`, `canPayOut`', async () => {
    const list = (await send('sahib@shoomla.az', 'GET', '/employees?farmId=f1')).data as Record<
      string,
      unknown
    >[];
    const row = list.find((item) => item.id === 'emp-f1-1')!;
    expect(keysOf(row)).toEqual(
      [
        'id',
        'createdAt',
        'updatedAt',
        'farmId',
        'name',
        'surname',
        'position',
        'salary',
        'isDriver',
        'payMode',
        'dayRate',
        'hourRate',
        'payday',
        'gender',
        'active',
        'leftOn',
        'hiredOn',
        'payModeSince',
        'employmentBreaks',
        'cashPay',
        'cashReceive',
        'workEntryCount',
        'balance',
      ].toSorted(),
    );
    expect([row.cashPay, row.cashReceive]).toEqual([true, true]);
    expect(staffRowSchema.safeParse(row).success).toBe(true);
  });

  test('C3-2: the Operator gets no money keys; the registry and field-work schemas parse it', async () => {
    const list = (await send('operator@shoomla.az', 'GET', '/employees?farmId=f1')).data as Record<
      string,
      unknown
    >[];
    expect(list.length).toBeGreaterThan(0);
    for (const row of list) {
      expect(Object.keys(row)).not.toContain('salary');
      expect(Object.keys(row)).not.toContain('hourRate');
      expect(Object.keys(row)).not.toContain('dayRate');
      expect(staffRowSchema.safeParse(row).success).toBe(true);
      expect(employeeSchema.safeParse(row).success).toBe(true);
    }
  });

  test('C3-2: a row without the money keys shows «—» in «Ödəniş»', async () => {
    const { salary: _salary, ...noMoney } = dto('Tural');
    stubList([noMoney]);
    const { table } = await openStaff('sahib@shoomla.az', 'f1', 'Tural');
    expect(cellsOf(rowOf(table, 'Tural'))[2]).toBe('—');
  });

  test('C3-2 (field work): the pickers read `cashPay` / `cashReceive` as the kassa flags', () => {
    const parsed = employeeSchema.parse(dto('Tural', { cashPay: true, cashReceive: false }));
    expect([parsed.canPayOut, parsed.canReceive, parsed.hourRate, parsed.dayRate]).toEqual([
      true,
      false,
      null,
      null,
    ]);
  });

  test('C3-16: «Bütün bağlar» reads `farmId=all`, view only', async () => {
    const lists = recordRequests('GET', /\/v1\/employees$/);
    const { table } = await openStaff('sahib@shoomla.az', 'all');
    expect(lists.map((url) => new URL(url).searchParams.get('farmId'))).toContain('all');
    expect(screen.queryByRole('button', { name: 'Yeni işçi' })).toBeNull();
    expect(within(table).queryAllByRole('switch')).toHaveLength(0);
    expect(cellsOf(rowOf(table, 'Vasif Məmmədov'))[1]).toBe('Briqadir · Kişi · Şamaxı Bağı');
  });
});

describe('BW8c3 Agronomist (BR-14)', () => {
  test('C3-3: Sahə işləri asks no `/employees` for the Agronomist; the journal renders', async () => {
    const lists = recordRequests('GET', /\/v1\/employees$/);
    const answers = recordAnswers('GET', /\/v1\/work-entries$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('aqronom@shoomla.az');
    renderApp(MODULE_PATHS.fieldWork);
    await waitFor(() => expect(answers.some((answer) => answer.status === 200)).toBe(true));
    expect(await screen.findAllByRole('row')).not.toHaveLength(0);
    expect(lists).toEqual([]);
  });

  test('C3-3: the mock refuses the Agronomist the list (403)', async () => {
    expect((await send('aqronom@shoomla.az', 'GET', '/employees?farmId=f1')).status).toBe(403);
  });
});

describe('BW8c3 form', () => {
  test('C3-4: a monthly «Rauf», no surname or position: the create keys, no nulls', async () => {
    const posts = recordBodies('POST', /\/v1\/employees$/);
    const { user, dialog } = await openCreate();
    await user.type(field(dialog, /^Ad\b/), 'Rauf');
    await user.type(field(dialog, /^Aylıq maaş \(₼\)/), '800');
    await user.type(field(dialog, /^Ödəniş günləri/), '5');
    await user.type(field(dialog, /^İşə giriş tarixi/), '2026-09-01');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(
      [
        'clientUuid',
        'farmId',
        'name',
        'gender',
        'isDriver',
        'payMode',
        'salary',
        'payday',
        'hiredOn',
      ].toSorted(),
    );
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      name: 'Rauf',
      isDriver: false,
      payMode: 'MONTHLY',
      salary: 80_000,
      payday: '5',
      hiredOn: '2026-09-01',
    });
    for (const key of keysOf(posts[0]!.body))
      expect(declared('POST', '/v1/employees')).toContain(key);
  });

  test('C3-4: a monthly person without a hire day sends no `hiredOn` (the backend writes the farm today)', async () => {
    const posts = recordBodies('POST', /\/v1\/employees$/);
    const { user, dialog } = await openCreate();
    await user.type(field(dialog, /^Ad\b/), 'Rauf');
    await user.type(field(dialog, /^Aylıq maaş \(₼\)/), '800');
    await user.type(field(dialog, /^Ödəniş günləri/), '5');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).not.toContain('hiredOn');
    expect(Object.values(posts[0]!.body!)).not.toContain(null);
  });

  test('C3-4: a failed create retried from the same form carries the same `clientUuid`; one row', async () => {
    const posts = recordBodies('POST', /\/v1\/employees$/);
    let failed = false;
    server.use(
      http.post(`${v1}/employees`, () => {
        if (failed) return undefined;
        failed = true;
        return HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'Lost answer' } },
          { status: 500 },
        );
      }),
    );
    const { user, dialog } = await openCreate();
    await user.type(field(dialog, /^Ad\b/), 'Rauf');
    await user.type(field(dialog, /^Aylıq maaş \(₼\)/), '800');
    await user.type(field(dialog, /^Ödəniş günləri/), '5');
    const save = within(dialog).getByRole('button', { name: t('common.actions.add') });
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    await waitFor(() => expect(save).toHaveProperty('disabled', false));
    await user.click(save);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(posts[1]?.body).not.toBeNull());
    expect(posts[1]!.body!.clientUuid).toBe(posts[0]!.body!.clientUuid);
    expect(EMPLOYEES.filter((item) => item.name === 'Rauf' && item.surname === null)).toHaveLength(
      1,
    );
  });

  test('C3-5: a daily driver: `isDriver`, `DAILY`, `dayRate`; no `salary`, `payday`', async () => {
    const posts = recordBodies('POST', /\/v1\/employees$/);
    const { user, dialog } = await openCreate();
    await user.selectOptions(field(dialog, /^Növ/), 'DRIVER');
    await user.type(field(dialog, /^Ad\b/), 'Zaur');
    await user.type(field(dialog, /^Günəmuzd \(₼\/gün\)/), '40');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(
      ['clientUuid', 'farmId', 'name', 'gender', 'isDriver', 'payMode', 'dayRate'].toSorted(),
    );
    expect(posts[0]!.body).toMatchObject({ isDriver: true, payMode: 'DAILY', dayRate: 4000 });
  });

  test('C3-6: the full name of a live person: 422 `3.10.5-unique` without details names the typed name', async () => {
    server.use(
      http.post(`${v1}/employees`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'Taken', rule: '3.10.5-unique' } },
          { status: 422 },
        ),
      ),
    );
    const { user, dialog } = await openCreate();
    await user.type(field(dialog, /^Ad\b/), 'Elşən');
    await user.type(field(dialog, /^Soyad/), 'Quliyev');
    await user.type(field(dialog, /^Aylıq maaş \(₼\)/), '800');
    await user.type(field(dialog, /^Ödəniş günləri/), '5');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(
      await within(dialog).findByText(
        '«Elşən Quliyev» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
  });

  test('C3-7: an edit sends `farmId` (the row’s), `updatedAt` and the fields: the PATCH key set, no null `hiredOn`', async () => {
    const patches = recordBodies('PATCH', /\/v1\/employees\/emp-f1-1$/);
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Elşən Quliyev')).getByRole('button', {
        name: 'Redaktə et: Elşən Quliyev',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — işçi' });
    await user.clear(field(dialog, /^Vəzifə/));
    await user.type(field(dialog, /^Vəzifə/), 'Baş briqadir');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText('Elşən Quliyev yeniləndi')).toBeTruthy();
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    const body = patches[0]!.body!;
    expect(body).toMatchObject({ farmId: 'f1', position: 'Baş briqadir' });
    expect(typeof body.updatedAt).toBe('string');
    for (const key of keysOf(body)) expect(declared('PATCH', '/v1/employees/{id}')).toContain(key);
    expect(body.hiredOn).not.toBeNull();
  });

  test('C3-15: typing «Rauf Əliyev» asks `similarTo` with the full name', async () => {
    const lists = recordRequests('GET', /\/v1\/employees$/);
    const { user, dialog } = await openCreate();
    await user.type(field(dialog, /^Ad\b/), 'Rauf');
    await user.type(field(dialog, /^Soyad/), 'Əliyev');
    await waitFor(() =>
      expect(
        lists
          .map((url) => queryOf(url))
          .some(
            (query) =>
              JSON.stringify(query) ===
              JSON.stringify([
                ['farmId', 'f1'],
                ['similarTo', 'Rauf Əliyev'],
              ]),
          ),
      ).toBe(true),
    );
  });
});

describe('BW8c3 switch', () => {
  test('C3-8: switching a granted person off with a leave day drops both grants: «İcazə yoxdur»', async () => {
    const patches = recordBodies('PATCH', /\/v1\/employees\/emp-f1-1$/);
    const { table, user } = await openStaff();
    expect(cellsOf(rowOf(table, 'Elşən Quliyev'))[5]).toBe('verir, qəbul edir');
    await user.click(within(rowOf(table, 'Elşən Quliyev')).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Elşən Quliyev» deaktiv edilsin?' });
    await user.type(within(dialog).getByLabelText(/^İşdən çıxma tarixi/), '2026-10-20');
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Elşən Quliyev'))[4]).toBe('İşdən çıxıb · 20.10.2026'),
    );
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual(['active', 'farmId', 'leftOn', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', active: false, leftOn: '2026-10-20' });
    await waitFor(() => expect(cellsOf(rowOf(table, 'Elşən Quliyev'))[5]).toBe('İcazə yoxdur'));
  });

  test('C3-9: switching back on sends `{farmId, updatedAt, active: true}`, no `returnedOn`', async () => {
    const patches = recordBodies('PATCH', /\/v1\/employees\/emp-f2-3$/);
    const { table, user } = await openStaff('sahib@shoomla.az', 'f2', 'Vasif Məmmədov');
    await user.click(within(rowOf(table, 'Nərmin Testova')).getByRole('switch'));
    expect(await screen.findByText('Nərmin Testova — aktivləşdirildi')).toBeTruthy();
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual(['active', 'farmId', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f2', active: true });
  });
});

describe('BW8c3 detail and delete', () => {
  test('C3-10: «İş qeydləri» and «Balans» without the mock extras show «—»', async () => {
    stubList([dto('Tural')]);
    const { table, user } = await openStaff('sahib@shoomla.az', 'f1', 'Tural');
    await user.click(within(rowOf(table, 'Tural')).getByRole('button', { name: 'Tural' }));
    const dialog = await screen.findByRole('dialog', { name: 'Tural' });
    expect(within(dialog).getByText('İş qeydləri').parentElement?.textContent).toContain('—');
    expect(within(dialog).getByText('Balans').parentElement?.textContent).toBe('Balans—');
    expect(within(dialog).getByText('İş qeydləri').parentElement?.textContent).toBe('İş qeydləri—');
  });

  test('C3-11 (sync A2 F8): the impact read answers 404: the error, «Sil» off', async () => {
    server.use(
      http.get(`${v1}/employees/:id/delete-impact`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'No route' } }, { status: 404 }),
      ),
    );
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Elnur Məmmədov')).getByRole('button', { name: 'Elnur Məmmədov' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Elnur Məmmədov' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(
      await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', true);
  });

  test('C3-12: the delete sends the row’s `farmId`, not the header’s; 200 with the row', async () => {
    const created = await send('sahib@shoomla.az', 'POST', '/employees', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f2',
      name: 'Elnur',
      surname: 'Boş',
      gender: 'MALE',
      isDriver: false,
      payMode: 'MONTHLY',
      salary: 50_000,
      payday: '5',
    });
    expect(created.status).toBe(201);
    const row = created.data as Record<string, unknown>;
    // The f1 list answers the f2 row: only its own `farmId` can name its orchard.
    stubList([row]);
    const deletes = recordAnswers('DELETE', /\/v1\/employees\//);
    const { table, user } = await openStaff('sahib@shoomla.az', 'f1', 'Elnur Boş');
    await user.click(within(rowOf(table, 'Elnur Boş')).getByRole('button', { name: 'Elnur Boş' }));
    const detail = await screen.findByRole('dialog', { name: 'Elnur Boş' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', false),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText('Elnur Boş silindi')).toBeTruthy();
    expect(deletes).toHaveLength(1);
    expect(queryOf(deletes[0]!.url)).toEqual([['farmId', 'f2']]);
    expect(deletes[0]!.status).toBe(200);
    await waitFor(() =>
      expect((deletes[0]!.json as { data?: { id?: string } }).data?.id).toBe(row.id),
    );
  });

  test('C3-12: the mock refuses a delete without `farmId` (guard) and one naming another orchard (404)', async () => {
    expect((await send('sahib@shoomla.az', 'DELETE', '/employees/emp-f1-4')).status).toBe(422);
    expect((await send('sahib@shoomla.az', 'DELETE', '/employees/emp-f1-4?farmId=f2')).status).toBe(
      404,
    );
  });

  test('C3-13: a 422 `3.10.5-balance` on confirm shows the blocked text with the amount, «Sil» off', async () => {
    server.use(
      http.get(`${v1}/employees/:id/delete-impact`, () =>
        HttpResponse.json({ data: { linkedCount: 0, balance: null } }),
      ),
      http.delete(`${v1}/employees/:id`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Open balance',
              rule: '3.10.5-balance',
              // The backend's sign: positive = the orchard owes (FF-b-5); shown as the ledger's −80 000.
              details: { balance: 80_000 },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Rauf Hüseynov')).getByRole('button', { name: 'Rauf Hüseynov' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Rauf Hüseynov' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', false),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await within(dialog).findByText(/borc bağlanmamış qeyd silinmir/)).toBeTruthy();
    expect([...dialog.querySelectorAll('strong')].map((item) => item.textContent)).toContain(
      m(-80_000),
    );
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', true);
  });

  test('C3-13: the driver rule `3.10.5-driver` toasts the driver block', async () => {
    server.use(
      http.delete(`${v1}/employees/:id`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Driver',
              rule: '3.10.5-driver',
              details: { field: 'id' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { table, user } = await openStaff();
    await user.click(
      within(rowOf(table, 'Elnur Məmmədov')).getByRole('button', { name: 'Elnur Məmmədov' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Elnur Məmmədov' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', false),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText(t('registry.catalog.blocked.driverRefused'))).toBeTruthy();
  });

  test('C3-14: `includeDeleted` is refused by the guard', async () => {
    const answer = await send(
      'sahib@shoomla.az',
      'GET',
      '/employees?farmId=f1&includeDeleted=true',
    );
    expect(answer.status).toBe(422);
    expect(JSON.stringify(answer.error?.details)).toContain(
      'property includeDeleted should not exist',
    );
  });

  test('C3-17: the Manager may not delete (403); the Accountant deletes (200 with the row)', async () => {
    expect(
      (await send('menecer@shoomla.az', 'DELETE', '/employees/emp-f1-4?farmId=f1')).status,
    ).toBe(403);
    const created = await send('sahib@shoomla.az', 'POST', '/employees', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Səbinə',
      surname: 'Boş',
      gender: 'FEMALE',
      isDriver: false,
      payMode: 'MONTHLY',
      salary: 50_000,
      payday: '5',
    });
    const id = (created.data as { id: string }).id;
    const removed = await send('muhasib@shoomla.az', 'DELETE', `/employees/${id}?farmId=f1`);
    expect([removed.status, (removed.data as { id?: string } | undefined)?.id]).toEqual([200, id]);
  });

  test('C3-4 (mock): the same `clientUuid` again returns the row it created', async () => {
    const body = {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Tofiq',
      gender: 'MALE',
      isDriver: false,
      payMode: 'MONTHLY',
      salary: 50_000,
      payday: '5',
    };
    const first = await send('sahib@shoomla.az', 'POST', '/employees', body);
    const again = await send('sahib@shoomla.az', 'POST', '/employees', body);
    expect(first.status).toBe(201);
    expect((again.data as { id: string }).id).toBe((first.data as { id: string }).id);
    expect(EMPLOYEES.filter((item) => item.name === 'Tofiq')).toHaveLength(1);
  });
});

test('code review A2: a lost answer, then a corrected person: another clientUuid', async () => {
  server.use(http.post(`${v1}/employees`, () => HttpResponse.error()));
  const posts = recordBodies('POST', /\/v1\/employees$/);
  const { user, dialog } = await openCreate();
  await user.type(field(dialog, /^Ad\b/), 'Rauf');
  await user.type(field(dialog, /^Aylıq maaş \(₼\)/), '800');
  await user.type(field(dialog, /^Ödəniş günləri/), '5');
  const save = within(dialog).getByRole('button', { name: t('common.actions.add') });
  for (const count of [1, 2, 3]) {
    if (count === 3) await user.type(field(dialog, /^Aylıq maaş \(₼\)/), '0');
    await waitFor(() => expect(save).toHaveProperty('disabled', false));
    await user.click(save);
    await waitFor(() => expect(posts[count - 1]?.body).toBeTruthy());
  }
  const keys = posts.map((post) => post.body!.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
