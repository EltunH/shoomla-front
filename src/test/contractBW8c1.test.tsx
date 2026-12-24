// Group BW8c, sub-slice BW8c1 (docs/inventory/drafts/bw8c-parties-employees.md «BW8c1», rows C1-1 .. C1-19): the party
// list, form, switch, detail, delete and export move to the backend contract (api/openapi.json at 82533ed). Owner
// questions on their «Tövsiyəm»: Q507 a (= Q-BW8c-1: the mock lists by name like the backend), Q508 (sync A2:
// `q` from one letter), Q509 a (= Q-BW8c-3: every party text capped at 200), Q510 a (= Q-BW8c-4: the mock's `balance`
// stays a BR-30 extra, «—» without it), a 404 of the summary or the impact is an error (sync A2).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { Party } from '@/features/registry';
import { db } from '@/mocks/db';
import { STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { formatMoney, formatNumber, formatQuantity } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
type Tab = 'customers' | 'suppliers' | 'landowners';
const TYPE = { customers: 'CUSTOMER', suppliers: 'SUPPLIER', landowners: 'LANDOWNER' } as const;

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

/** A party exactly as openapi `PartyResponseDTO` (no mock extra `balance`). */
const dto = (name: string, extra: Partial<Party> = {}) => ({
  id: `pty-dto-${name}`,
  createdAt: STAMP,
  updatedAt: STAMP,
  farmId: 'f1',
  name,
  type: 'CUSTOMER',
  legalForm: null,
  category: null,
  phone: null,
  address: null,
  taxId: null,
  note: null,
  active: true,
  source: 'USER',
  ...extra,
});

/** Adds a party of f1 to the mock (a fresh one: no ledger, no tara). */
function seedParty(name: string, type: Party['type'] = 'CUSTOMER', extra: Partial<Party> = {}) {
  const party: Party = {
    ...(dto(name, { type }) as Party),
    id: `pty-c1-${name}`,
    source: 'USER',
    ...extra,
  };
  db.parties = [...db.parties, party];
  return party;
}

const rowNames = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('button')[0]?.textContent);

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('button')[0]?.textContent === name) as HTMLElement;

async function openTab(tab: Tab, email = 'sahib@shoomla.az') {
  signInAs(email);
  useFarmScopeStore.setState({ selection: 'f1' });
  const rendered = renderApp(ROUTES.registryTab(tab));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowNames(table).length).toBeGreaterThan(0));
  return { ...rendered, table };
}

