// Group BW8h, sub-slice BW8h4 (docs/inventory/drafts/bw8h-materials-tara.md «BW8h4», rows H4-1 .. H4-17): the tara types
// on the backend contract (api/openapi.json at cdf4568). The list reads `GET /v1/tara-types` (`TaraTypeResponseDTO`, the
// unit by `unitId`, the BR-55 counts as row extras), the create posts `CreateTaraTypeRequestDTO` with one `clientUuid`
// per open form (a «+ Yeni vahid» writes the unit first, owner Q495 a; no `similarReason`, Q252 a), the edit and the
// «Aktiv» toggle are a `PATCH` with `updatedAt`, the delete sends `farmId` and a reason (owner Q547 a) in the query and
// reads 200 with the row or 422 `3.7.5-tara-type-used`. The type form checks stay on the pending preview (BR-08).
import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { paged } from '@/mocks/respond';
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
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const NEW = 'Yeni tara növü · Quba Bağı';
const EDIT = 'Tara növü — redaktə · Quba Bağı';
const DUP = 'Bu adda növ artıq var.';

type TaraTypeDto = ApiSchemas['TaraTypeResponseDTO'];
const DTO_KEYS = [
  'active',
  'createdAt',
  'farmId',
  'id',
  'lifeYears',
  'name',
  'note',
  'price',
  'unitId',
  'updatedAt',
];

