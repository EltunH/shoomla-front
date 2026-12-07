// TX5 «Texnika»: the service modal «{ad} — baxım qeydi» and the delete confirm «Texnikanı sil?» (inventory
// docs/inventory/drafts/tx5-machinery-service-delete.md, behaviour table B5-1 .. B5-21; map wiki/prototype/Machinery
// Logic.md §8, §9). The mock answers the backend's `POST /v1/machines/{id}/services` and `DELETE /v1/machines/{id}`
// (machine.service.ts:238-378).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { fromScaled, MILLI } from '@/features/field-work';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { MACHINES } from '@/mocks/machinery';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { formatUpTo } from '@/shared/lib/format';

/** Hours as the box prints them, its no-break group space read as the text matcher normalises it. */
const hoursText = (value: number) => formatUpTo(value, 1).replace(/\s/g, ' ');
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MTZ = 'mc-f1-mtz82';
const TITLE = 'Belarus MTZ-82 — baxım qeydi';

function open(email = SAHIB, farm = 'f1', query = '') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(`${MODULE_PATHS.machinery}${query}`);
}
type User = ReturnType<typeof open>['user'];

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

async function call(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown> & { figures?: { counterMilli: number | null } };
    error?: { code: string; message?: string; rule?: string; details?: unknown };
  };
  return { status: response.status, ...json };
}
const counterOf = async (id = MTZ) =>
  (await call(SAHIB, 'GET', `/machines/${id}?farmId=f1`)).data!.figures!.counterMilli!;

async function cardOf(user: User, name = 'Belarus MTZ-82') {
  if (!screen.queryByRole('region', { name }))
    await user.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }));
  return screen.findByRole('region', { name });
}

async function openService(user: User) {
  const card = await cardOf(user);
  await user.click(await within(card).findByRole('button', { name: 'Baxım yaz' }));
  const dialog = await screen.findByRole('dialog', { name: TITLE });
  await waitFor(() => expect(field(dialog, /^Sayğac/)).not.toHaveValue(''));
  return dialog;
}

const field = (dialog: HTMLElement, name: RegExp) => within(dialog).getByRole('textbox', { name });
const dateOf = (dialog: HTMLElement) => within(dialog).getByLabelText(/^Tarix/);
const saveOf = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: 'Baxımı yaz' });

async function fill(user: User, dialog: HTMLElement, name: RegExp, value: string) {
  const input = field(dialog, name);
  await user.clear(input);
  if (value) await user.type(input, value);
}

test('T1 B5-1: the service modal opens prefilled from the detail, focus on the date', async () => {
  const counter = await counterOf();
  const { user } = open();
  const dialog = await openService(user);
  expect(dateOf(dialog)).toHaveValue(todayIso());
  expect(dateOf(dialog)).toHaveAttribute('max', todayIso());
  expect(field(dialog, /^Sayğac/)).toHaveValue(fromScaled(counter, MILLI));
  expect(field(dialog, /^Nə edildi/)).toHaveValue('');
  expect(field(dialog, /^Nə edildi/)).toHaveAttribute(
    'placeholder',
    'məs. yağ + filtr dəyişdirildi',
  );
  expect(field(dialog, /^Növbəti baxım/)).toHaveValue('3250');
  expect(field(dialog, /^Növbəti baxım/)).toHaveAttribute('placeholder', 'məs. cari + 250');
  expect(
    within(dialog).getByText(/^Baxımın PULU buradan yazılmır — xərci Məsrəfdə «Texnika» seçərək/),
  ).toBeVisible();
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  expect(document.activeElement).toBe(dateOf(dialog));
});