async function openNew(tab: Tab) {
  const rendered = await openTab(tab);
  const title = t(`registry.form.newTitle.${TYPE[tab]}`);
  await rendered.user.click(screen.getByRole('button', { name: title }));
  const dialog = await screen.findByRole('dialog', { name: title });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    note: within(dialog).getByLabelText(t('registry.form.note'), { exact: false }),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

async function openDetail(tab: Tab, name: string, email?: string) {
  const rendered = await openTab(tab, email);
  await rendered.user.click(within(rendered.table).getByRole('button', { name }));
  const detail = await screen.findByRole('dialog', { name });
  return { ...rendered, detail };
}

async function openDelete(tab: Tab, name: string) {
  const rendered = await openDetail(tab, name);
  await rendered.user.click(
    within(rendered.detail).getByRole('button', { name: t('common.actions.delete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
  const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
  return { ...rendered, dialog, confirm };
}

const impactMissing = () =>
  server.use(
    http.get(`${v1}/parties/:id/delete-impact`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Party not found', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );
/** Nothing in the way at the impact read; the delete itself refuses. */
const impactFree = () =>
  server.use(
    http.get(`${v1}/parties/:id/delete-impact`, () =>
      HttpResponse.json({ data: { balance: null, linkedCount: 0 } }),
    ),
  );

const LIST_PATH = /\/v1\/parties$/;

describe('BW8c1 list', () => {
  test('C1-1: Quba «Müştərilər» asks page 1 of 20 with no sort; DTO rows parse; «Daha çox» reads page 2', async () => {
    const lists = recordRequests('GET', LIST_PATH);
    const rows = Array.from({ length: 25 }, (_, index) =>
      dto(`Müştəri ${String(index + 1).padStart(2, '0')}`),
    );
    server.use(
      http.get(`${v1}/parties`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get('type') !== 'CUSTOMER' || params.has('similarTo')) return undefined;
        const page = Number(params.get('page'));
        const limit = Number(params.get('limit'));
        return HttpResponse.json({
          data: rows.slice((page - 1) * limit, page * limit),
          meta: { page, limit, total: rows.length, totalCapped: false },
        });
      }),
    );
    const { user, table } = await openTab('customers');
    expect(rowNames(table)).toHaveLength(20);
    expect(rowNames(table)[0]).toBe('Müştəri 01');
    expect(queryOf(lists[0]!)).toEqual([
      ['farmId', 'f1'],
      ['limit', '20'],
      ['page', '1'],
      ['type', 'CUSTOMER'],
    ]);
    await user.click(screen.getByRole('button', { name: t('common.actions.loadMore') }));
    await waitFor(() => expect(rowNames(table)).toHaveLength(25));
    expect(lists.map((url) => new URL(url).searchParams.get('page'))).toContain('2');
    expect(lists.every((url) => !new URL(url).searchParams.has('sort'))).toBe(true);
  });

  test('C1-2: a party picker reads every page of the active parties (active=true, limit 100), never `sort`', async () => {
    for (let index = 1; index <= 130; index += 1)
      seedParty(`Sahib ${String(index).padStart(3, '0')}`, 'LANDOWNER');
    const reads = recordRequests('GET', LIST_PATH);
    const answers = recordAnswers('GET', LIST_PATH);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await user.click(await screen.findByRole('button', { name: t('finance.tabs.opex.action') }));
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') });
    const landowners = () =>
      reads.filter((url) => new URL(url).searchParams.get('type') === 'LANDOWNER');
    await waitFor(() => expect(landowners()).toHaveLength(2));
    expect(landowners().map(queryOf)).toEqual(
      ['1', '2'].map((page) => [
        ['active', 'true'],
        ['farmId', 'f1'],
        ['limit', '100'],
        ['page', page],
        ['type', 'LANDOWNER'],
      ]),
    );
    // The backend's order: by name.
    await waitFor(() => expect(answers.length).toBeGreaterThan(0));
    const first = answers.find(
      (answer) =>
        Array.isArray((answer.json as { data?: unknown[] } | null)?.data) &&
        ((answer.json as { data: { type: string }[] }).data[0]?.type ?? '') === 'LANDOWNER',
    );
    expect(first).toBeDefined();
    const names = (first!.json as { data: { name: string }[] }).data.map((row) => row.name);
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b, 'az')));
  });

  test('C1-3 (sync A2 F9): one letter filters; at most 100 characters are asked', async () => {
    const lists = recordRequests('GET', LIST_PATH);
    const { user, table } = await openTab('customers');
    const search = screen.getByRole('searchbox', { name: t('registry.searchLabel') });
    expect(rowNames(table)).toHaveLength(4);
    await user.type(search, 'z');
    await waitFor(() =>
      expect(lists.some((url) => new URL(url).searchParams.get('q') === 'z')).toBe(true),
    );
    await user.clear(search);
    await user.click(search);
    await user.paste('x'.repeat(130));
    await waitFor(() =>
      expect(lists.some((url) => new URL(url).searchParams.get('q') === 'x'.repeat(100))).toBe(
        true,
      ),
    );
  });

  test('C1-4: the mock lists by name like the backend; a header click still sorts', async () => {
    const { user, table } = await openTab('customers');
    expect(rowNames(table)).toEqual([
      'Aaf Meyvə MMC',
      'Araz Market ASC',
      'Bakı Marketləri ASC',
      'Fermer Kooperativi',
    ]);
    const name = within(
      within(table).getByRole('columnheader', {
        name: new RegExp(`^${t('registry.columns.name')}`),
      }),
    ).getByRole('button');
    await user.click(name);
    await user.click(name);
    expect(rowNames(table)[0]).toBe('Fermer Kooperativi');
  });

  test('C1-5: «Bütün bağlar» sends farmId=all, merges the rows, offers no writes', async () => {
    const lists = recordRequests('GET', LIST_PATH);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'all' });
    renderApp(ROUTES.registryTab('customers'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowNames(table).length).toBeGreaterThan(4));
    expect(new URL(lists[0]!).searchParams.get('farmId')).toBe('all');
    expect(screen.queryByRole('button', { name: t('registry.form.newTitle.CUSTOMER') })).toBeNull();
    expect(within(table).queryAllByRole('switch')).toHaveLength(0);
  });
});

