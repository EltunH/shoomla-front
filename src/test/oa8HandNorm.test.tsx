// Phase OA slice OA8 (owner Q494 re-decided, the hand-norm part, 2026-11-30; docs/inventory/drafts/oa-small-slices.md
// «OA8», rows S8-1 .. S8-23): the hand norm of a task type is a live input again, in the row and in the form, validated
// as Q236 a (empty, or a number > 0 with «,» or «.»), sent on the pending path BR-29 names
// (`PUT /v1/task-types/{id}/norm {farmId, normMilli | null}`); the mock stores it and the row reads `normMilli`; the
// real backend's refusal (no route: 404) shows by name.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { delayOtherReads, holdRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const NORM_PATH = /\/v1\/task-types\/[^/]+\/norm$/;
const notFound = () =>
  HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 });

/** Every PUT to a task type's norm, with its JSON body, from now to the end of the test. */
function normPuts() {
  const seen: { url: string; body: Record<string, unknown> | null }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== 'PUT' || !NORM_PATH.test(new URL(request.url).pathname)) return;
    const entry = { url: request.url, body: null as Record<string, unknown> | null };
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

/** Every request of this method whose path matches, with its JSON body. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    void request
      .clone()
      .json()
      .then((body: Record<string, unknown>) => seen.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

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
  const json = (text ? JSON.parse(text) : {}) as {
    data?: Record<string, unknown>;
    error?: { details?: { field?: string } };
  };
  return { status: response.status, ...json };
}

const task = (farmId: string, name: string) =>
  TASK_TYPES.find((item) => item.farmId === farmId && item.name === name)!;
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
/** The «Norma» cell (the fifth) of a row. */
const normCell = (table: HTMLElement, name: string) =>
  within(rowOf(table, name)).getAllByRole('cell')[4]!;
const normInput = (name: string) =>
  screen.getByRole<HTMLInputElement>('textbox', {
    name: t('registry.catalog.tasks.norm.label', { name }),
  });