test('T2 B5-2 .. B5-7: the save rule, the counter error, the next-service floor, a future day', async () => {
  const counter = await counterOf();
  const posts = recordRequests('POST', /\/services$/);
  const { user } = open();
  const dialog = await openService(user);
  // B5-2: the note trimmed, 3 at least.
  await fill(user, dialog, /^Nə edildi/, 'ab');
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  await user.click(saveOf(dialog));
  await fill(user, dialog, /^Nə edildi/, ' abc ');
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'false');
  // B5-3: the counter 0 or empty.
  for (const value of ['0', '']) {
    await fill(user, dialog, /^Sayğac/, value);
    expect(within(dialog).getByText('Sayğac (motor-saat) yazılmalıdır.')).toBeVisible();
    expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  }
  // B5-4: below the machine's counter, the next empty: on.
  await fill(user, dialog, /^Sayğac/, '3100,5');
  await fill(user, dialog, /^Növbəti baxım/, '');
  expect(within(dialog).queryByText(/yazılmalıdır|böyük olmalıdır/)).toBeNull();
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'false');
  // B5-5: the next at the machine's counter: the floor text; above it: on.
  const cur = counter / MILLI;
  await fill(user, dialog, /^Növbəti baxım/, String(cur));
  const floor = hoursText(cur);
  expect(
    within(dialog).getByText(
      `Növbəti baxım ${floor} saatdan böyük olmalıdır — texnika artıq ${floor} saat işləyib.`,
    ),
  ).toBeVisible();
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  await fill(user, dialog, /^Növbəti baxım/, String(cur + 192));
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'false');
  // B5-6: a day after today: the field message, off (backend M-6).
  fireEvent.change(dateOf(dialog), { target: { value: addDaysIso(todayIso(), 1) } });
  expect(within(dialog).getByText('Tarix bu gündən sonra ola bilməz.')).toBeVisible();
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  // B5-7: no date: off.
  fireEvent.change(dateOf(dialog), { target: { value: '' } });
  expect(saveOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  await user.click(saveOf(dialog));
  expect(posts).toEqual([]);
});