describe('BW8c1 form', () => {
  test('C1-6: the create body has the openapi keys; a retry of the same open form carries the same clientUuid', async () => {
    server.use(
      http.post(
        `${v1}/parties`,
        async ({ request }) => {
          // The backend wrote the row, the answer was lost on the way.
          await fetch(request.clone());
          return HttpResponse.error();
        },
        { once: true },
      ),
    );
    const posts = recordBodies('POST', LIST_PATH);
    const { user, dialog, name, add } = await openNew('customers');
    await user.type(name, 'Araz MMC');
    await user.click(add);
    await waitFor(() => expect(add).toBeEnabled());
    expect(dialog).toBeInTheDocument();
    await user.click(add);
    expect(
      await screen.findByText(t('registry.toast.created', { name: 'Araz MMC' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(posts.every((post) => post.body !== null)).toBe(true));
    expect(posts.length).toBeGreaterThanOrEqual(3);
    expect(keysOf(posts[0]!.body)).toEqual([
      'address',
      'category',
      'clientUuid',
      'farmId',
      'legalForm',
      'name',
      'note',
      'phone',
      'taxId',
      'type',
    ]);
    const uuids = new Set(posts.map((post) => post.body!.clientUuid));
    expect(uuids.size).toBe(1);
    expect([...uuids][0]).toMatch(UUID_V4);
    expect(db.parties.filter((party) => party.name === 'Araz MMC')).toHaveLength(1);
  });

  test('C1-6: a new open of the form is a new clientUuid', async () => {
    const posts = recordBodies('POST', LIST_PATH);
    const { user, name, add } = await openNew('customers');
    await user.type(name, 'Araz MMC 1');
    await user.click(add);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.form.newTitle.CUSTOMER'),
    });
    await user.type(
      within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
      'Araz MMC 2',
    );
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(posts).toHaveLength(2));
    await waitFor(() => expect(posts.every((post) => post.body !== null)).toBe(true));
    expect(posts[0]!.body!.clientUuid).not.toBe(posts[1]!.body!.clientUuid);
  });

  test('C1-7: a note of 201 characters is a field error, no request', async () => {
    const posts = recordRequests('POST', LIST_PATH);
    const { user, dialog, name, note, add } = await openNew('customers');
    await user.type(name, 'Araz MMC');
    await user.click(note);
    await user.paste('x'.repeat(201));
    await user.click(add);
    expect(await within(dialog).findByText(t('validation.textTooLong'))).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    // The mock holds the backend's cap too.
    const answer = await send('sahib@shoomla.az', 'POST', '/parties', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Uzun qeyd',
      type: 'CUSTOMER',
      note: 'x'.repeat(201),
    });
    expect(answer.status).toBe(422);
  });

  test('C1-8: a name another type holds: with the mock details the clash text; without details the field error naming the typed name', async () => {
    const { user, dialog, name, add } = await openNew('suppliers');
    await user.type(name, 'Araz Market ASC');
    await user.click(add);
    expect(
      await screen.findByText(
        t('registry.form.clash', {
          name: 'Araz Market ASC',
          type: t('registry.form.typeLower.CUSTOMER'),
          typed: 'Araz Market ASC',
          own: t('registry.form.typeLower.SUPPLIER'),
        }),
      ),
    ).toBeInTheDocument();
    server.use(
      http.post(`${v1}/parties`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'This farm already has a party with this name',
              rule: '3.10.5-unique',
              requestId: 'r',
            },
          },
          { status: 422 },
        ),
      ),
    );
    await user.clear(name);
    await user.type(name, 'araz market asc');
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.form.nameTaken', { name: 'araz market asc' })),
    ).toBeInTheDocument();
  });

  test('C1-9: an edit sends PATCH with the row farm, updatedAt and the fields; a 409 toasts and reads the list again', async () => {
    const patches = recordBodies('PATCH', /\/v1\/parties\/pty-c-02$/);
    const { user, table } = await openTab('customers');
    await user.click(
      within(table).getByRole('button', { name: `${t('common.actions.edit')}: Aaf Meyvə MMC` }),
    );
    const form = await screen.findByRole('dialog', {
      name: t('registry.form.editTitle.CUSTOMER'),
    });
    const phone = within(form).getByLabelText(t('registry.form.phone'), { exact: false });
    await user.clear(phone);
    await user.type(phone, '+994 50 111 22 33');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    await screen.findByText(t('registry.toast.updated', { name: 'Aaf Meyvə MMC' }));
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual([
      'address',
      'category',
      'farmId',
      'legalForm',
      'name',
      'note',
      'phone',
      'taxId',
      'updatedAt',
    ]);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', phone: '+994 50 111 22 33' });

    server.use(
      http.patch(`${v1}/parties/:id`, () =>
        HttpResponse.json(
          { error: { code: 'STALE_UPDATE', message: 'changed', requestId: 'r' } },
          { status: 409 },
        ),
      ),
    );
    const lists = recordRequests('GET', LIST_PATH);
    await user.click(
      within(table).getByRole('button', { name: `${t('common.actions.edit')}: Aaf Meyvə MMC` }),
    );
    const again = await screen.findByRole('dialog', {
      name: t('registry.form.editTitle.CUSTOMER'),
    });
    await user.type(
      within(again).getByLabelText(t('registry.form.note'), { exact: false }),
      'yeni',
    );
    await user.click(within(again).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    await waitFor(() => expect(lists.length).toBeGreaterThan(0));
  });

  test('C1-10: switching a party off sends {farmId, updatedAt, active:false}; the pickers no longer get it', async () => {
    const patches = recordBodies('PATCH', /\/v1\/parties\/pty-c-06$/);
    const { user, table } = await openTab('customers');
    await user.click(
      within(rowOf(table, 'Araz Market ASC')).getByRole('switch', {
        name: t('registry.toggleActive', { name: 'Araz Market ASC' }),
      }),
    );
    const ask = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Araz Market ASC' }),
    });
    await user.click(within(ask).getByRole('button', { name: t('registry.deactivate.confirm') }));
    await screen.findByText(t('registry.toast.deactivated', { name: 'Araz Market ASC' }));
    await waitFor(() => expect(patches[0]?.body).not.toBeNull());
    expect(keysOf(patches[0]!.body)).toEqual(['active', 'farmId', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', active: false });
    const picker = await send(
      'sahib@shoomla.az',
      'GET',
      '/parties?farmId=f1&type=CUSTOMER&active=true&page=1&limit=100',
    );
    const names = (picker.data as { name: string }[]).map((row) => row.name);
    expect(names).not.toContain('Araz Market ASC');
    expect(names).not.toContain('Fermer Kooperativi');
    expect(names).toContain('Aaf Meyvə MMC');
  });
});

