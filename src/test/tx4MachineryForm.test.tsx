// TX4 «Texnika»: the add / edit machine modal and the machine types (inventory docs/inventory/drafts/tx4-machinery-form.md,
// behaviour table B4-1 .. B4-22; map wiki/prototype/Machinery Logic.md §7). The mock answers the backend's
// `POST /v1/machines`, `PATCH /v1/machines/{id}` and `POST /v1/machine-types` (machine.service.ts, machine-type.service.ts).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { todayIso } from '@/features/plantings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { addMachineType, MACHINES } from '@/mocks/machinery';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const YEAR = todayIso().slice(0, 4);

/** The JSON bodies of the matching requests, read as they leave. */
function bodies(method: string, path: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { count: () => seen.length, all: () => Promise.all(seen) };
}

function open(email = 'sahib@shoomla.az', farm = 'f1', path: string = MODULE_PATHS.machinery) {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(path);
}

type User = ReturnType<typeof open>['user'];

async function openAdd(user: User, button = 'Özügedən əlavə et', title = 'Yeni özügedən texnika') {
  await screen.findByRole('button', { name: /^Belarus MTZ-82/ });
  await user.click(await screen.findByRole('button', { name: button }));
  const dialog = await screen.findByRole('dialog', { name: title });
  // The type list is read on open.
  await waitFor(() =>
    expect(within(dialog).getByRole('combobox', { name: /^Növ/ })).not.toHaveValue(''),
  );
  return dialog;
}

const field = (dialog: HTMLElement, name: RegExp) => within(dialog).getByRole('textbox', { name });
const saveOf = (dialog: HTMLElement, name = 'Əlavə et') =>
  within(dialog).getByRole('button', { name });

async function fill(user: User, dialog: HTMLElement, name: RegExp, value: string) {
  const input = field(dialog, name);
  await user.clear(input);
  if (value) await user.type(input, value);
}

test('T1 B4-1: add opens with the tab’s class, its first type, this year, life 10, the save off, focus inside', async () => {
  const { user } = open();
  const dialog = await openAdd(user);
  const classes = within(dialog).getByRole('radiogroup', { name: 'Sinif' });
  expect(within(classes).getByRole('radio', { name: /^Özügedən/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(within(dialog).getByRole('combobox', { name: /^Növ/ })).toHaveValue('mt-f1-TRACTOR');
  expect(field(dialog, /^Alış ili/)).toHaveValue(YEAR);
  expect(field(dialog, /^Faydalı ömür/)).toHaveValue('10');
  expect(field(dialog, /^Ad/)).toHaveValue('');
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  expect(dialog.contains(document.activeElement)).toBe(true);
});

test('T2 B4-2: the save rule (2 trimmed characters, price > 0); a click on the grey button sends nothing', async () => {
  const posts = recordRequests('POST', /\/v1\/machines$/);
  const { user } = open();
  const dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'A');
  await fill(user, dialog, /^Alış qiyməti/, '100');
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  await user.click(saveOf(dialog));
  await fill(user, dialog, /^Ad/, ' AB ');
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'false');
  for (const [price, off] of [
    ['0', 'true'],
    ['-5', 'true'],
    ['0.5', 'false'],
    ['0,5', 'false'],
  ] as const) {
    await fill(user, dialog, /^Alış qiyməti/, price);
    expect(saveOf(dialog)).toHaveAttribute('aria-disabled', off);
  }
  expect(posts).toEqual([]);
});

test('T3 B4-3, B4-4: a typed form asks on Escape and «İmtina» (owner Q717 a); «Bəli, bağla» closes; the next open is fresh', async () => {
  const { user } = open();
  let dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'Köhnə');
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(await screen.findByRole('dialog', { name: 'Yeni özügedən texnika' })).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'İmtina' }));
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  dialog = await openAdd(user);
  expect(field(dialog, /^Ad/)).toHaveValue('');
});