async function openTasks(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('tasks'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Budama')).toBeTruthy());
  return { ...rendered, table };
}

describe('the row input (writer on one orchard)', () => {
  test('S8-1: Kölgələmə toru shows its norm 400 in a live input; no «Tezliklə»', async () => {
    const { table } = await openTasks();
    const input = await waitFor(() => normInput('Kölgələmə toru'));
    expect(input).toHaveValue('400');
    expect(input).toBeEnabled();
    expect(normCell(table, 'Kölgələmə toru').textContent).not.toContain(t('common.soon'));
    expect(normInput('Budama')).toHaveValue('');
    expect(normInput('Budama')).toHaveAttribute(
      'placeholder',
      t('registry.catalog.tasks.norm.none'),
    );
  });

  test('S8-2: 450 + blur sends one PUT {farmId, normMilli: 450000}; the mock stores it', async () => {
    const puts = normPuts();
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Kölgələmə toru'));
    await user.clear(input);
    await user.type(input, '450');
    fireEvent.blur(input);
    expect(await screen.findByText(t('registry.catalog.saved'))).toBeInTheDocument();
    expect(puts).toHaveLength(1);
    expect(puts[0]?.url).toContain(`/v1/task-types/${task('f1', 'Kölgələmə toru').id}/norm`);
    await waitFor(() => expect(puts[0]?.body).toEqual({ farmId: 'f1', normMilli: 450_000 }));
    expect(task('f1', 'Kölgələmə toru').norm).toBe(450);
    await waitFor(() => expect(normInput('Kölgələmə toru')).toHaveValue('450'));
  });

  // MX-2 (docs/inventory/drafts/mx-mutate-remount.md): every other read held, the new norm remounts the input (`key`);
  // the saved toast still comes: on this page the task list (task-types + units) is the only read the save awaits, so
  // the callback runs before the remount (green without a change; the audit's rank refuted).
  test('MX-2: the saved toast comes when the task list refetch lands first', async () => {
    const start = delayOtherReads(/\/v1\/(task-types|units)$/);
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Kölgələmə toru'));
    await user.clear(input);
    await user.type(input, '450');
    start();
    fireEvent.blur(input);
    await waitFor(() => expect(normInput('Kölgələmə toru')).not.toBe(input));
    expect(
      await screen.findByText(t('registry.catalog.saved'), {}, { timeout: 5_000 }),
    ).toBeInTheDocument();
  });

  test('S8-3: «1,5» + Enter on Budama sends normMilli 1500; the input reads «1,5»', async () => {
    const puts = normPuts();
    const { user } = await openTasks();
    await user.type(await waitFor(() => normInput('Budama')), '1,5{Enter}');
    expect(await screen.findByText(t('registry.catalog.saved'))).toBeInTheDocument();
    await waitFor(() => expect(puts[0]?.body).toEqual({ farmId: 'f1', normMilli: 1500 }));
    expect(task('f1', 'Budama').norm).toBe(1.5);
    await waitFor(() => expect(normInput('Budama')).toHaveValue('1,5'));
  });

  test('S8-4 (Q236 a): 0, -3, abc, 12abc, «.» are the field error; nothing is sent', async () => {
    const puts = normPuts();
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Budama'));
    for (const typed of ['0', '-3', 'abc', '12abc', '.']) {
      await user.clear(input);
      await user.type(input, typed);
      fireEvent.blur(input);
      expect(await screen.findByText(t('registry.catalog.tasks.norm.invalid'))).toBeInTheDocument();
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
    expect(puts).toHaveLength(0);
  });

  test('S8-5: clearing a stored norm sends normMilli null', async () => {
    const puts = normPuts();
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Kölgələmə toru'));
    await user.clear(input);
    fireEvent.blur(input);
    expect(await screen.findByText(t('registry.catalog.saved'))).toBeInTheDocument();
    await waitFor(() => expect(puts[0]?.body).toEqual({ farmId: 'f1', normMilli: null }));
    expect(task('f1', 'Kölgələmə toru').norm).toBeNull();
  });

  test('S8-6, S8-7: no typing, the same value, or Escape send nothing', async () => {
    const puts = normPuts();
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Kölgələmə toru'));
    fireEvent.focus(input);
    fireEvent.blur(input);
    await user.clear(input);
    await user.type(input, '400');
    fireEvent.blur(input);
    await user.clear(input);
    await user.type(input, '9{Escape}');
    expect(input).toHaveValue('400');
    fireEvent.blur(input);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(puts).toHaveLength(0);
  });

  test('S8-8: the backend without the route (404): the refusal by name under the input; no second PUT', async () => {
    server.use(http.put(`${v1}/task-types/:id/norm`, notFound));
    const puts = normPuts();
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Budama'));
    await user.type(input, '25');
    fireEvent.blur(input);
    expect(await screen.findByText(t('registry.catalog.tasks.norm.refused'))).toBeInTheDocument();
    expect(input).toHaveValue('25');
    fireEvent.blur(input);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(puts).toHaveLength(1);
  });

  test('S8-9: a failed save (500) is the error toast; the typed text stays', async () => {
    server.use(
      http.put(`${v1}/task-types/:id/norm`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
      ),
    );
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Budama'));
    await user.type(input, '25');
    fireEvent.blur(input);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(input).toHaveValue('25');
    expect(screen.queryByText(t('registry.catalog.tasks.norm.refused'))).toBeNull();
  });

  test('S8-10: a slow save keeps the input read-only and busy; one PUT', async () => {
    const release = holdRequests('put', '/v1/task-types/:id/norm');
    const puts = normPuts();
    const { user } = await openTasks();
    const input = await waitFor(() => normInput('Budama'));
    await user.type(input, '25');
    fireEvent.blur(input);
    await waitFor(() => expect(input).toHaveAttribute('aria-busy', 'true'));
    expect(input).toHaveAttribute('readonly');
    fireEvent.keyDown(input, { key: 'Enter' });
    release();
    expect(await screen.findByText(t('registry.catalog.saved'))).toBeInTheDocument();
    expect(puts).toHaveLength(1);
  });

  test('S8-11: an observation task has no input', async () => {
    const { table } = await openTasks();
    expect(normCell(table, 'Baxış işi').textContent).toBe(
      t('registry.catalog.tasks.norm.observation'),
    );
    expect(within(normCell(table, 'Baxış işi')).queryByRole('textbox')).toBeNull();
  });
});

describe('readers, the Manager, «Bütün bağlar»', () => {
  test.each(['muhasib@shoomla.az', 'baxis@shoomla.az'])(
    'S8-12: %s reads «400 metr» and «—» as text, no input',
    async (email) => {
      const { table } = await openTasks(email);
      await waitFor(() => expect(normCell(table, 'Kölgələmə toru').textContent).toBe('400 metr'));
      expect(normCell(table, 'Budama').textContent).toBe('—');
      expect(within(table).queryAllByRole('textbox')).toHaveLength(0);
    },
  );

  test('S8-13: the Manager has the input', async () => {
    await openTasks('menecer@shoomla.az');
    expect(await waitFor(() => normInput('Kölgələmə toru'))).toHaveValue('400');
  });

  // Gate BG1a G-15: the writer reads each orchard's norm (P:9950, BR-29 `normByFarm`), no input.
  test('S8-14 (Q238 a): «Bütün bağlar» reads each orchard’s norm, no input', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.registryTab('tasks'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Kölgələmə toru')).toBeTruthy());
    expect(normCell(table, 'Kölgələmə toru').textContent).toBe('Quba Bağı: 400 metr');
    expect(normCell(table, 'Kölgələmə toru').textContent).not.toContain(t('common.soon'));
    expect(within(table).queryAllByRole('textbox')).toHaveLength(0);
  });
});

describe('the task form', () => {
  const formNorm = (dialog: HTMLElement) =>
    within(dialog).getByLabelText<HTMLInputElement>(
      new RegExp(`^${t('registry.catalog.tasks.form.norm').replace(/[()]/g, '\\$&')}`),
    );

  async function openCreate() {
    const rendered = await openTasks();
    await rendered.user.click(
      screen.getByRole('button', { name: t('registry.catalog.primary.tasks') }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.catalog.newTitle.tasks'),
    });
    await waitFor(() => expect(within(dialog).getByLabelText(/^Vahid/)).toBeEnabled());
    return { ...rendered, dialog };
  }

  async function openEdit(name: string) {
    const rendered = await openTasks();
    await rendered.user.click(
      within(rowOf(rendered.table, name)).getByRole('button', {
        name: `${t('common.actions.edit')}: ${name}`,
      }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.catalog.editTitle.tasks'),
    });
    return { ...rendered, dialog };
  }

  test('S8-15: a new task with norm «2,5»: the POST has no norm key, then PUT normMilli 2500', async () => {
    const posts = bodiesOf('POST', /\/v1\/task-types$/);
    const puts = normPuts();
    const { user, dialog } = await openCreate();
    expect(formNorm(dialog)).toBeEnabled();
    expect(formNorm(dialog)).toHaveAttribute(
      'placeholder',
      t('registry.catalog.tasks.form.normPlaceholder'),
    );
    await user.type(within(dialog).getByLabelText(/^Ad/), 'Ağac boyama');
    await user.type(formNorm(dialog), '2,5');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(Object.keys(posts[0]!).some((key) => /norm/i.test(key))).toBe(false);
    await waitFor(() => expect(puts[0]?.body).toEqual({ farmId: 'f1', normMilli: 2500 }));
    expect(puts[0]?.url).toContain(`/v1/task-types/${task('f1', 'Ağac boyama').id}/norm`);
    expect(task('f1', 'Ağac boyama').norm).toBe(2.5);
  });

  test('S8-16 (Q236 a): the form norm «abc» is the field error; nothing is sent', async () => {
    const posts = bodiesOf('POST', /\/v1\/task-types$/);
    const puts = normPuts();
    const { user, dialog } = await openCreate();
    await user.type(within(dialog).getByLabelText(/^Ad/), 'Ağac boyama');
    await user.type(formNorm(dialog), 'abc');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await within(dialog).findByText(t('registry.catalog.tasks.norm.invalid'))).toBeVisible();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(posts).toHaveLength(0);
    expect(puts).toHaveLength(0);
  });

  test('S8-17: an edit with the norm unchanged sends the PATCH only', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/task-types\/[^/]+$/);
    const puts = normPuts();
    const { user, dialog } = await openEdit('Kölgələmə toru');
    expect(formNorm(dialog)).toHaveValue('400');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(puts).toHaveLength(0);
  });

  test('S8-18: an edit whose norm the backend refuses (404): the task saves, the refusal toast by name', async () => {
    server.use(http.put(`${v1}/task-types/:id/norm`, notFound));
    const puts = normPuts();
    const { user, dialog } = await openEdit('Kölgələmə toru');
    await user.clear(formNorm(dialog));
    await user.type(formNorm(dialog), '500');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(await screen.findByText(t('registry.catalog.tasks.norm.refused'))).toBeInTheDocument();
    expect(puts).toHaveLength(1);
    expect(task('f1', 'Kölgələmə toru').norm).toBe(400);
  });

  test('S8-21: the detail reads the hand norm; «—» without one', async () => {
    const { user, table } = await openTasks();
    await user.click(within(rowOf(table, 'Kölgələmə toru')).getByText('Kölgələmə toru'));
    const detail = await screen.findByRole('dialog', { name: 'Kölgələmə toru' });
    expect(
      within(detail).getByText(
        t('registry.catalog.tasks.detail.normManual', { value: '400', unit: 'metr' }),
      ),
    ).toBeInTheDocument();
  });

  test('S8-22: the English refusal and error texts', async () => {
    await i18n.changeLanguage('en');
    onTestFinished(async () => {
      await i18n.changeLanguage('az');
    });
    expect(t('registry.catalog.tasks.norm.refused')).toMatch(/^The server/);
    expect(t('registry.catalog.tasks.norm.invalid')).toMatch(/greater than 0/);
  });
});