/** The JSON bodies of every request of this method and path, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { all: () => Promise.all(seen), count: () => seen.length };
}
const keysOf = (body: Record<string, unknown>) => Object.keys(body).toSorted();
/** Every request path in order (method and path), from now to the end of the test. */
function requestLog() {
  const seen: string[] = [];
  const on = ({ request }: { request: Request }) => {
    seen.push(`${request.method} ${new URL(request.url).pathname}`);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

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
  const json = (await response.json()) as { data?: unknown; error?: Record<string, unknown> };
  return { status: response.status, data: json.data, error: json.error };
}
const refuse = (method: 'post' | 'patch' | 'delete', path: string, status: number, error: object) =>
  server.use(
    http[method](
      `${v1}${path}`,
      () =>
        HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
      { once: true },
    ),
  );
/** The seeded rows as the backend would answer them: the DTO only, no BR-55 / BR-05 extras. */
const bareRows = (farmIds: string[]): TaraTypeDto[] =>
  db.taraTypes
    .filter((type) => farmIds.includes(type.farmId))
    .map((type) => ({
      id: type.id,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
      farmId: type.farmId,
      name: type.name,
      unitId: 'unit-piece',
      price: type.price,
      lifeYears: type.lifeYears,
      note: type.note || null,
      active: type.active,
    }));
const bareList = (farmIds: string[]) =>
  server.use(http.get(`${v1}/tara-types`, ({ request }) => paged(bareRows(farmIds), request)));

async function openTara(email = 'sahib@shoomla.az', farm?: string) {
  signInAs(email);
  if (farm) useFarmScopeStore.getState().select(farm);
  const view = renderApp(MODULE_PATHS.materials);
  // The foot note names the farm's own terms (Şamaxı has its own): its fixed start is enough.
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
const typesCard = async () =>
  within((await screen.findByRole('heading', { name: /^Tara növləri/ })).closest('section')!);
const typeRow = async (name: RegExp) =>
  (await (await typesCard()).findAllByRole('listitem')).find((row) =>
    name.test(plain(row.textContent)),
  )!;

async function openNew(user: UserEvent, title = NEW) {
  await user.click(await screen.findByRole('button', { name: 'Tara növü' }));
  const form = within(await screen.findByRole('dialog', { name: title }));
  await form.findByRole('combobox', { name: 'Vahid' });
  return form;
}
async function openEdit(user: UserEvent, name: string) {
  await user.click(await screen.findByRole('button', { name: `Redaktə · ${name}` }));
  const form = within(await screen.findByRole('dialog', { name: EDIT }));
  await form.findByRole('combobox', { name: 'Vahid' });
  return form;
}
type Form = Awaited<ReturnType<typeof openNew>>;
const nameBox = (form: Form) => form.getByRole('textbox', { name: /^Ad/ });
const unitBox = (form: Form) => form.getByRole('combobox', { name: 'Vahid' });
const price = (form: Form) => form.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' });
const life = (form: Form) => form.getByRole('spinbutton', { name: 'Ömür (il)' });
const init = (form: Form) => form.getByRole('spinbutton', { name: 'İlkin qalıq (say)' });
const note = (form: Form) => form.getByRole('textbox', { name: 'Qeyd' });
const save = (form: Form) => form.getByRole('button', { name: 'Yadda saxla' });
async function retype(user: UserEvent, box: HTMLElement, value: string) {
  await user.clear(box);
  if (value) await user.type(box, value);
}
const NEW_UNIT = '+ Yeni vahid əlavə et…';

describe('H4-1 .. H4-3: the types list', () => {
  test('H4-1: the list reads GET /v1/tara-types (farmId, every page); the unit by unitId; the price for money roles', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-types$/);
    const old = recordRequests('GET', /\/v1\/tara\/types$/);
    await openTara();
    const box = await typeRow(/^Plastik yeşik/);
    expect(plain(box.textContent)).toMatch(/^Plastik yeşik.*78 əd.*bağda 43 · kənarda 35.*3 ₼/);
    const url = new URL(reads[0]!);
    expect(Object.fromEntries(url.searchParams)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    expect(old).toHaveLength(0);
  });

  test('H4-1: the mock answers the TaraTypeResponseDTO keys plus the BR-55 extras; no price key without money', async () => {
    const owner = await call('sahib@shoomla.az', 'GET', '/tara-types?farmId=f1&page=1&limit=100');
    expect(owner.status).toBe(200);
    const rows = owner.data as Record<string, unknown>[];
    const box = rows.find((row) => row.id === 'tt-f1-box')!;
    expect(keysOf(box)).toEqual(
      [...DTO_KEYS, 'hasReceipts', 'inFarmMilli', 'outMilli', 'totalMilli'].toSorted(),
    );
    expect(box).toMatchObject({
      unitId: 'unit-piece',
      price: 300,
      note: null,
      lifeYears: 5,
      inFarmMilli: 43_000,
      outMilli: 35_000,
      totalMilli: 78_000,
      hasReceipts: true,
    });
    const reader = await call(
      'operator@shoomla.az',
      'GET',
      '/tara-types?farmId=f1&page=1&limit=100',
    );
    expect((reader.data as Record<string, unknown>[]).every((row) => !('price' in row))).toBe(true);
    const missing = await call('sahib@shoomla.az', 'GET', '/tara-types?page=1&limit=100');
    expect(missing.status).toBe(422);
  });

  test('H4-2: without the BR-55 extras the count and the split read «—»; nothing is summed', async () => {
    bareList(['f1']);
    await openTara();
    const box = await typeRow(/^Plastik yeşik/);
    expect(plain(box.textContent)).toMatch(/^Plastik yeşik.*—.*bağda — · kənarda —.*3 ₼/);
    expect(plain(box.textContent)).not.toMatch(/78|43|35/);
  });

  test('H4-3: «Bütün bağlar» sends farmId=all; each type names its farm, from the session when no farmName extra', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-types$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    bareList(['f1', 'f2']);
    await openTara();
    const rows = (await (await typesCard()).findAllByRole('listitem')).map((row) =>
      plain(row.textContent),
    );
    expect(rows).toContainEqual(expect.stringMatching(/^Plastik yeşik · Quba Bağı/));
    expect(rows).toContainEqual(expect.stringMatching(/^Plastik yeşik · Şamaxı Bağı/));
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('all');
  });

  test('H4-3: «Bütün bağlar» delete asks for one farm and sends nothing', async () => {
    const deletes = recordRequests('DELETE', '/tara-types/');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const { user } = await openTara();
    const trash = (
      await screen.findAllByRole('button', { name: /^Sil \(yalnız qəbzsiz növ\) · / })
    )[0]!;
    await user.click(trash);
    expect(await screen.findByText(t('materials.tara.needFarm'))).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(deletes).toHaveLength(0);
  });
});