test('T4 B4-5, B4-6: the class chip switches the type and the fields; an implement sends its own type and no engine field', async () => {
  const sent = bodies('POST', /\/v1\/machines$/);
  const { user } = open();
  const dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'TX4 Kotan');
  await fill(user, dialog, /^Alış qiyməti/, '1200');
  await fill(user, dialog, /^Cari sayğac/, '50');
  await user.click(within(dialog).getByRole('radio', { name: /^Aqreqat/ }));
  expect(await screen.findByRole('dialog', { name: 'Yeni aqreqat' })).toBe(dialog);
  expect(within(dialog).getByRole('combobox', { name: /^Növ/ })).toHaveValue('mt-f1-PLOUGH');
  expect(field(dialog, /^Ad/)).toHaveValue('TX4 Kotan');
  expect(field(dialog, /^Alış qiyməti/)).toHaveValue('1200');
  for (const name of [/^Cari sayğac/, /^Növbəti baxım/, /^Yanacaq norması/])
    expect(within(dialog).queryByRole('textbox', { name })).toBeNull();
  expect(within(dialog).queryByRole('combobox', { name: /^Sürücü/ })).toBeNull();
  expect(field(dialog, /^Çiləyici baraban tutumu/)).toBeVisible();
  await user.click(saveOf(dialog));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const [body] = await sent.all();
  expect(body).toMatchObject({
    farmId: 'f1',
    name: 'TX4 Kotan',
    machineClass: 'IMPLEMENT',
    typeId: 'mt-f1-PLOUGH',
    buyPrice: 120_000,
    buyYear: Number(YEAR),
    lifeYears: 10,
  });
  for (const key of ['baseHoursMilli', 'nextServiceMilli', 'driverId', 'fuelNormMilli'])
    expect(body).not.toHaveProperty(key);
  expect(typeof body!.clientUuid).toBe('string');
});

test('T5 B4-7, B4-8: «+ yeni növ» empty / existing / new / 422 clash', async () => {
  const posts = recordRequests('POST', '/v1/machine-types');
  const { user } = open();
  const dialog = await openAdd(user);
  await user.click(within(dialog).getByRole('radio', { name: /^Aqreqat/ }));
  const type = within(dialog).getByRole('combobox', { name: /^Növ/ });
  const input = field(dialog, /yeni növ əlavə et/);
  const add = within(dialog).getByRole('button', { name: 'Əlavə' });
  await user.click(add);
  expect(posts).toEqual([]);
  await user.selectOptions(type, 'mt-f1-SEEDER');
  await user.type(input, ' kotan ');
  await user.click(add);
  expect(type).toHaveValue('mt-f1-PLOUGH');
  expect(posts).toEqual([]);
  await user.clear(input);
  await user.type(input, ' Mala ');
  await user.click(add);
  await waitFor(() => expect(posts).toHaveLength(1));
  await waitFor(() =>
    expect(within(type).getByRole('option', { selected: true })).toHaveTextContent('Mala'),
  );
  const labels = within(type)
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(labels.slice(-2)).toEqual(['Mala', 'Digər']);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeVisible();
  expect(input).toHaveValue('');
  // Another user adds «Frez 2» meanwhile: the POST answers 422 unique, the list is read again and the row picked.
  const other = addMachineType('f1', 'IMPLEMENT', 'Frez 2');
  await user.type(input, 'frez 2');
  await user.click(add);
  await waitFor(() => expect(type).toHaveValue(other.id));
  expect(posts).toHaveLength(2);
});

test('T6 B4-9, B4-10: purchase year and useful life: defaults and the backend’s rules on the field', async () => {
  const sent = bodies('POST', /\/v1\/machines$/);
  const { user } = open();
  let dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'TX4 İl');
  await fill(user, dialog, /^Alış qiyməti/, '100');
  await fill(user, dialog, /^Alış ili/, '2099');
  await user.click(saveOf(dialog));
  expect(
    await within(dialog).findByText(`Alış ili 1900 – ${YEAR} arasında olmalıdır`),
  ).toBeVisible();
  await fill(user, dialog, /^Alış ili/, '1949');
  for (const life of ['2.5', '150']) {
    await fill(user, dialog, /^Faydalı ömür/, life);
    await user.click(saveOf(dialog));
    expect(
      await within(dialog).findByText('Faydalı ömür 1 – 100 arası tam il olmalıdır'),
    ).toBeVisible();
  }
  expect(sent.count()).toBe(0);
  await fill(user, dialog, /^Faydalı ömür/, '0');
  await user.click(saveOf(dialog));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'TX4 Boş');
  await fill(user, dialog, /^Alış qiyməti/, '100');
  await fill(user, dialog, /^Alış ili/, '');
  await fill(user, dialog, /^Faydalı ömür/, '');
  await user.click(saveOf(dialog));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const [first, second] = await sent.all();
  expect(first).toMatchObject({ buyYear: 1949, lifeYears: 10 });
  expect(second).toMatchObject({ buyYear: Number(YEAR), lifeYears: 10 });
});