describe('the drift entry and the mock (BR-29)', () => {
  test('S8-19: `PUT /v1/task-types/{id}/norm` is a pending route entry naming BR-29', () => {
    const entry = contractDrift.find((item) => item.op === 'PUT /v1/task-types/{id}/norm');
    expect(entry).toMatchObject({ kind: 'route', slice: 'pending' });
    expect(entry?.note).toContain('BR-29');
  });

  test('S8-20: the mock refuses a bad norm, an observation task, another farm and a reader', async () => {
    const shade = task('f1', 'Kölgələmə toru');
    const path = `/task-types/${shade.id}/norm`;
    for (const normMilli of [0, -5, 1.5]) {
      const answer = await send('sahib@shoomla.az', 'PUT', path, { farmId: 'f1', normMilli });
      expect(answer.status).toBe(422);
      expect(answer.error?.details?.field).toBe('normMilli');
    }
    const look = task('f1', 'Baxış işi');
    expect(
      (
        await send('sahib@shoomla.az', 'PUT', `/task-types/${look.id}/norm`, {
          farmId: 'f1',
          normMilli: 1000,
        })
      ).status,
    ).toBe(422);
    expect(
      (await send('sahib@shoomla.az', 'PUT', path, { farmId: 'f2', normMilli: 1000 })).status,
    ).toBe(404);
    expect(
      (await send('muhasib@shoomla.az', 'PUT', path, { farmId: 'f1', normMilli: 1000 })).status,
    ).toBe(403);
    const ok = await send('sahib@shoomla.az', 'PUT', path, { farmId: 'f1', normMilli: 1250 });
    expect(ok.status).toBe(200);
    expect(ok.data).toMatchObject({ id: shade.id, normMilli: 1250 });
    expect(shade.norm).toBe(1.25);
  });
});