describe('H4-4 .. H4-8, H4-15: the create', () => {
  test('H4-4: the body keys are exactly clientUuid, farmId, name, unitId, price; 201 → «əlavə olundu»', async () => {
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const old = recordRequests('POST', /\/v1\/tara\/types$/);
    const { user } = await openTara();
    const form = await openNew(user);
    expect(unitBox(form)).toHaveValue('unit-piece');
    await user.type(nameBox(form), 'Plastik qutu');
    await user.type(price(form), '3');
    // The row's «life and note empty»: the form opens with 5 (P:11709).
    await user.clear(life(form));
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Plastik qutu əlavə olundu')).toBeVisible();
    const [body] = await posts.all();
    expect(keysOf(body!)).toEqual(['clientUuid', 'farmId', 'name', 'price', 'unitId']);
    expect(body).toMatchObject({
      farmId: 'f1',
      name: 'Plastik qutu',
      unitId: 'unit-piece',
      price: 300,
    });
    expect(old).toHaveLength(0);
    expect(db.taraTypes.at(-1)).toMatchObject({
      farmId: 'f1',
      name: 'Plastik qutu',
      unit: 'ədəd',
      price: 300,
      lifeYears: 5,
    });
  });

  test('H4-4: a failed save sent again keeps the clientUuid of the open form; the mock replays it', async () => {
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    refuse('post', '/tara-types', 500, { code: 'INTERNAL' });
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Plastik qutu');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Plastik qutu əlavə olundu')).toBeVisible();
    const [first, second] = await posts.all();
    expect(second!.clientUuid).toBe(first!.clientUuid);
    const body = {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Səbət 2',
      unitId: 'unit-piece',
    };
    const a = await call('sahib@shoomla.az', 'POST', '/tara-types', body);
    const b = await call('sahib@shoomla.az', 'POST', '/tara-types', body);
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect((b.data as TaraTypeDto).id).toBe((a.data as TaraTypeDto).id);
    expect(db.taraTypes.filter((type) => type.name === 'Səbət 2')).toHaveLength(1);
    expect(keysOf(a.data as Record<string, unknown>)).toEqual(DTO_KEYS);
  });

  test('H4-5: an opening stock sends openingMilli with the price; the mock writes the opening receipt', async () => {
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Plastik qutu');
    await user.type(price(form), '3');
    await user.type(init(form), '50');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Plastik qutu əlavə olundu')).toBeVisible();
    const [body] = await posts.all();
    expect(body).toMatchObject({ openingMilli: 50_000, price: 300 });
    const created = db.taraTypes.at(-1)!;
    expect(db.taraMoves.filter((move) => move.typeId === created.id)).toMatchObject([
      { kind: 'sayim', qtyMilli: 50_000, note: 'İlkin qalıq' },
    ]);
  });

  test('H4-5: a 422 3.7.5-tara-opening shows its text under «İlkin qalıq»; the mock refuses an opening without a price', async () => {
    refuse('post', '/tara-types', 422, {
      code: 'VALIDATION',
      rule: '3.7.5-tara-opening',
      details: { field: 'price' },
    });
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Plastik qutu');
    await user.type(price(form), '3');
    await user.type(init(form), '50');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await form.findByText(t('materials.tara.typeForm.initRefused'))).toBeVisible();
    expect(init(form)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('dialog', { name: NEW })).toBeVisible();
    const refused = await call('sahib@shoomla.az', 'POST', '/tara-types', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Səbət 3',
      unitId: 'unit-piece',
      openingMilli: 5_000,
    });
    expect(refused.status).toBe(422);
    expect(refused.error).toMatchObject({
      rule: '3.7.5-tara-opening',
      details: { field: 'price' },
    });
  });

  test('H4-6: «+ Yeni vahid» writes POST /v1/units first, then the type with its unitId; a refused type keeps the unit', async () => {
    const log = requestLog();
    const units = bodiesOf('POST', /\/v1\/units$/);
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    refuse('post', '/tara-types', 500, { code: 'INTERNAL' });
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Yeni yeşik');
    await user.selectOptions(unitBox(form), NEW_UNIT);
    await user.type(form.getByRole('textbox', { name: 'Yeni vahid' }), ' yeşik ');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    const created = await waitFor(() => {
      const unit = db.units.find((item) => item.name === 'yeşik');
      expect(unit).toBeDefined();
      return unit!;
    });
    await waitFor(() => expect(unitBox(form)).toHaveValue(created.id));
    expect(within(unitBox(form)).getByRole('option', { selected: true })).toHaveTextContent(
      'yeşik',
    );
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Yeni yeşik əlavə olundu')).toBeVisible();
    expect(await units.all()).toEqual([
      { clientUuid: expect.any(String) as unknown, name: 'yeşik', shortName: 'yeşik' },
    ]);
    const bodies = await posts.all();
    expect(bodies.map((body) => body.unitId)).toEqual([created.id, created.id]);
    const unitAt = log.indexOf('POST /v1/units');
    expect(unitAt).toBeGreaterThanOrEqual(0);
    expect(log.indexOf('POST /v1/tara-types')).toBeGreaterThan(unitAt);
    expect(db.taraTypes.at(-1)).toMatchObject({ name: 'Yeni yeşik', unit: 'yeşik' });
  });

  test('H4-6 (owner Q95 a): «ƏDƏD» and «CÜT» take the listed unit; no unit is written', async () => {
    const units = recordRequests('POST', /\/v1\/units$/);
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const { user } = await openTara();
    for (const [name, typed, unitId] of [
      ['Ədəd səbət', 'ƏDƏD', 'unit-piece'],
      ['Cüt səbət', 'CÜT', 'unit-pair'],
    ] as const) {
      const form = await openNew(user);
      await user.type(nameBox(form), name);
      await user.selectOptions(unitBox(form), NEW_UNIT);
      await user.type(form.getByRole('textbox', { name: 'Yeni vahid' }), typed);
      await waitFor(() => expect(save(form)).toBeEnabled());
      await user.click(save(form));
      expect(await screen.findByText(`${name} əlavə olundu`)).toBeVisible();
      expect((await posts.all()).at(-1)).toMatchObject({ unitId });
    }
    expect(units).toHaveLength(0);
  });

  test('H4-6 (owner Q495 a): a writer who does not cover every farm gets no «+ Yeni vahid»', async () => {
    const { user } = await openTara('sebuhi@shoomla.az', 'f1');
    const form = await openNew(user);
    const options = within(unitBox(form))
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).not.toContain(NEW_UNIT);
    expect(options[0]).toBe('əd');
    expect(options).toContain('cüt');
    expect(options).not.toContain('Bağlama');
  });

  test('H4-7: a name the farm already has (422 3.10.5-unique or 409 DUPLICATE) shows the error under «Ad»', async () => {
    const { user } = await openTara();
    for (const error of [
      { code: 'VALIDATION', rule: '3.10.5-unique', details: { field: 'name' } },
      { code: 'DUPLICATE' },
    ]) {
      refuse('post', '/tara-types', error.code === 'DUPLICATE' ? 409 : 422, error);
      const form = await openNew(user);
      await user.type(nameBox(form), 'Plastik qutu');
      await waitFor(() => expect(save(form)).toBeEnabled());
      await user.click(save(form));
      await waitFor(() => expect(nameBox(form)).toHaveAttribute('aria-invalid', 'true'));
      expect(form.getByText(DUP)).toBeVisible();
      await user.click(form.getByRole('button', { name: 'İmtina' }));
      // OB6 (owner Q717 a): the typed form asks first.
      await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    }
  });

  test('H4-7: with the preview missing the mock refuses a duplicate with 422 3.10.5-unique → the field error', async () => {
    server.use(
      http.post(`${v1}/tara/types/preview`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 }),
      ),
    );
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'bim');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    await waitFor(() => expect(nameBox(form)).toHaveAttribute('aria-invalid', 'true'));
    expect(form.getByText(DUP)).toBeVisible();
  });

  test('H4-8: the preview is still asked; a similar material is a warning only — no reason field, no similarReason', async () => {
    const previews = recordRequests('POST', /\/v1\/tara\/types\/preview$/);
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Anker qutusu');
    expect(
      await form.findByText(
        '«Anker» İnventar materialı kimi artıq var. Eyni əşyadırsa, iki yerdə dəyərləndiriləcək (Anbar + Tara).',
      ),
    ).toBeVisible();
    expect(
      form.queryAllByRole('textbox').map((box) => box.getAttribute('placeholder')),
    ).not.toContain('səbəb (məs. dövriyyədəki yeşiklər — anbardakı satış üçündür)');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Anker qutusu əlavə olundu')).toBeVisible();
    expect(previews.length).toBeGreaterThan(0);
    const [body] = await posts.all();
    expect(body).not.toHaveProperty('similarReason');
  });

  test('H4-8: a 404 preview — no warning, the units from the list, the form saves', async () => {
    server.use(
      http.post(`${v1}/tara/types/preview`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 }),
      ),
    );
    const { user } = await openTara();
    const form = await openNew(user);
    expect(within(unitBox(form)).getAllByRole('option')[0]).toHaveTextContent('əd');
    await user.type(nameBox(form), 'Anker qutusu');
    await waitFor(() => expect(save(form)).toBeEnabled());
    expect(form.queryByText(/İnventar materialı kimi artıq var/)).toBeNull();
    await user.click(save(form));
    expect(await screen.findByText('Anker qutusu əlavə olundu')).toBeVisible();
  });

  test('H4-15: life 60 or 2.5 → a field error and no request; life empty or 0 → the key left out', async () => {
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Plastik qutu');
    for (const value of ['60', '2.5']) {
      await retype(user, life(form), value);
      await waitFor(() => expect(save(form)).toBeEnabled());
      await user.click(save(form));
      expect(await form.findByText(t('materials.tara.typeForm.lifeRange'))).toBeVisible();
      expect(posts.count()).toBe(0);
    }
    await retype(user, life(form), '');
    expect(form.queryByText(t('materials.tara.typeForm.lifeRange'))).toBeNull();
    await user.click(save(form));
    expect(await screen.findByText('Plastik qutu əlavə olundu')).toBeVisible();
    const again = await openNew(user);
    await user.type(nameBox(again), 'Plastik qab');
    await retype(user, life(again), '0');
    await waitFor(() => expect(save(again)).toBeEnabled());
    await user.click(save(again));
    expect(await screen.findByText('Plastik qab əlavə olundu')).toBeVisible();
    const bodies = await posts.all();
    expect(bodies).toHaveLength(2);
    for (const body of bodies) expect(body).not.toHaveProperty('lifeYears');
    expect(db.taraTypes.at(-1)).toMatchObject({ lifeYears: 5 });
  });

  test('H4-15: life 12 is sent; the mock refuses 0 and 51', async () => {
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const { user } = await openTara();
    const form = await openNew(user);
    await user.type(nameBox(form), 'Plastik qutu');
    await retype(user, life(form), '12');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Plastik qutu əlavə olundu')).toBeVisible();
    expect((await posts.all())[0]).toMatchObject({ lifeYears: 12 });
    for (const lifeYears of [0, 51]) {
      const refused = await call('sahib@shoomla.az', 'POST', '/tara-types', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: `Səbət ${String(lifeYears)}`,
        unitId: 'unit-piece',
        lifeYears,
      });
      expect(refused.status).toBe(422);
    }
  });
});