test('T7 B4-11 .. B4-13: driver search, Escape in the list, the full staff form; an empty list shows the hint', async () => {
  const { user } = open();
  const dialog = await openAdd(user);
  const driver = within(dialog).getByRole('combobox', { name: /^Sürücü/ });
  await user.type(driver, 'elnur');
  expect(
    await screen.findByRole('option', { name: 'Elnur Məmmədov · 8 ₼/motor-saat' }),
  ).toBeVisible();
  await user.clear(driver);
  await user.type(driver, 'kamran');
  await user.click(
    await screen.findByRole('option', { name: 'Kamran Əliyev · günəmuzd 40 ₼/gün' }),
  );
  expect(driver).toHaveValue('Kamran Əliyev · günəmuzd 40 ₼/gün');
  await user.clear(driver);
  await user.type(driver, 'zzz');
  // Only the add row (P:11160); the type select's own options are not the list.
  expect(within(await screen.findByRole('listbox')).queryAllByRole('option')).toEqual([]);
  await user.keyboard('{Escape}');
  expect(screen.getByRole('dialog', { name: 'Yeni özügedən texnika' })).toBeVisible();
  await user.type(driver, 'z');
  await user.click(
    await screen.findByRole('button', { name: '+ Yeni işçi əlavə et… (tam forma)' }),
  );
  expect(await screen.findByRole('dialog', { name: 'Yeni işçi' })).toBeVisible();
});

test('T7 B4-11: no driver on the orchard: the list says where to mark one', async () => {
  server.use(
    http.get(`${v1}/employees`, () =>
      HttpResponse.json({
        data: [],
        meta: { requestId: 'r', page: 1, limit: 100, total: 0, totalCapped: false },
      }),
    ),
  );
  const { user } = open();
  const dialog = await openAdd(user);
  await user.type(within(dialog).getByRole('combobox', { name: /^Sürücü/ }), 'a');
  expect(
    await screen.findByText('— siyahı boşdur: Reyestr → İşçilər-də «Sürücü» işarəsi qoyun'),
  ).toBeVisible();
});

test('T8 B4-14: a double click writes one machine; the dialog closes, the toast, the row in the list', async () => {
  const posts = recordRequests('POST', /\/v1\/machines$/);
  const { user } = open();
  const dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'TX4 Yeni');
  await fill(user, dialog, /^Alış qiyməti/, '45000');
  await user.dblClick(saveOf(dialog));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(posts).toHaveLength(1);
  expect(await screen.findByText('Texnika əlavə olundu')).toBeVisible();
  expect(await screen.findByRole('button', { name: /^TX4 Yeni/ })).toBeVisible();
  expect(
    db.auditLog.some((row) => row.operation === 'machine_created' && row.farmId === 'f1'),
  ).toBe(true);
});

test.each([
  [422, 'driver'],
  [403, 'forbidden'],
  [500, 'generic'],
] as const)('T8 B4-15: the add answers %s: the dialog stays', async (status, kind) => {
  server.use(
    http.post(`${v1}/machines`, () =>
      HttpResponse.json(
        {
          error: {
            code: status === 422 ? 'VALIDATION' : status === 403 ? 'FORBIDDEN_SCOPE' : 'INTERNAL',
            message: 'x',
            ...(status === 422 && { rule: '3.10.5-fk', details: { field: 'driverId' } }),
          },
        },
        { status },
      ),
    ),
  );
  const { user } = open();
  const dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'TX4 Xəta');
  await fill(user, dialog, /^Alış qiyməti/, '100');
  await user.click(saveOf(dialog));
  const text = {
    driver: 'Seçilən işçi bu bağın aktiv sürücüsü deyil',
    forbidden: 'Bu əməliyyat üçün icazəniz yoxdur.',
    generic: 'Xəta baş verdi. Yenidən cəhd edin.',
  }[kind];
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.getByRole('dialog', { name: 'Yeni özügedən texnika' })).toBeVisible();
  await waitFor(() => expect(saveOf(dialog)).toBeEnabled());
});