describe('BW8c1 balance, detail, delete', () => {
  test('C1-11: a row with the mock balance (BR-30 extra) shows it', async () => {
    const { table } = await openTab('customers');
    // Compared on the raw text: the amount carries no-break spaces.
    expect(rowOf(table, 'Bakı Marketləri ASC').textContent).toContain(formatMoney(1_240_000));
  });

  test('C1-11: without the mock balance the cell is «—»', async () => {
    server.use(
      http.get(`${v1}/parties`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get('type') !== 'SUPPLIER' || params.has('similarTo')) return undefined;
        return HttpResponse.json({
          data: [dto('Yalnız DTO', { type: 'SUPPLIER' })],
          meta: { page: 1, limit: 20, total: 1, totalCapped: false },
        });
      }),
    );
    const { table } = await openTab('suppliers');
    const row = rowOf(table, 'Yalnız DTO');
    const cells = within(row).getAllByRole('cell');
    const header = within(table).getAllByRole('columnheader');
    const balanceAt = header.findIndex((cell) =>
      cell.textContent.startsWith(t('registry.columns.balance')),
    );
    expect(cells[balanceAt]).toHaveTextContent(/^—$/);
  });

  test('C1-12 (sync A2 F8): the summary answers 404: the error with a retry, no «—»', async () => {
    server.use(
      http.get(`${v1}/parties/:id/summary`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'r' } },
          { status: 404 },
        ),
      ),
      http.get(`${v1}/parties`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get('type') !== 'CUSTOMER' || params.has('similarTo')) return undefined;
        return HttpResponse.json({
          data: [dto('Yalnız DTO')],
          meta: { page: 1, limit: 20, total: 1, totalCapped: false },
        });
      }),
    );
    const { detail } = await openDetail('customers', 'Yalnız DTO');
    expect(
      await within(detail).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(within(detail).queryByText(t('registry.related.sales'))).toBeNull();
    expect(within(detail).getByRole('button', { name: t('common.actions.edit') })).toBeEnabled();
  });

  test('C1-13 (sync A2 F8): the impact read answers 404: the error, «Sil» off', async () => {
    seedParty('Araz MMC');
    impactMissing();
    const { dialog, confirm } = await openDelete('customers', 'Araz MMC');
    expect(
      await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(confirm).toBeDisabled();
  });

  test('C1-14: delete sends ?farmId of the row, the mock answers 200 with the row; toast; the list drops it', async () => {
    const party = seedParty('Araz MMC');
    const deletes = recordRequests('DELETE', /\/v1\/parties\//);
    const answers = recordAnswers('DELETE', /\/v1\/parties\//);
    const { user, table, confirm } = await openDelete('customers', 'Araz MMC');
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'Araz MMC' })),
    ).toBeInTheDocument();
    expect(queryOf(deletes[0]!)).toEqual([['farmId', 'f1']]);
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(answers[0]).toMatchObject({ status: 200, json: { data: { id: party.id } } });
    await waitFor(() => expect(rowNames(table)).not.toContain('Araz MMC'));
  });

  test('C1-15: confirm while the party has an open balance: the blocked text with the amount', async () => {
    impactFree();
    const { user, dialog, confirm } = await openDelete('customers', 'Bakı Marketləri ASC');
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    const text = t('registry.delete.blocked', { amount: formatMoney(1_240_000) }).replace(
      /<\/?strong>/g,
      '',
    );
    expect(
      await within(dialog).findByText(
        (_, node) => node?.tagName === 'P' && node.textContent === text,
      ),
    ).toBeInTheDocument();
  });

  test.each([
    [
      'fuelMilli',
      12_500,
      () => t('registry.delete.blockedFuel', { litres: formatQuantity(12_500, 'L') }),
    ],
    ['taraMilli', 40_000, () => t('registry.delete.blockedTara', { qty: formatNumber(40) })],
    // Sync A2 F1: the tara deposit, with its amount or (hidden from the caller) without.
    [
      'openDeposit',
      15_000,
      () => t('registry.delete.blockedDeposit', { amount: formatMoney(15_000) }),
    ],
    ['nothing', undefined, () => t('registry.delete.blockedDepositHidden')],
  ] as const)(
    'C1-16: a refusal with details.%s shows its own blocked text',
    async (key, value, text) => {
      seedParty('Araz MMC');
      impactFree();
      server.use(
        http.delete(`${v1}/parties/:id`, () =>
          HttpResponse.json(
            {
              error: {
                code: 'VALIDATION',
                message: 'owes',
                rule: '3.10.5-balance',
                details: { [key]: value },
                requestId: 'r',
              },
            },
            { status: 422 },
          ),
        ),
      );
      const { user, dialog, confirm } = await openDelete('customers', 'Araz MMC');
      await waitFor(() => expect(confirm).toBeEnabled());
      await user.click(confirm);
      const plain = text().replace(/<\/?strong>/g, '');
      expect(
        await within(dialog).findByText(
          (_, node) => node?.tagName === 'P' && node.textContent === plain,
        ),
      ).toBeInTheDocument();
      expect(confirm).toBeDisabled();
    },
  );

  test('C1-16: the mock refuses a party holding the farm tara with details.taraMilli', async () => {
    const answer = await send('sahib@shoomla.az', 'DELETE', '/parties/pty-c-05?farmId=f1');
    expect(answer.status).toBe(422);
    expect(answer.error).toMatchObject({ rule: '3.10.5-balance' });
    expect(answer.error?.details).toEqual({ taraMilli: expect.any(Number) as number });
  });

  test('C1-17: «İxrac» still asks the export route; a 404 is the error toast', async () => {
    const exports = recordRequests('GET', /\/v1\/parties\/export$/);
    const { user } = await openTab('suppliers');
    await user.click(screen.getByRole('button', { name: t('registry.export') }));
    await waitFor(() => expect(exports).toHaveLength(1));
    expect(queryOf(exports[0]!)).toEqual([
      ['farmId', 'f1'],
      ['type', 'SUPPLIER'],
    ]);
    expect(await screen.findByText(t('registry.exportDone'))).toBeInTheDocument();
    server.use(
      http.get(`${v1}/parties/export`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'r' } },
          { status: 404 },
        ),
      ),
    );
    await user.click(screen.getByRole('button', { name: t('registry.export') }));
    expect(await screen.findByText(t('exports.failed'))).toBeInTheDocument();
  });

  test('C1-18: the similar-name hint reads `similarTo`, the mock answers paged', async () => {
    seedParty('Araz MMC');
    const answers = recordAnswers('GET', LIST_PATH);
    const { user, dialog, name } = await openNew('customers');
    await user.type(name, 'Araz MMC.');
    expect(
      await within(dialog).findByText((_, node) =>
        Boolean(node?.textContent.includes('Araz MMC') && node.tagName === 'P'),
      ),
    ).toBeInTheDocument();
    const similar = answers.filter((answer) => new URL(answer.url).searchParams.has('similarTo'));
    await waitFor(() => expect(similar.at(-1)?.json).not.toBeNull());
    expect(new URL(similar.at(-1)!.url).searchParams.get('farmId')).toBe('f1');
    expect(similar.at(-1)!.json).toMatchObject({
      data: [{ name: 'Araz MMC' }],
      meta: { page: 1 },
    });
  });

  test('C1-19: rights: Viewer reads, Manager writes without delete, Accountant deletes, Agronomist reads none (BW8e2)', async () => {
    const viewer = await openTab('customers', 'baxis@shoomla.az');
    expect(screen.queryByRole('button', { name: t('registry.form.newTitle.CUSTOMER') })).toBeNull();
    expect(within(viewer.table).queryAllByRole('switch')).toHaveLength(0);
    cleanup();

    const manager = await openDetail('customers', 'Aaf Meyvə MMC', 'menecer@shoomla.az');
    expect(
      within(manager.detail).getByRole('button', { name: t('common.actions.edit') }),
    ).toBeTruthy();
    expect(
      within(manager.detail).queryByRole('button', { name: t('common.actions.delete') }),
    ).toBeNull();
    cleanup();
    expect((await send('menecer@shoomla.az', 'DELETE', '/parties/pty-c-06?farmId=f1')).status).toBe(
      403,
    );

    const accountant = await openDetail('customers', 'Aaf Meyvə MMC', 'muhasib@shoomla.az');
    expect(
      within(accountant.detail).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeTruthy();
    cleanup();

    // BW8e2: the tenure card names its landowner (`ownerName`), so the Aqronom's landowner read (BW8c conflict 3) is gone.
    expect(
      (await send('aqronom@shoomla.az', 'GET', '/parties?farmId=f1&type=LANDOWNER')).status,
    ).toBe(403);
    expect(
      (await send('aqronom@shoomla.az', 'GET', '/parties?farmId=f1&type=CUSTOMER')).status,
    ).toBe(403);
  });
});

test('code review A2: a lost answer, then a corrected party: another clientUuid', async () => {
  server.use(http.post(`${v1}/parties`, () => HttpResponse.error()));
  const posts = recordBodies('POST', LIST_PATH);
  const { user, name, add } = await openNew('customers');
  await user.type(name, 'Araz MMC');
  for (const count of [1, 2, 3]) {
    if (count === 3) await user.type(name, ' 2');
    await waitFor(() => expect(add).toBeEnabled());
    await user.click(add);
    await waitFor(() => expect(posts[count - 1]?.body).toBeTruthy());
  }
  const keys = posts.map((post) => post.body!.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