describe('H4-9 .. H4-12: the edit and the toggle', () => {
  test('H4-9: the edit is a PATCH with farmId, updatedAt and the fields; an emptied note is null; no PUT', async () => {
    db.taraTypes = db.taraTypes.map((type) =>
      type.id === 'tt-f1-pallet' ? { ...type, note: 'köhnə' } : type,
    );
    const patches = bodiesOf('PATCH', /\/v1\/tara-types\/tt-f1-pallet$/);
    const puts = recordRequests('PUT', '/tara/types/');
    const { user } = await openTara();
    const form = await openEdit(user, 'Taxta palet');
    expect(unitBox(form)).toHaveValue('unit-piece');
    expect(note(form)).toHaveValue('köhnə');
    await retype(user, price(form), '4');
    await user.clear(note(form));
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Taxta palet yeniləndi')).toBeVisible();
    const [body] = await patches.all();
    expect(keysOf(body!)).toEqual([
      'farmId',
      'lifeYears',
      'name',
      'note',
      'price',
      'unitId',
      'updatedAt',
    ]);
    expect(body).toMatchObject({
      farmId: 'f1',
      name: 'Taxta palet',
      unitId: 'unit-piece',
      price: 400,
      note: null,
      lifeYears: 5,
      updatedAt: expect.any(String) as unknown,
    });
    expect(puts).toHaveLength(0);
    expect(db.taraTypes.find((type) => type.id === 'tt-f1-pallet')).toMatchObject({
      price: 400,
      note: '',
    });
  });

  test('H4-9: the mock answers the PATCH with the DTO and a new updatedAt; a stale updatedAt is 409', async () => {
    const list = await call('sahib@shoomla.az', 'GET', '/tara-types?farmId=f1&page=1&limit=100');
    const bim = (list.data as TaraTypeDto[]).find((row) => row.id === 'tt-f1-bim')!;
    const first = await call('sahib@shoomla.az', 'PATCH', '/tara-types/tt-f1-bim', {
      farmId: 'f1',
      updatedAt: bim.updatedAt,
      price: 200,
    });
    expect(first.status).toBe(200);
    expect(keysOf(first.data as Record<string, unknown>)).toEqual(DTO_KEYS);
    expect((first.data as TaraTypeDto).updatedAt).not.toBe(bim.updatedAt);
    const stale = await call('sahib@shoomla.az', 'PATCH', '/tara-types/tt-f1-bim', {
      farmId: 'f1',
      updatedAt: bim.updatedAt,
      price: 300,
    });
    expect(stale.status).toBe(409);
    expect(stale.error).toMatchObject({ code: 'STALE_UPDATE' });
    const elsewhere = await call('sahib@shoomla.az', 'PATCH', '/tara-types/tt-f1-bim', {
      farmId: 'f2',
      updatedAt: (first.data as TaraTypeDto).updatedAt,
      price: 300,
    });
    expect(elsewhere.status).toBe(404);
  });

  test('H4-10: a 422 3.7.5-unit shows its text under «Vahid»; the mock keeps the unit of a type with movements', async () => {
    refuse('patch', '/tara-types/tt-f1-box', 422, {
      code: 'VALIDATION',
      rule: '3.7.5-unit',
      details: { field: 'unitId' },
    });
    const { user } = await openTara();
    const form = await openEdit(user, 'Plastik yeşik');
    await user.selectOptions(unitBox(form), 'kq');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await form.findByText(t('materials.tara.typeForm.unitLocked'))).toBeVisible();
    expect(unitBox(form)).toHaveAttribute('aria-invalid', 'true');
    const list = await call('sahib@shoomla.az', 'GET', '/tara-types?farmId=f1&page=1&limit=100');
    const box = (list.data as TaraTypeDto[]).find((row) => row.id === 'tt-f1-box')!;
    const refused = await call('sahib@shoomla.az', 'PATCH', '/tara-types/tt-f1-box', {
      farmId: 'f1',
      updatedAt: box.updatedAt,
      unitId: 'unit-kilogram',
    });
    expect(refused.status).toBe(422);
    expect(refused.error).toMatchObject({ rule: '3.7.5-unit', details: { field: 'unitId' } });
  });

  test('H4-11: an edit after another tab changed the type → 409 toast, the list re-reads, the next save goes', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-types$/);
    const { user } = await openTara();
    const form = await openEdit(user, 'Taxta palet');
    // Another tab saves the type meanwhile.
    const list = await call('sahib@shoomla.az', 'GET', '/tara-types?farmId=f1&page=1&limit=100');
    const pallet = (list.data as TaraTypeDto[]).find((row) => row.id === 'tt-f1-pallet')!;
    await call('sahib@shoomla.az', 'PATCH', '/tara-types/tt-f1-pallet', {
      farmId: 'f1',
      updatedAt: pallet.updatedAt,
      lifeYears: 6,
    });
    const before = reads.length;
    await retype(user, price(form), '16');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Taxta palet yeniləndi')).toBeVisible();
    expect(db.taraTypes.find((type) => type.id === 'tt-f1-pallet')).toMatchObject({ price: 1600 });
  });

  test('H4-12: «Aktiv» sends PATCH {farmId, updatedAt, active: false}; a stale toggle toasts 409', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/tara-types\/tt-f1-bim$/);
    const { user } = await openTara();
    const bim = await typeRow(/^Bim/);
    await user.click(within(bim).getByRole('button', { name: 'Aktiv' }));
    expect(await screen.findByText('Bim deaktiv edildi')).toBeVisible();
    const [body] = await patches.all();
    expect(keysOf(body!)).toEqual(['active', 'farmId', 'updatedAt']);
    expect(body).toMatchObject({ farmId: 'f1', active: false });
    refuse('patch', '/tara-types/tt-f1-bim', 409, { code: 'STALE_UPDATE' });
    await user.click(within(await typeRow(/^Bim/)).getByRole('button', { name: 'Deaktiv' }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
  });
});