test('T8 B4-22: the Menecer adds', async () => {
  const { user } = open('menecer@shoomla.az');
  const dialog = await openAdd(user);
  await fill(user, dialog, /^Ad/, 'TX4 Menecer');
  await fill(user, dialog, /^Alış qiyməti/, '100');
  await user.click(saveOf(dialog));
  expect(await screen.findByRole('button', { name: /^TX4 Menecer/ })).toBeVisible();
});

async function openEdit(user: User) {
  // The card stays open after the dialog closes: the row is clicked only to open it.
  if (!screen.queryByRole('region', { name: 'Belarus MTZ-82' }))
    await user.click(await screen.findByRole('button', { name: /^Belarus MTZ-82/ }));
  const card = await screen.findByRole('region', { name: 'Belarus MTZ-82' });
  await user.click(await within(card).findByRole('button', { name: 'Redaktə' }));
  return screen.findByRole('dialog', { name: 'Belarus MTZ-82 — redaktə' });
}

test('T9 B4-16, B4-17: edit prefilled; no change writes nothing; changed keys only, emptied → null, one PATCH', async () => {
  const sent = bodies('PATCH', /\/v1\/machines\/mc-f1-mtz82$/);
  const { user } = open();
  let dialog = await openEdit(user);
  expect(
    within(dialog).getByText(/^Ad, sinif, alış qiyməti və başlanğıc sayğac dəyişmir/),
  ).toBeVisible();
  expect(field(dialog, /^Növbəti baxım/)).toHaveValue('3250');
  expect(field(dialog, /^Yanacaq norması/)).toHaveValue('8');
  expect(field(dialog, /^Çiləyici baraban tutumu/)).toHaveValue('');
  expect(within(dialog).getByRole('combobox', { name: /^Sürücü/ })).toHaveValue(
    'Elnur Məmmədov · 8 ₼/motor-saat',
  );
  expect(within(dialog).queryByRole('textbox', { name: /^Ad/ })).toBeNull();
  await user.click(saveOf(dialog, 'Yadda saxla'));
  expect(await screen.findByText('Dəyişiklik yoxdur')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(sent.count()).toBe(0);

  dialog = await openEdit(user);
  await fill(user, dialog, /^Növbəti baxım/, '');
  await fill(user, dialog, /^Yanacaq norması/, '7,5');
  fireEvent.change(within(dialog).getByLabelText(/^Müayinə/), {
    target: { value: '2026-12-20' },
  });
  await user.dblClick(saveOf(dialog, 'Yadda saxla'));
  expect(await screen.findByText('Texnika yeniləndi')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const all = await sent.all();
  expect(all).toHaveLength(1);
  expect(all[0]).toEqual({
    farmId: 'f1',
    updatedAt: expect.any(String) as string,
    nextServiceMilli: null,
    fuelNormMilli: 7500,
    inspectionDueOn: '2026-12-20',
  });
  const row = db.auditLog.find((item) => item.operation === 'machine_updated');
  expect(row?.diff).toEqual(
    expect.arrayContaining([
      { field: 'nextServiceMilli', old: 3_250_000, new: null },
      { field: 'fuelNormMilli', old: 8000, new: 7500 },
    ]),
  );
});

test('T9 B4-18: the edit answers 409: the conflict text, the dialog stays', async () => {
  server.use(
    http.patch(`${v1}/machines/:id`, () =>
      HttpResponse.json(
        { error: { code: 'STALE_UPDATE', message: 'The machine was changed after you read it' } },
        { status: 409 },
      ),
    ),
  );
  const { user } = open();
  const dialog = await openEdit(user);
  await fill(user, dialog, /^Növbəti baxım/, '4000');
  await user.click(saveOf(dialog, 'Yadda saxla'));
  expect(
    await screen.findByText(
      'Qeyd başqa istifadəçi tərəfindən dəyişdirilib — siyahını yeniləyib yenidən cəhd edin.',
    ),
  ).toBeVisible();
  expect(screen.getByRole('dialog', { name: 'Belarus MTZ-82 — redaktə' })).toBeVisible();
});

test('T10 B4-19: «+ Yeni texnika əlavə et…» in the expense drawer: the new machine is selected there', async () => {
  const { user } = open();
  await user.click(await screen.findByRole('button', { name: /^Belarus MTZ-82/ }));
  const card = await screen.findByRole('region', { name: 'Belarus MTZ-82' });
  await user.click(await within(card).findByRole('button', { name: 'Xərc yaz' }));
  const drawer = await screen.findByRole('dialog', { name: 'Yeni məsrəf' });
  const select = await within(drawer).findByRole('combobox', { name: /^Texnika/ });
  await user.selectOptions(select, '+ Yeni texnika əlavə et…');
  const dialog = await screen.findByRole('dialog', { name: 'Yeni özügedən texnika' });
  await fill(user, dialog, /^Ad/, 'TX4 Xərcdən');
  await fill(user, dialog, /^Alış qiyməti/, '100');
  await user.click(saveOf(dialog));
  await waitFor(() =>
    expect(within(select).getByRole('option', { selected: true })).toHaveTextContent(
      /^TX4 Xərcdən/,
    ),
  );
  expect(MACHINES.some((machine) => machine.name === 'TX4 Xərcdən')).toBe(true);
});

test('T11 B4-20: Tab order inside the add modal', async () => {
  const { user } = open();
  const dialog = await openAdd(user);
  const inside = within(dialog);
  const order = [
    inside.getByRole('radio', { name: /^Özügedən/ }),
    inside.getByRole('radio', { name: /^Aqreqat/ }),
    field(dialog, /^Ad/),
    inside.getByRole('combobox', { name: /^Növ/ }),
    field(dialog, /yeni növ əlavə et/),
    inside.getByRole('button', { name: 'Əlavə' }),
    field(dialog, /^Model/),
    field(dialog, /^Alış ili/),
    field(dialog, /^Alış qiyməti/),
    field(dialog, /^Faydalı ömür/),
    field(dialog, /^Cari sayğac/),
    field(dialog, /^Növbəti baxım/),
    field(dialog, /^Yanacaq norması/),
    inside.getByLabelText(/^Müayinə/),
    field(dialog, /^Çiləyici baraban tutumu/),
    inside.getByRole('combobox', { name: /^Sürücü/ }),
    // The open driver list's add row is no Tab stop (SS1, TX gate G-3): Tab leaves «Sürücü» for the footer.
    inside.getByRole('button', { name: 'İmtina' }),
    saveOf(dialog),
  ];
  order[0]!.focus();
  for (const [index, element] of order.entries()) {
    if (index === 0) continue;
    await user.tab();
    expect(document.activeElement === element ? index : `stop ${String(index)} missed`).toBe(index);
  }
});

// The mock's writes as the backend answers them.
const SAHIB = 'sahib@shoomla.az';
async function call(email: string, method: string, path: string, body: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown>;
    error?: { code: string; rule?: string; details?: unknown };
  };
  return { status: response.status, ...json };
}
const create = (over: Record<string, unknown> = {}, email = SAHIB) =>
  call(email, 'POST', '/machines', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    name: 'Mock',
    machineClass: 'SELF_PROPELLED',
    typeId: 'mt-f1-TRACTOR',
    buyPrice: 100,
    ...over,
  });

