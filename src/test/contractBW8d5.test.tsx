// Group BW8d, sub-slice BW8d5 (docs/inventory/drafts/bw8d-farm-settings-users.md «BW8d5», rows D5-1 .. D5-13): the
// «Yeni bağ» create and the Sərmayə «İlkin sərmayə» card move to the backend contract (api/openapi.json at 82533ed:
// `CreateFarmRequestDTO` with `clientUuid`, 201 `FarmResponseDTO`; `GET / PUT /v1/farm-settings/initial-investment`
// with the farm settings token, `InitialInvestmentResponseDTO`).
// (Decision D-d2, owner Q522 a.) An unwritten figure (`amount: null`) reads as 0 like the prototype (owner
// Q521 a; P:10967 shows 0 as «yazılmayıb»). «Yeni bağ yarat» follows the backend rule: LAND CREATE (Sahib, Menecer,
// BE rbac-matrix.ts:104, :195) and every farm (`allFarms`, BE farm.service.ts:76-78).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractRows } from '@/mocks/contract.gen';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, FARMS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { formatMoney } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const money = (qepik: number) => formatMoney(qepik).replace(/ /g, ' ');

type Json = {
  data?: unknown;
  error?: { code?: string; message?: string; rule?: string; details?: unknown };
};

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as Json;
  return { status: response.status, data: json.data, error: json.error };
}