describe('H4-13, H4-14: the delete', () => {
  test('H4-13 (owner Q547 a): the confirm asks a reason of 3+; DELETE ?farmId&reason; 200 → «silindi», the row goes', async () => {
    const deletes = recordRequests('DELETE', '/tara-types/');
    const { user } = await openTara();
    await user.click(
      await screen.findByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: '«Köhnə səbət» silinsin?' }));
    const confirm = dialog.getByRole('button', { name: 'Sil' });
    const reason = dialog.getByRole('textbox', { name: /^Silmə səbəbi/ });
    expect(confirm).toBeDisabled();
    await user.type(reason, ' ab ');
    expect(confirm).toBeDisabled();
    await retype(user, reason, 'səhv yaradılıb');
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(await screen.findByText('Köhnə səbət silindi')).toBeVisible();
    const url = new URL(deletes[0]!);
    expect(url.pathname).toMatch(/\/v1\/tara-types\/tt-f1-basket$/);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      farmId: 'f1',
      reason: 'səhv yaradılıb',
    });
    await waitFor(async () =>
      expect(
        (await (await typesCard()).findAllByRole('listitem')).map((row) => plain(row.textContent)),
      ).not.toContainEqual(expect.stringMatching(/^Köhnə səbət/)),
    );
    expect(db.taraTypes.some((type) => type.id === 'tt-f1-basket')).toBe(false);
  });

  test('H4-13: the mock answers the DELETE with 200 and the row; a short reason is 422', async () => {
    const short = await call(
      'sahib@shoomla.az',
      'DELETE',
      '/tara-types/tt-f1-basket?farmId=f1&reason=ab',
    );
    expect(short.status).toBe(422);
    const done = await call(
      'sahib@shoomla.az',
      'DELETE',
      `/tara-types/tt-f1-basket?farmId=f1&reason=${encodeURIComponent('səhv yaradılıb')}`,
    );
    expect(done.status).toBe(200);
    expect(done.data).toMatchObject({ id: 'tt-f1-basket', name: 'Köhnə səbət' });
    expect(keysOf(done.data as Record<string, unknown>)).toEqual(DTO_KEYS);
  });

  test('H4-14: with the mock extra a used type toasts before asking; without it the 422 3.7.5-tara-type-used toasts the same text', async () => {
    const deletes = recordRequests('DELETE', '/tara-types/');
    const { user } = await openTara();
    await user.click(
      await screen.findByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Plastik yeşik' }),
    );
    expect(await screen.findByText(t('materials.tara.types.hasReceipts'))).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(deletes).toHaveLength(0);
    const used = await call(
      'sahib@shoomla.az',
      'DELETE',
      `/tara-types/tt-f1-box?farmId=f1&reason=${encodeURIComponent('səhv yaradılıb')}`,
    );
    expect(used.status).toBe(422);
    expect(used.error).toMatchObject({ rule: '3.7.5-tara-type-used' });
  });

  test('H4-14: without the hasReceipts extra the confirm asks, and the backend refusal toasts the text', async () => {
    bareList(['f1']);
    const { user } = await openTara();
    await user.click(
      await screen.findByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Plastik yeşik' }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: '«Plastik yeşik» silinsin?' }));
    await user.type(dialog.getByRole('textbox', { name: /^Silmə səbəbi/ }), 'səhv yaradılıb');
    await user.click(dialog.getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText(t('materials.tara.types.hasReceipts'))).toBeVisible();
    expect(db.taraTypes.some((type) => type.id === 'tt-f1-box')).toBe(true);
  });
});