test('T12 mock create: the backend’s 422s, 403, the replay and the journal row', async () => {
  const thisYear = Number(YEAR);
  expect((await create({ buyYear: thisYear + 1 })).error).toMatchObject({
    rule: '3.12.5-card',
    details: { field: 'buyYear', thisYear },
  });
  for (const over of [
    { buyPrice: 0 },
    { lifeYears: 0 },
    { lifeYears: 2.5 },
    { name: '  ' },
    { buyYear: 1899 },
  ])
    expect((await create(over)).status).toBe(422);
  expect(
    (await create({ machineClass: 'IMPLEMENT', typeId: 'mt-f1-PLOUGH', baseHoursMilli: 5 })).error,
  ).toMatchObject({ rule: '3.12.5-implement', details: { fields: ['baseHoursMilli'] } });
  expect((await create({ typeId: 'mt-f1-PLOUGH' })).error).toMatchObject({
    details: { field: 'typeId' },
  });
  expect((await create({ driverId: 'emp-f1-1' })).error).toMatchObject({
    details: { field: 'driverId' },
  });
  for (const email of ['operator@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az'])
    expect((await create({}, email)).error?.code).toBe('FORBIDDEN_SCOPE');
  const clientUuid = crypto.randomUUID();
  const first = await create({ clientUuid, name: '  Yeni  ', driverId: 'emp-f1-3' });
  expect(first.status).toBe(201);
  expect(first.data).toMatchObject({ name: 'Yeni', driverId: 'emp-f1-3', lifeYears: 10 });
  expect((await create({ clientUuid })).data?.id).toBe(first.data?.id);
  expect(MACHINES.filter((machine) => machine.name === 'Yeni')).toHaveLength(1);
  expect(
    db.auditLog.filter(
      (row) => row.operation === 'machine_created' && row.sourceEntityId === first.data?.id,
    ),
  ).toHaveLength(1);
  expect((await create({ name: 'Yeni' }, 'menecer@shoomla.az')).status).toBe(201);
});