/** Every body of a request with this method whose path matches, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const bodies: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return bodies;
}

const keysOf = (value: unknown) => Object.keys(value ?? {}).toSorted();
const declared = (method: string, path: string) =>
  (contractRows.find((row) => row[0] === method && row[1] === path)?.[5] ?? '')
    .split(' ')
    .toSorted();

const FARM_DTO_KEYS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
  'location',
  'status',
  'parcelCount',
  'areaM2',
  'treeCount',
  'ownedAreaM2',
  'leasedAreaM2',
  'liveTreeCount',
].toSorted();
const INVESTMENT_KEYS = ['farmId', 'amount', 'updatedAt'].toSorted();

// ---- farm create (D5-1 .. D5-5) ----

async function openMenu(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.orchards);
  const trigger = await screen.findByRole('button', {
    name: new RegExp(`^${t('shell.farmSwitcher')}`),
  });
  await rendered.user.click(trigger);
  const menu = await screen.findByRole('menu');
  return { ...rendered, menu };
}
const createItem = (menu: HTMLElement) =>
  within(menu).queryByRole('menuitem', { name: t('shell.farmCreate.open') });

async function openForm(email = 'sahib@shoomla.az') {
  const opened = await openMenu(email);
  await opened.user.click(createItem(opened.menu)!);
  const dialog = await screen.findByRole('dialog', { name: t('shell.farmCreate.title') });
  const name = within(dialog).getByLabelText(t('shell.farmCreate.name'), { exact: false });
  const region = within(dialog).getByLabelText(t('shell.farmCreate.region'), { exact: false });
  const save = within(dialog).getByRole('button', { name: t('shell.farmCreate.save') });
  return { ...opened, dialog, name, region, save };
}

describe('BW8d5 farm create', () => {
  test('D5-1 «Qəbələ Bağı», region empty: body exactly {clientUuid, name}; the switcher lists it', async () => {
    const posts = bodiesOf('POST', /\/v1\/farms$/);
    const { user, name, save } = await openForm();
    await user.type(name, 'Qəbələ Bağı');
    await user.click(save);
    expect(await screen.findByText(t('shell.farmCreate.saved'))).toBeTruthy();
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(keysOf(posts[0])).toEqual(['clientUuid', 'name']);
    expect(posts[0]).toMatchObject({ name: 'Qəbələ Bağı' });
    expect(posts[0]!.clientUuid).toMatch(/^[0-9a-f-]{36}$/);
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: `${t('shell.farmSwitcher')}: Qəbələ Bağı` }),
      ).toBeTruthy(),
    );
  });

  test('D5-1 with a region: the body keys are inside the openapi set; `location` trimmed', async () => {
    const posts = bodiesOf('POST', /\/v1\/farms$/);
    const { user, name, region, save } = await openForm();
    await user.type(name, 'Qəbələ Bağı');
    await user.type(region, ' Qəbələ rayonu ');
    await user.click(save);
    await screen.findByText(t('shell.farmCreate.saved'));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(keysOf(posts[0])).toEqual(declared('POST', '/v1/farms'));
    expect(posts[0]).toMatchObject({ name: 'Qəbələ Bağı', location: 'Qəbələ rayonu' });
  });

  test('D5-1 (mock) 201 answers exactly `FarmResponseDTO`', async () => {
    const answer = await send('sahib@shoomla.az', 'POST', '/farms', {
      clientUuid: crypto.randomUUID(),
      name: 'QA DTO Bağı',
    });
    expect(answer.status).toBe(201);
    expect(keysOf(answer.data)).toEqual(FARM_DTO_KEYS);
    expect(answer.data).toMatchObject({
      name: 'QA DTO Bağı',
      location: null,
      status: 'ACTIVE',
      parcelCount: 0,
      areaM2: 0,
      treeCount: 0,
    });
  });

  test('D5-2 a failed create saved again from the same form carries the same `clientUuid`; one farm', async () => {
    const posts = bodiesOf('POST', /\/v1\/farms$/);
    let failed = false;
    server.use(
      http.post(`${v1}/farms`, async ({ request }) => {
        if (failed) return undefined;
        failed = true;
        // The mock writes the farm, then the answer is lost.
        await fetch(request.url, {
          method: 'POST',
          headers: request.headers,
          body: await request.clone().text(),
        });
        return HttpResponse.json({ error: { code: 'INTERNAL', message: 'Lost' } }, { status: 500 });
      }),
    );
    const { user, name, save } = await openForm();
    await user.type(name, 'Qəbələ Bağı');
    await user.click(save);
    expect(await screen.findByText(t('common.errors.generic'))).toBeTruthy();
    await waitFor(() => expect(save).toHaveProperty('disabled', false));
    await user.click(save);
    expect(await screen.findByText(t('shell.farmCreate.saved'))).toBeTruthy();
    // The form's two saves, plus the stub's own pass-through request of the first one.
    await waitFor(() => expect(posts.length).toBeGreaterThanOrEqual(3));
    const uuids = new Set(posts.map((body) => body.clientUuid));
    expect(uuids.size).toBe(1);
    expect(FARMS.filter((farm) => farm.name === 'Qəbələ Bağı')).toHaveLength(1);
  });

  test('D5-2 (mock) the same `clientUuid` again returns the farm it created, even with the limit full', async () => {
    const body = { clientUuid: crypto.randomUUID(), name: 'QA Təkrar Bağı' };
    const first = await send('sahib@shoomla.az', 'POST', '/farms', body);
    // org-main's limit is 3: the farm above filled it.
    const other = await send('sahib@shoomla.az', 'POST', '/farms', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Başqa Bağı',
    });
    const again = await send('sahib@shoomla.az', 'POST', '/farms', body);
    expect([first.status, other.status, again.status]).toEqual([201, 422, 201]);
    expect((again.data as { id: string }).id).toBe((first.data as { id: string }).id);
    expect(FARMS.filter((farm) => farm.name === 'QA Təkrar Bağı')).toHaveLength(1);
  });

  test('D5-3 (mock) the limit: 422 rule R-51 with `details.farmLimit`', async () => {
    await send('sahib@shoomla.az', 'POST', '/farms', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Bir',
    });
    const full = await send('sahib@shoomla.az', 'POST', '/farms', {
      clientUuid: crypto.randomUUID(),
      name: 'QA İki',
    });
    expect(full.status).toBe(422);
    expect(full.error).toMatchObject({
      code: 'VALIDATION',
      rule: 'R-51',
      details: { farmLimit: 3 },
    });
  });

  test('D5-3 the limit shows the form text; the values stay', async () => {
    await send('sahib@shoomla.az', 'POST', '/farms', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Bir',
    });
    const { user, dialog, name, save } = await openForm();
    await user.type(name, 'Qəbələ Bağı');
    await user.click(save);
    expect(await within(dialog).findByText(t('shell.farmCreate.limit'))).toBeTruthy();
    expect(name).toHaveProperty('value', 'Qəbələ Bağı');
  });

  test('D5-5 (mock) a Menecer scoped to some farms: 403 `FORBIDDEN_SCOPE`', async () => {
    const manager = USERS.find((item) => item.id === 'u-man')!;
    manager.farmIds = ['f1', 'f2'];
    const answer = await send('menecer@shoomla.az', 'POST', '/farms', {
      clientUuid: crypto.randomUUID(),
      name: 'QA Menecer Bağı',
    });
    expect(answer.status).toBe(403);
    expect(answer.error?.code).toBe('FORBIDDEN_SCOPE');
  });

  test('D5-5 «Yeni bağ yarat»: Sahib and Menecer of every farm yes; a scoped Menecer, the Mühasib no', async () => {
    for (const [email, shown] of [
      ['sahib@shoomla.az', true],
      ['menecer@shoomla.az', true],
      ['muhasib@shoomla.az', false],
    ] as const) {
      const { menu } = await openMenu(email);
      expect({ email, shown: createItem(menu) !== null }).toEqual({ email, shown });
      cleanup();
    }
    USERS.find((item) => item.id === 'u-man')!.farmIds = ['f1', 'f2'];
    const { menu } = await openMenu('menecer@shoomla.az');
    expect(createItem(menu)).toBeNull();
  });

  test('D5-5 the switcher reads `/me` `allFarms` (the backend flag), not the empty scope list', async () => {
    server.use(
      http.get(`${v1}/auth/me`, async ({ request }) => {
        // The inner read is marked so this stub lets it through to the mock.
        if (request.headers.get('x-test-pass')) return undefined;
        const headers = new Headers(request.headers);
        headers.set('x-test-pass', '1');
        const real = await fetch(request.url, { headers });
        const body = (await real.json()) as { data: Record<string, unknown> };
        return HttpResponse.json({ ...body, data: { ...body.data, allFarms: false } });
      }),
    );
    const { menu } = await openMenu('sahib@shoomla.az');
    expect(createItem(menu)).toBeNull();
  });

  test('D5-5 a 403 on the save toasts the forbidden text; the form stays', async () => {
    server.use(
      http.post(`${v1}/farms`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'FORBIDDEN_SCOPE',
              message: 'Creating a farm needs access to every farm',
            },
          },
          { status: 403 },
        ),
      ),
    );
    const { user, dialog, name, save } = await openForm();
    await user.type(name, 'Qəbələ Bağı');
    await user.click(save);
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeTruthy();
    expect(dialog.isConnected).toBe(true);
  });
});

// ---- the initial investment (D5-6 .. D5-13) ----

async function openCapex(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  await screen.findByText(t('finance.capex.title'));
  return view;
}
const editButton = () => screen.findByRole('button', { name: t('finance.capex.initialEdit') });
const input = () => screen.getByRole('textbox', { name: t('finance.capex.initial') });
const saveButton = () => screen.getByRole('button', { name: t('finance.capex.initialSave') });

describe('BW8d5 initial investment', () => {
  test('D5-6 Quba: `GET /v1/farm-settings/initial-investment?farmId=f1`; the card shows `amount`', async () => {
    db.initialCapital.set('f1', 5_000_000);
    const reads = recordRequests('GET', /\/v1\/farm-settings\/initial-investment$/);
    await openCapex();
    expect(await screen.findByText(money(5_000_000))).toBeTruthy();
    expect(reads.some((url) => new URL(url).searchParams.get('farmId') === 'f1')).toBe(true);
  });

  test('D5-6 (mock) the GET answers `InitialInvestmentResponseDTO` with the settings token', async () => {
    db.initialCapital.set('f1', 5_000_000);
    const one = await send(
      'sahib@shoomla.az',
      'GET',
      '/farm-settings/initial-investment?farmId=f1',
    );
    expect(one.status).toBe(200);
    expect(keysOf(one.data)).toEqual(INVESTMENT_KEYS);
    expect(one.data).toEqual({
      farmId: 'f1',
      amount: 5_000_000,
      updatedAt: FARM_SETTINGS.f1!.updatedAt,
    });
  });

  test('D5-7 «Bütün bağlar»: `farmId=all` → the sum, no pencil', async () => {
    db.initialCapital.set('f1', 5_000_000);
    db.initialCapital.set('f2', 1_000_000);
    const reads = recordRequests('GET', /\/v1\/farm-settings\/initial-investment$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    await openCapex();
    expect(await screen.findByText(money(6_000_000))).toBeTruthy();
    expect(reads.some((url) => new URL(url).searchParams.get('farmId') === 'all')).toBe(true);
    expect(screen.queryByRole('button', { name: t('finance.capex.initialEdit') })).toBeNull();
    const all = await send(
      'sahib@shoomla.az',
      'GET',
      '/farm-settings/initial-investment?farmId=all',
    );
    expect(all.data).toEqual({ farmId: null, amount: 6_000_000, updatedAt: null });
  });

  test('D5-8 write 50 000 ₼: `PUT /v1/farm-settings/initial-investment {farmId, updatedAt, amount}`; no old route', async () => {
    const puts = bodiesOf('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const old = recordRequests('PUT', /\/v1\/finance\/initial-capital$/);
    const token = FARM_SETTINGS.f1!.updatedAt;
    const { user } = await openCapex();
    await user.click(await editButton());
    await user.type(input(), '50000');
    await user.click(saveButton());
    expect(await screen.findByText(t('finance.capex.initialSaved'))).toBeTruthy();
    expect(await screen.findByText(money(5_000_000))).toBeTruthy();
    expect(puts).toEqual([{ farmId: 'f1', updatedAt: token, amount: 5_000_000 }]);
    expect(keysOf(puts[0])).toEqual(declared('PUT', '/v1/farm-settings/initial-investment'));
    expect(old).toHaveLength(0);
    expect(db.initialCapital.get('f1')).toBe(5_000_000);
  });

  test('D5-8 (mock) a changed amount moves the settings token; the settings read shows the same one', async () => {
    const token = FARM_SETTINGS.f1!.updatedAt;
    const put = await send('sahib@shoomla.az', 'PUT', '/farm-settings/initial-investment', {
      farmId: 'f1',
      updatedAt: token,
      amount: 7_000,
    });
    expect(put.status).toBe(200);
    expect(keysOf(put.data)).toEqual(INVESTMENT_KEYS);
    const next = (put.data as { updatedAt: string }).updatedAt;
    expect(next).not.toBe(token);
    const settings = await send('sahib@shoomla.az', 'GET', '/farm-settings?farmId=f1');
    expect((settings.data as { updatedAt: string }).updatedAt).toBe(next);
  });

  test('D5-9 the same amount again sends nothing', async () => {
    db.initialCapital.set('f1', 5_000_000);
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const { user } = await openCapex();
    await user.click(await editButton());
    await user.clear(input());
    await user.type(input(), '50000');
    await user.click(saveButton());
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: t('finance.capex.initial') })).toBeNull(),
    );
    expect(puts).toHaveLength(0);
  });

  test('D5-10 a stale token: 409 → the stale toast, the card re-read, the edit closed', async () => {
    db.initialCapital.set('f1', 5_000_000);
    server.use(
      http.put(
        `${v1}/farm-settings/initial-investment`,
        () => {
          db.initialCapital.set('f1', 9_000_000);
          return HttpResponse.json(
            { error: { code: 'STALE_UPDATE', message: 'Changed', rule: '3.0.4-1' } },
            { status: 409 },
          );
        },
        { once: true },
      ),
    );
    const { user } = await openCapex();
    await user.click(await editButton());
    await user.clear(input());
    await user.type(input(), '60000');
    await user.click(saveButton());
    expect(await screen.findByText(t('common.errors.stale'))).toBeTruthy();
    expect(await screen.findByText(money(9_000_000))).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: t('finance.capex.initial') })).toBeNull();
  });

  test('D5-10 (mock) an old token: a changed amount 409, the unchanged amount 200', async () => {
    db.initialCapital.set('f1', 5_000_000);
    const body = { farmId: 'f1', updatedAt: '2020-01-01T00:00:00.000Z' };
    const changed = await send('sahib@shoomla.az', 'PUT', '/farm-settings/initial-investment', {
      ...body,
      amount: 6_000_000,
    });
    const same = await send('sahib@shoomla.az', 'PUT', '/farm-settings/initial-investment', {
      ...body,
      amount: 5_000_000,
    });
    expect([changed.status, changed.error?.code, same.status]).toEqual([409, 'STALE_UPDATE', 200]);
  });

  test('D5-11 clear to empty: the confirm, then `amount: 0`', async () => {
    db.initialCapital.set('f1', 500_000);
    const puts = bodiesOf('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const { user } = await openCapex();
    await user.click(await editButton());
    await user.clear(input());
    await user.click(saveButton());
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.capex.clearTitle') }),
    );
    await user.click(dialog.getByRole('button', { name: t('finance.capex.clearConfirm') }));
    expect(await screen.findByText(t('finance.capex.initialEmpty'))).toBeTruthy();
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toMatchObject({ farmId: 'f1', amount: 0 });
  });

  test('D5-12 (Q521 a) `amount: null` reads as 0: «yazılmayıb»; an empty save sends nothing', async () => {
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const answer = await send(
      'sahib@shoomla.az',
      'GET',
      '/farm-settings/initial-investment?farmId=f1',
    );
    expect((answer.data as { amount: unknown }).amount).toBeNull();
    const { user } = await openCapex();
    expect(await screen.findByText(t('finance.capex.initialEmpty'))).toBeTruthy();
    await user.click(await editButton());
    expect(input()).toHaveProperty('value', '');
    await user.click(saveButton());
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: t('finance.capex.initial') })).toBeNull(),
    );
    expect(puts).toHaveLength(0);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('D5-13 (mock) no finance read: 403; the Mühasib reads but does not write', async () => {
    const path = '/farm-settings/initial-investment?farmId=f1';
    const agronomist = await send('aqronom@shoomla.az', 'GET', path);
    const accountant = await send('muhasib@shoomla.az', 'GET', path);
    const write = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/initial-investment', {
      farmId: 'f1',
      updatedAt: FARM_SETTINGS.f1!.updatedAt,
      amount: 1,
    });
    expect([agronomist.status, agronomist.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
    expect(accountant.status).toBe(200);
    expect([write.status, write.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });

  test('D5-13 the Mühasib sees the figure without a pencil', async () => {
    db.initialCapital.set('f1', 5_000_000);
    await openCapex('muhasib@shoomla.az');
    expect(await screen.findByText(money(5_000_000))).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('finance.capex.initialEdit') })).toBeNull();
  });

  test('D5-8 busy: one PUT on a double save', async () => {
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const { user } = await openCapex();
    await user.click(await editButton());
    await user.type(input(), '2000');
    const release = holdRequests('put', '/v1/farm-settings/initial-investment');
    await user.dblClick(saveButton());
    expect(saveButton()).toHaveAttribute('aria-busy', 'true');
    release();
    expect(await screen.findByText(t('finance.capex.initialSaved'))).toBeTruthy();
    expect(puts).toHaveLength(1);
  });
});

test('code review A2: a lost answer, then a corrected farm: another clientUuid', async () => {
  server.use(http.post(`${v1}/farms`, () => HttpResponse.error()));
  const posts = bodiesOf('POST', /\/v1\/farms$/);
  const { user, name, region, save } = await openForm();
  await user.type(name, 'Qəbələ Bağı');
  for (const count of [1, 2, 3]) {
    if (count === 3) await user.type(region, 'Qəbələ');
    await waitFor(() => expect(save).toHaveProperty('disabled', false));
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(count));
  }
  const keys = posts.map((post) => post.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
