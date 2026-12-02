// Group FX5, slice FX5a (docs/inventory/drafts/fx5a-error-mappings.md, behaviour rows A-1 .. A-15): the task-type edit
// maps 422 `3.10.5-water-facts` (api/openapi.json:35218) under «Qrup» (owner Q652 a); the user create / reset link /
// resend invite map 429 `3.2.5-mail-limit` (openapi:24389, :25501, :25612) to their own text (owner Q653 a). The mock
// holds both rules (DoD 5): WATER → another group refused while completed work of the type carries water hours, and
// OWNER_MAIL_LIMIT (100 account mails per organisation, rolling 24 h).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { metaOf } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const OWNER = 'sahib@shoomla.az';
const DAY_MS = 86_400_000;

type Json = {
  data?: { id?: string };
  error?: { code?: string; rule?: string; details?: { field?: string } };
};

async function send(method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === OWNER)!;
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
  return { status: response.status, ...json };
}

/** Every request of this method whose path matches, from now to the end of the test. */
function countRequests(method: string, path: RegExp) {
  const seen: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      seen.push(request.url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

// ---- task types ----

const record = (name: string) =>
  TASK_TYPES.find((item) => item.farmId === 'f1' && item.name === name);

/** A Quba task type of the group with a unit, and (unless `line` is null) one work line of it with water hours. */
async function typeWithLine(
  name: string,
  workGroup: 'WATER' | 'GENERAL',
  line: 'COMPLETED' | 'PARTIAL' | 'PENDING' | null,
) {
  const created = await send('POST', '/task-types', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    name,
    unitId: 'unit-hectare',
    workGroup,
  });
  expect(created.status).toBe(201);
  const id = created.data!.id!;
  if (line) {
    const base = db.workEntries.find(
      (entry) => entry.farmId === 'f1' && entry.status === 'COMPLETED',
    )!;
    db.workEntries.push({
      ...base,
      id: `we-fx5a-${id}`,
      taskTypeId: id,
      status: line,
      water: { lakeId: null, hoursMilli: 2_500 },
    });
  }
  return id;
}

const patchGroup = (id: string, workGroup: string) =>
  send('PATCH', `/task-types/${id}`, {
    farmId: 'f1',
    updatedAt: TASK_TYPES.find((item) => item.id === id)!.updatedAt,
    workGroup,
  });

async function openTaskEdit(name: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(OWNER);
  const rendered = renderApp(ROUTES.registryTab('tasks'));
  const table = await screen.findByRole('table');
  const row = await waitFor(() => {
    const found = within(table)
      .getAllByRole('row')
      .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent.trim() === name);
    expect(found).toBeTruthy();
    return found!;
  });
  await rendered.user.click(
    within(row).getByRole('button', { name: `${t('common.actions.edit')}: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.catalog.editTitle.tasks') });
  const group = within(dialog).getByLabelText<HTMLSelectElement>(
    new RegExp(`^${t('registry.catalog.tasks.form.group')}`),
  );
  const save = within(dialog).getByRole('button', { name: t('common.actions.save') });
  return { ...rendered, dialog, group, save };
}

const groupError = (dialog: HTMLElement, group: HTMLElement) =>
  dialog.querySelector(`#${CSS.escape(group.id)}-error`)?.textContent;

describe('FX5a task type: 422 3.10.5-water-facts', () => {
  test('A-1 WATER type with completed water work → «Adi iş»: the Q652 text under «Qrup»; dialog open; nothing saved', async () => {
    await typeWithLine('QA su növü', 'WATER', 'COMPLETED');
    const patches = countRequests('PATCH', /\/v1\/task-types\/[^/]+$/);
    const { user, dialog, group, save } = await openTaskEdit('QA su növü');
    await user.selectOptions(group, t('registry.catalog.tasks.group.GENERAL'));
    await user.click(save);
    const text = t('registry.catalog.tasks.form.waterFacts');
    await waitFor(() => expect(groupError(dialog, group)).toBe(text));
    expect(text).toBe(
      'Qrup dəyişmir: bu növdə su saatı yazılmış tamamlanmış iş var. Başqa qrup lazımdırsa, yeni iş növü yaradın.',
    );
    expect(dialog).toBeInTheDocument();
    expect(patches).toHaveLength(1);
    expect(record('QA su növü')?.group).toBe('IRRIGATION');
    // The busy button comes back (FX5a-2).
    await waitFor(() => expect(save).toBeEnabled());
    // A-3: picking «Suvarma» again clears the error; the save goes through.
    await user.selectOptions(group, t('registry.catalog.tasks.group.WATER'));
    expect(groupError(dialog, group)).toBeFalsy();
    await user.click(save);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  test('A-1 / A-2 the mock: WATER → GENERAL and → CHEMICAL refused 422 3.10.5-water-facts on workGroup (PARTIAL counts)', async () => {
    const id = await typeWithLine('QA su növü 2', 'WATER', 'PARTIAL');
    for (const target of ['GENERAL', 'CHEMICAL']) {
      const refused = await patchGroup(id, target);
      expect([
        refused.status,
        refused.error?.code,
        refused.error?.rule,
        refused.error?.details?.field,
      ]).toEqual([422, 'VALIDATION', '3.10.5-water-facts', 'workGroup']);
    }
    expect(record('QA su növü 2')?.group).toBe('IRRIGATION');
  });

  test('A-4 / A-6 no completed work (none, or a pending line only): WATER → GENERAL is saved', async () => {
    const none = await typeWithLine('QA su boş', 'WATER', null);
    expect((await patchGroup(none, 'GENERAL')).status).toBe(200);
    const pending = await typeWithLine('QA su plan', 'WATER', 'PENDING');
    expect((await patchGroup(pending, 'GENERAL')).status).toBe(200);
    expect(record('QA su plan')?.group).toBe('GENERAL');
  });

  test('A-5 moving into WATER stays free, also with completed work', async () => {
    const id = await typeWithLine('QA adi iş', 'GENERAL', 'COMPLETED');
    expect((await patchGroup(id, 'WATER')).status).toBe(200);
    expect(record('QA adi iş')?.group).toBe('IRRIGATION');
  });

  test('A-7 unit and group both changed: the unit rule answers first, its text under «Vahid»', async () => {
    const id = await typeWithLine('QA su vahid', 'WATER', 'COMPLETED');
    const both = await send('PATCH', `/task-types/${id}`, {
      farmId: 'f1',
      updatedAt: TASK_TYPES.find((item) => item.id === id)!.updatedAt,
      unitId: 'unit-piece',
      workGroup: 'GENERAL',
    });
    expect([both.status, both.error?.rule]).toEqual([422, '3.10.5-unit']);
  });

  test('A-8 save double click: one request', async () => {
    await typeWithLine('QA su iki', 'WATER', 'COMPLETED');
    const patches = countRequests('PATCH', /\/v1\/task-types\/[^/]+$/);
    const { user, dialog, group, save } = await openTaskEdit('QA su iki');
    await user.selectOptions(group, t('registry.catalog.tasks.group.GENERAL'));
    await user.dblClick(save);
    await waitFor(() =>
      expect(groupError(dialog, group)).toBe(t('registry.catalog.tasks.form.waterFacts')),
    );
    expect(patches).toHaveLength(1);
  });
});

// ---- users: the account mail limit ----

const orgId = () => metaOf(USERS.find((user) => user.email === OWNER)!.id).orgId;
/** `count` mails of the Sahib's organisation, sent `ageMs` ago. */
const mailsSent = (count: number, ageMs = 60_000) =>
  db.ownerMails.set(
    orgId(),
    Array.from({ length: count }, () => Date.now() - ageMs),
  );
const MAIL_LIMIT_TEXT =
  'Bu gün üçün məktub limiti doldu (24 saatda 100: dəvət, təkrar dəvət, şifrə linki). Bir az sonra yenidən cəhd edin.';

async function openUsers() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(OWNER);
  const rendered = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(within(table).getByText('Rəşad Hüseynov')).toBeTruthy());
  return { ...rendered, table };
}

async function openCreateFilled(email = 'leyla.eliyeva@shoomla.az') {
  const opened = await openUsers();
  const { user } = opened;
  await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
  await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'Leyla Əliyeva');
  await user.type(within(dialog).getByLabelText(/^E-poçt/), email);
  await user.click(within(dialog).getByRole('checkbox', { name: 'Quba Bağı' }));
  await user.selectOptions(
    within(dialog).getByLabelText(/^Quba Bağı — rol/, { selector: 'select' }),
    'ACCOUNTANT',
  );
  const save = within(dialog).getByRole('button', { name: 'Əlavə et' });
  return { ...opened, dialog, save };
}

async function openEdit(name: string) {
  const opened = await openUsers();
  const row = within(opened.table)
    .getAllByRole('row')
    .find((tr) => tr.querySelector('td p')?.textContent === name)!;
  await opened.user.click(within(row).getByRole('button', { name: `Redaktə et: ${name}` }));
  const dialog = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
  return { ...opened, dialog };
}

describe('FX5a users: 429 3.2.5-mail-limit', () => {
  test('A-9 create at the cap: the Q653 text; no account; the dialog open with its fields', async () => {
    mailsSent(100);
    const { user, dialog, save } = await openCreateFilled();
    await user.click(save);
    expect(await screen.findByText(MAIL_LIMIT_TEXT)).toBeTruthy();
    expect(t('registry.users.errors.mailLimit')).toBe(MAIL_LIMIT_TEXT);
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^E-poçt/)).toHaveValue('leyla.eliyeva@shoomla.az');
    expect(USERS.some((item) => item.email === 'leyla.eliyeva@shoomla.az')).toBe(false);
    expect(db.ownerMails.get(orgId())).toHaveLength(100);
  });

  test('A-13 create at 99 mails goes through and counts the 100th; the next mail is refused', async () => {
    mailsSent(99);
    const { user, save } = await openCreateFilled();
    await user.click(save);
    await waitFor(() =>
      expect(USERS.some((item) => item.email === 'leyla.eliyeva@shoomla.az')).toBe(true),
    );
    expect(db.ownerMails.get(orgId())).toHaveLength(100);
    const reset = await send('POST', '/users/u-man/reset-password');
    expect([reset.status, reset.error?.code, reset.error?.rule]).toEqual([
      429,
      'RATE_LIMITED',
      '3.2.5-mail-limit',
    ]);
  });

  test('A-9 the mock: mails older than 24 hours do not count (rolling window)', async () => {
    mailsSent(100, DAY_MS + 60_000);
    const reset = await send('POST', '/users/u-man/reset-password');
    expect(reset.status).toBe(200);
    expect(db.ownerMails.get(orgId())).toHaveLength(1);
  });

  test('A-10 reset link at the cap: the Q653 text as an error toast', async () => {
    mailsSent(100);
    const { user, dialog } = await openEdit('Tural Quliyev');
    await user.click(within(dialog).getByRole('button', { name: 'Reset linki göndər' }));
    expect(await screen.findByText(MAIL_LIMIT_TEXT)).toBeTruthy();
    expect(
      screen.queryByText('Parol yeniləmə linki menecer@shoomla.az ünvanına göndərildi'),
    ).toBeNull();
  });

  test('A-11 resend invite at the cap: the Q653 text as an error toast; the mock answers 429 3.2.5-mail-limit', async () => {
    mailsSent(100);
    const refused = await send('POST', '/users/u-aysel/resend-invite');
    expect([refused.status, refused.error?.rule]).toEqual([429, '3.2.5-mail-limit']);
    const { user, dialog } = await openEdit('Aysel Quliyeva');
    await user.click(within(dialog).getByRole('button', { name: 'Dəvəti yenidən göndər' }));
    expect(await screen.findByText(MAIL_LIMIT_TEXT)).toBeTruthy();
  });

  test('A-12 reset inside its link interval (429 3.2.4-link-interval): the generic 429 text', async () => {
    server.use(
      http.post(`${v1}/users/:id/reset-password`, () =>
        HttpResponse.json(
          { error: { code: 'RATE_LIMITED', message: 'interval', rule: '3.2.4-link-interval' } },
          { status: 429 },
        ),
      ),
    );
    const { user, dialog } = await openEdit('Tural Quliyev');
    await user.click(within(dialog).getByRole('button', { name: 'Reset linki göndər' }));
    expect(await screen.findByText(t('common.errors.rateLimited'))).toBeTruthy();
    expect(screen.queryByText(MAIL_LIMIT_TEXT)).toBeNull();
  });

  test('A-14 create: a 429 with no rule keeps the generic 429 text', async () => {
    server.use(
      http.post(`${v1}/users`, () =>
        HttpResponse.json(
          { error: { code: 'RATE_LIMITED', message: 'slow down' } },
          { status: 429 },
        ),
      ),
    );
    const { user, dialog, save } = await openCreateFilled();
    await user.click(save);
    expect(await screen.findByText(t('common.errors.rateLimited'))).toBeTruthy();
    expect(dialog).toBeInTheDocument();
  });

  test('A-15 create: a network failure shows the network text', async () => {
    server.use(http.post(`${v1}/users`, () => HttpResponse.error()));
    const { user, save } = await openCreateFilled();
    await user.click(save);
    expect(await screen.findByText(t('common.errors.network'))).toBeTruthy();
  });
});