test('T3 B5-8: Escape closes the clean service modal (owner Q717 a); «İmtina» closes, focus back on «Baxım yaz»', async () => {
  const { user } = open();
  await openService(user);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const dialog = await openService(user);
  await user.click(within(dialog).getByRole('button', { name: 'İmtina' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Baxım yaz'));
});

test('T4 B5-9: one POST on a double click, milli values; the toast, the card target and the Baxım tab refetched', async () => {
  const sent = bodies('POST', new RegExp(`/v1/machines/${MTZ}/services$`));
  const { user } = open();
  const dialog = await openService(user);
  await fill(user, dialog, /^Sayğac/, '3100,5');
  await fill(user, dialog, /^Nə edildi/, ' abc ');
  await fill(user, dialog, /^Növbəti baxım/, '3400,5');
  await user.dblClick(saveOf(dialog));
  expect(await screen.findByText('Baxım qeydə alındı')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const all = await sent.all();
  expect(all).toHaveLength(1);
  expect(all[0]).toEqual({
    clientUuid: expect.any(String) as string,
    farmId: 'f1',
    serviceOn: todayIso(),
    atHoursMilli: 3_100_500,
    note: 'abc',
    nextServiceMilli: 3_400_500,
  });
  const card = await cardOf(user);
  expect(await within(card).findByText(/hədəf 3\s400,5 saat/)).toBeVisible();
  await user.click(within(card).getByRole('tab', { name: 'Baxım' }));
  const rows = await within(card).findAllByRole('row');
  expect(rows[1]).toHaveTextContent(/abc.*3\s100,5 saat.*3\s400,5 saat/);
  expect(
    db.auditLog.filter((row) => row.operation === 'machine_serviced' && row.sourceEntityId === MTZ),
  ).toHaveLength(1);
});

test('T4 B5-10: an empty «Növbəti baxım» is not sent and the target stays', async () => {
  const sent = bodies('POST', /\/services$/);
  const { user } = open();
  const dialog = await openService(user);
  await fill(user, dialog, /^Nə edildi/, 'filtr');
  await fill(user, dialog, /^Növbəti baxım/, '');
  await user.click(saveOf(dialog));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const [body] = await sent.all();
  expect(body).not.toHaveProperty('nextServiceMilli');
  expect(MACHINES.find((machine) => machine.id === MTZ)?.nextServiceMilli).toBe(3_250_000);
});

const refusal = (status: number, error: Record<string, unknown>) =>
  HttpResponse.json({ error: { message: 'x', ...error } }, { status });

test.each([
  [
    'floor',
    refusal(422, {
      code: 'VALIDATION',
      rule: '3.12.5-next-service',
      details: { field: 'nextServiceMilli', floorMilli: 3_300_000 },
    }),
    `Növbəti baxım ${hoursText(3300)} saatdan böyük olmalıdır — texnika artıq ${hoursText(3300)} saat işləyib.`,
  ],
  [
    'note',
    refusal(422, { code: 'VALIDATION', details: [{ field: 'note', constraints: ['x'] }] }),
    'Ən azı 3 simvol yazın.',
  ],
  [
    'day',
    refusal(422, {
      code: 'VALIDATION',
      rule: '3.0.9-3',
      details: { field: 'serviceOn', today: '2026-01-01' },
    }),
    'Tarix bu gündən sonra ola bilməz.',
  ],
  ['403', refusal(403, { code: 'FORBIDDEN_SCOPE' }), 'Bu əməliyyat üçün icazəniz yoxdur.'],
  ['500', refusal(500, { code: 'INTERNAL' }), 'Xəta baş verdi. Yenidən cəhd edin.'],
] as const)(
  'T5 B5-11: the service answers %s: its text, the modal stays',
  async (_kind, answer, text) => {
    server.use(http.post(`${v1}/machines/:id/services`, () => answer));
    const { user } = open();
    const dialog = await openService(user);
    await fill(user, dialog, /^Nə edildi/, 'abc');
    await fill(user, dialog, /^Növbəti baxım/, '');
    await user.click(saveOf(dialog));
    expect(await screen.findByText(text)).toBeVisible();
    expect(screen.getByRole('dialog', { name: TITLE })).toBeVisible();
    await waitFor(() => expect(saveOf(dialog)).not.toHaveAttribute('aria-busy', 'true'));
  },
);

async function openDelete(user: User) {
  const card = await cardOf(user);
  await user.click(await within(card).findByRole('button', { name: 'Texnikanı sil' }));
  return screen.findByRole('dialog', { name: 'Texnikanı sil?' });
}
const removeOf = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: 'Sil' });

test('T6 B5-13, B5-15, B5-16: the delete confirm needs a 3+ reason; Escape stays; one DELETE with the reason', async () => {
  const deletes = recordRequests('DELETE', new RegExp(`/v1/machines/${MTZ}$`));
  const { user } = open();
  const dialog = await openDelete(user);
  expect(
    within(dialog).getByText(
      'Belarus MTZ-82 reyestrdən silinəcək. Ona bağlı iş qeydləri və xərclər jurnallarda qalır (kağız-dəftər prinsipi) — yalnız kart itir.',
    ),
  ).toBeVisible();
  const reason = within(dialog).getByRole('textbox', { name: /^Silmə səbəbi/ });
  expect(document.activeElement).toBe(reason);
  expect(reason).toHaveAttribute('placeholder', 'məs. səhv yaradılıb');
  expect(removeOf(dialog)).toBeDisabled();
  await user.type(reason, ' ab ');
  expect(removeOf(dialog)).toBeDisabled();
  // A typed reason asks before closing (owner Q717 a); «Formaya qayıt» keeps it.
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(await screen.findByRole('dialog', { name: 'Texnikanı sil?' })).toBeVisible();
  await user.type(reason, 'c');
  expect(removeOf(dialog)).toBeEnabled();
  await user.dblClick(removeOf(dialog));
  expect(await screen.findByText('Texnika silindi')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(deletes).toHaveLength(1);
  expect(new URL(deletes[0]!).searchParams.get('reason')).toBe('ab c');
  expect(new URL(deletes[0]!).searchParams.get('farmId')).toBe('f1');
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Belarus MTZ-82/ })).toBeNull());
  expect(screen.queryByRole('region', { name: 'Belarus MTZ-82' })).toBeNull();
});