test('T12 mock patch: stale 409, class 422, null clears, a missing key kept, the diff with old values', async () => {
  const mtz = MACHINES.find((machine) => machine.id === 'mc-f1-mtz82')!;
  const patch = (body: Record<string, unknown>) =>
    call(SAHIB, 'PATCH', '/machines/mc-f1-mtz82', { farmId: 'f1', ...body });
  expect((await patch({ updatedAt: '2020-01-01T00:00:00.000Z', model: 'x' })).status).toBe(409);
  expect(
    (await patch({ updatedAt: mtz.updatedAt, machineClass: 'IMPLEMENT' })).error,
  ).toMatchObject({ rule: '3.12.5-class' });
  const done = await patch({ updatedAt: mtz.updatedAt, nextServiceMilli: null, driverId: null });
  expect(done.status).toBe(200);
  expect(done.data).toMatchObject({ nextServiceMilli: null, driverId: null, fuelNormMilli: 8000 });
  expect(db.auditLog.at(-1)).toMatchObject({
    operation: 'machine_updated',
    diff: [
      { field: 'nextServiceMilli', old: 3_250_000, new: null },
      { field: 'driverId', old: 'emp-f1-3', new: null },
    ],
  });
  expect(
    (
      await call('menecer@shoomla.az', 'PATCH', '/machines/mc-f1-mtz82', {
        farmId: 'f1',
        updatedAt: mtz.updatedAt,
      })
    ).status,
  ).toBe(200);
});

test('T12 mock machine types: trimmed, unique by the catalogue key in the class, blank 422, Baxış 403', async () => {
  const type = (name: string, machineClass = 'IMPLEMENT', email = SAHIB) =>
    call(email, 'POST', '/machine-types', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      machineClass,
      name,
    });
  const made = await type('  Mulçer ');
  expect(made.status).toBe(201);
  expect(made.data).toMatchObject({ name: 'Mulçer', machineClass: 'IMPLEMENT', systemKey: null });
  expect((await type('mulcer')).error).toMatchObject({ rule: '3.10.5-unique' });
  expect((await type('Mulçer', 'SELF_PROPELLED')).status).toBe(201);
  expect((await type('   ')).status).toBe(422);
  expect((await type('Başqa', 'IMPLEMENT', 'baxis@shoomla.az')).error?.code).toBe(
    'FORBIDDEN_SCOPE',
  );
  expect(db.auditLog.filter((row) => row.operation === 'machine_type_created')).toHaveLength(2);
});