describe('H4-16, H4-17: roles and the off type', () => {
  test('H4-16: Menecer writes a type; Viewer reads only', async () => {
    const posts = bodiesOf('POST', /\/v1\/tara-types$/);
    const { user } = await openTara('menecer@shoomla.az');
    const form = await openNew(user);
    await user.type(nameBox(form), 'Plastik qutu');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('Plastik qutu əlavə olundu')).toBeVisible();
    expect(posts.count()).toBe(1);
  });

  test('H4-16: Viewer sees no «Tara növü», toggle, pencil or trash', async () => {
    await openTara('baxis@shoomla.az');
    const box = await typeRow(/^Plastik yeşik/);
    expect(within(box).queryByRole('button', { name: /^(Aktiv|Deaktiv|Redaktə|Sil)/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tara növü' })).toBeNull();
    const written = await call('baxis@shoomla.az', 'POST', '/tara-types', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Səbət 4',
      unitId: 'unit-piece',
    });
    expect(written.status).toBe(403);
  });

  test('H4-17 (owner Q97 a): Şamaxı switches its Plastik yeşik off by PATCH; «Qaytar» still names that type', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/tara-types\/tt-f2-box$/);
    const { user } = await openTara('sahib@shoomla.az', 'f2');
    await user.click(
      within(await typeRow(/^Plastik yeşik/)).getByRole('button', { name: 'Aktiv' }),
    );
    expect(await screen.findByText('Plastik yeşik deaktiv edildi')).toBeVisible();
    expect((await patches.all())[0]).toMatchObject({ farmId: 'f2', active: false });
    const block = within(
      (await screen.findByRole('heading', { name: 'Bağlararası köçürmə' })).closest('section')!,
    );
    const row = block.getByText('Plastik yeşik').closest('li')!;
    await user.click(within(row).getByRole('button', { name: 'Qaytar' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    const type = dialog.getByRole('combobox', { name: /^Tara növü/ });
    await waitFor(() => expect(type).toHaveValue('tt-f2-box'));
    expect(within(type).getByRole('option', { selected: true })).toHaveTextContent('Plastik yeşik');
  });
});

describe('BW8h4 drift', () => {
  test('drift: #1, #10, #12, #25, #27 removed; #26 pending (BR-08); BW8h 15 → 9', () => {
    const find = (op: string) => contractDrift.find((entry) => entry.op === op);
    for (const op of [
      'DELETE /v1/tara/types/{id}',
      'GET /v1/tara/types',
      'PATCH /v1/tara/types/{id}',
      'POST /v1/tara/types',
      'PUT /v1/tara/types/{id}',
    ])
      expect(find(op)).toBeUndefined();
    expect(find('POST /v1/tara/types/preview')).toMatchObject({ slice: 'pending' });
    expect(find('POST /v1/tara/types/preview')?.note).toContain('BR-08');
    expect(contractDrift.filter((entry) => entry.slice === 'BW8h').length).toBeLessThanOrEqual(9);
  });
});