test('T6 B5-14: the delete is busy while it runs', async () => {
  const release = holdRequests('delete', `/v1/machines/${MTZ}`);
  const { user } = open();
  const dialog = await openDelete(user);
  await user.type(within(dialog).getByRole('textbox', { name: /^Silmə səbəbi/ }), 'satılıb');
  await user.click(removeOf(dialog));
  await waitFor(() => expect(removeOf(dialog)).toHaveAttribute('aria-busy', 'true'));
  expect(within(dialog).getByRole('button', { name: 'İmtina' })).toBeDisabled();
  release();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test.each([
  [
    'reason',
    refusal(422, { code: 'VALIDATION', details: [{ field: 'reason', constraints: ['x'] }] }),
    'Səbəb ən azı 3 simvol olmalıdır.',
    true,
  ],
  ['403', refusal(403, { code: 'FORBIDDEN_SCOPE' }), 'Bu əməliyyat üçün icazəniz yoxdur.', true],
  ['404', refusal(404, { code: 'NOT_FOUND' }), 'Qeyd tapılmadı.', false],
  ['500', refusal(500, { code: 'INTERNAL' }), 'Xəta baş verdi. Yenidən cəhd edin.', true],
] as const)('T6 B5-14: the delete answers %s', async (_kind, answer, text, stays) => {
  server.use(http.delete(`${v1}/machines/:id`, () => answer));
  const { user } = open();
  const dialog = await openDelete(user);
  await user.type(within(dialog).getByRole('textbox', { name: /^Silmə səbəbi/ }), 'satılıb');
  await user.click(removeOf(dialog));
  expect(await screen.findByText(text)).toBeVisible();
  if (stays) {
    expect(screen.getByRole('dialog', { name: 'Texnikanı sil?' })).toBeVisible();
    await waitFor(() => expect(removeOf(dialog)).toBeEnabled());
  } else await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

// Regression rows (the buttons are TX2-19 / TX2-25): pass before the TX5 code.
test.each([
  ['Sahib, an implement', SAHIB, 'f1', '?tab=implements', 'Çiləyici', false, true],
  ['Menecer', 'menecer@shoomla.az', 'f1', '', 'Belarus MTZ-82', true, false],
  ['Baxış', 'baxis@shoomla.az', 'f1', '', 'Belarus MTZ-82', false, false],
  ['«Bütün bağlar»', 'teskilat@shoomla.az', 'all', '', 'QA-Traktor', false, false],
] as const)(
  'T7 B5-12, B5-17 .. B5-19: %s: «Baxım yaz» / «Texnikanı sil»',
  async (_who, email, farm, query, name, canService, canDelete) => {
    const { user } = open(email, farm, query);
    const card = await cardOf(user, name);
    await within(card).findByRole('tab', { name: 'Baxım' });
    expect(within(card).queryByRole('button', { name: 'Baxım yaz' }) !== null).toBe(canService);
    expect(within(card).queryByRole('button', { name: 'Texnikanı sil' }) !== null).toBe(canDelete);
  },
);

// The mock's writes as the backend answers them.
const service = (over: Record<string, unknown> = {}, email = SAHIB, id = MTZ) =>
  call(email, 'POST', `/machines/${id}/services`, {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    serviceOn: todayIso(),
    atHoursMilli: 3_100_000,
    note: 'Yağ',
    ...over,
  });
const remove = (reason: string, email = SAHIB, id = MTZ) =>
  call(email, 'DELETE', `/machines/${id}?farmId=f1&reason=${encodeURIComponent(reason)}`);

test('T9 mock service: the backend’s 422s and 403s, the target moves only with the newest line, the replay, the journal row', async () => {
  const counter = await counterOf();
  expect((await service({ serviceOn: '2099-01-01' })).error).toMatchObject({
    code: 'VALIDATION',
    message: 'The day 2099-01-01 has not come yet',
    details: { field: 'serviceOn', today: todayIso() },
  });
  expect((await service({ atHoursMilli: 0 })).error).toMatchObject({
    details: [{ field: 'atHoursMilli' }],
  });
  expect((await service({ note: ' ab ' })).error).toMatchObject({ details: [{ field: 'note' }] });
  expect((await service({ nextServiceMilli: counter })).error).toMatchObject({
    rule: '3.12.5-next-service',
    details: { field: 'nextServiceMilli', floorMilli: counter },
  });
  expect(
    (await service({ atHoursMilli: counter + 5000, nextServiceMilli: counter + 1000 })).error,
  ).toMatchObject({ details: { floorMilli: counter + 5000 } });
  expect((await service({}, SAHIB, 'mc-f1-sprayer')).error).toMatchObject({
    rule: '3.12.5-service',
    message: 'An implement has no engine and no service journal',
  });
  expect((await service({ foo: 1 })).status).toBe(422);
  for (const email of ['operator@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az'])
    expect((await service({}, email)).error?.code).toBe('FORBIDDEN_SCOPE');
  // A back-dated line with a target is written but leaves the card's target (the newest line is 2026-10-19's).
  expect((await service({ serviceOn: '2026-01-02', nextServiceMilli: 9_000_000 })).status).toBe(
    201,
  );
  expect(MACHINES.find((machine) => machine.id === MTZ)?.nextServiceMilli).toBe(3_250_000);
  const clientUuid = crypto.randomUUID();
  const first = await service(
    { clientUuid, note: '  Filtr  ', nextServiceMilli: 9_000_000 },
    'menecer@shoomla.az',
  );
  expect(first.status).toBe(201);
  expect(first.data).toMatchObject({
    note: 'Filtr',
    nextServiceMilli: 9_000_000,
    correctsId: null,
  });
  expect((await service({ clientUuid })).data?.id).toBe(first.data?.id);
  expect(MACHINES.find((machine) => machine.id === MTZ)?.nextServiceMilli).toBe(9_000_000);
  expect(db.auditLog.filter((row) => row.operation === 'machine_serviced').at(-1)).toMatchObject({
    sourceModule: 'machinery',
    farmId: 'f1',
    sourceEntityId: MTZ,
    diff: expect.arrayContaining([
      { field: 'note', old: null, new: 'Filtr' },
      { field: 'nextServiceMilli', old: 3_250_000, new: 9_000_000 },
    ]) as unknown,
  });
  expect(db.auditLog.filter((row) => row.operation === 'machine_serviced')).toHaveLength(2);
});

test('T9 mock delete: Menecer 403, reason 422, soft delete with the journal row; T8 B5-21: the name stays readable', async () => {
  expect((await remove('satılıb', 'menecer@shoomla.az')).error?.code).toBe('FORBIDDEN_SCOPE');
  expect((await remove(' ab ')).error).toMatchObject({ details: [{ field: 'reason' }] });
  const done = await remove('  satılıb ');
  expect(done.status).toBe(200);
  expect(done.data).toMatchObject({ id: MTZ, name: 'Belarus MTZ-82' });
  expect(db.auditLog.at(-1)).toMatchObject({
    operation: 'machine_deleted',
    reason: 'satılıb',
    sourceEntityId: MTZ,
    diff: expect.arrayContaining([{ field: 'name', old: 'Belarus MTZ-82', new: null }]) as unknown,
  });
  const list = await call(SAHIB, 'GET', '/machines?farmId=f1');
  expect((list as unknown as { data: { id: string }[] }).data.map((row) => row.id)).not.toContain(
    MTZ,
  );
  const options = await call('operator@shoomla.az', 'GET', '/machines/options?farmId=f1');
  expect(
    (options as unknown as { data: { id: string }[] }).data.map((row) => row.id),
  ).not.toContain(MTZ);
  // M-5: the card and its journal stay readable; what names it keeps the name.
  const detail = await call(SAHIB, 'GET', `/machines/${MTZ}?farmId=f1`);
  expect(detail.data).toMatchObject({
    name: 'Belarus MTZ-82',
    deletedAt: expect.any(String) as string,
  });
  expect((await call(SAHIB, 'GET', `/machines/${MTZ}/services?farmId=f1`)).status).toBe(200);
  expect((await remove('satılıb')).status).toBe(404);
  expect((await service()).status).toBe(404);
});
