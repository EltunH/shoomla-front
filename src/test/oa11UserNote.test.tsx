// Phase OA slice OA11 (owner Q519 re-decided b = Q353 a, 2026-11-30; docs/inventory/drafts/oa-small-slices.md «OA11»,
// rows S11-1 .. S11-16): the user note is live. It is sent as `note` on the create and the edit when it has text (≤ 500
// characters, BR-71), `null` on an edit that clears a stored note; the mock stores and returns it; the guard lets it pass
// as `pending` drift (BR-71); the real backend's DTO refusal of `note` shows under the field.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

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

async function send(method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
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
    error?: { details?: { field?: string; constraints?: string[] }[] };
  };
  return { status: response.status, ...json };
}

/** The «Ad» cell of a person: avatar, name, e-mail and the note (cut at 45). */
const nameCellOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => tr.querySelector('td p')?.textContent === name)
    ?.querySelector('td');

async function openUsers() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(nameCellOf(table, 'Rəşad Hüseynov')).toBeTruthy());
  return { ...rendered, table };
}

async function openCreate() {
  const opened = await openUsers();
  await opened.user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni istifadəçi' });
  const { user } = opened;
  await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'Nərmin Qasımova');
  await user.type(within(dialog).getByLabelText(/^E-poçt/), 'nermin.oa11@shoomla.az');
  // No orchard on open (BG1b G-19, Q354 b).
  await user.click(within(dialog).getByRole('checkbox', { name: 'Bütün bağlar' }));
  await user.selectOptions(within(dialog).getByLabelText(/^Rol/), 'ACCOUNTANT');
  return {
    ...opened,
    dialog,
    note: within(dialog).getByLabelText<HTMLTextAreaElement>(/^Qeyd/),
    save: within(dialog).getByRole('button', { name: 'Əlavə et' }),
  };
}

async function openEdit(name: string) {
  const opened = await openUsers();
  await opened.user.click(
    within(nameCellOf(opened.table, name)!.closest('tr')!).getByRole('button', {
      name: `Redaktə et: ${name}`,
    }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' });
  return {
    ...opened,
    dialog,
    note: within(dialog).getByLabelText<HTMLTextAreaElement>(/^Qeyd/),
    save: within(dialog).getByRole('button', { name: 'Yadda saxla' }),
  };
}

const ELSEN_NOTE = 'Briqadir; kassadan nağd verir, axşam hesabatını Sahibə göndərir';

describe('OA11: the note on the create (Q519 b)', () => {
  test('S11-1: the field is a live textarea without the «Tezliklə» hint', async () => {
    const { note } = await openCreate();
    expect(note.disabled).toBe(false);
    expect(note.closest(`[title="${t('common.soon')}"]`)).toBeNull();
  });

  test('S11-2: a note is sent and the new row shows it under the e-mail', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const { user, note, save, table } = await openCreate();
    await user.type(note, 'Kassaya baxır');
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ note: 'Kassaya baxır' });
    await waitFor(() =>
      expect(nameCellOf(table, 'Nərmin Qasımova')?.textContent).toContain('Kassaya baxır'),
    );
  });

  test('S11-3: an empty or spaces-only note is not sent', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const { user, note, save } = await openCreate();
    if (!note.disabled) await user.type(note, '   ');
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).not.toHaveProperty('note');
  });

  test('S11-4, S11-5: sent trimmed; 501 characters are cut to 500 by the field', async () => {
    const posts = bodiesOf('POST', /\/v1\/users$/);
    const { user, note, save } = await openCreate();
    await user.click(note);
    await user.paste(` ${'q'.repeat(501)} `);
    expect(note.value).toHaveLength(500);
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ note: ` ${'q'.repeat(499)}`.trim() });
  });

  test('S11-9: the backend refusing `note` shows under «Qeyd»; the dialog and the text stay', async () => {
    server.use(
      http.post(`${v1}/users`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Validation failed',
              requestId: 'r',
              details: [{ field: 'note', constraints: ['property note should not exist'] }],
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { user, note, save, dialog } = await openCreate();
    await user.type(note, 'Kassaya baxır');
    await user.click(save);
    expect(
      await within(dialog).findByText(t('registry.users.form.noteRefused')),
    ).toBeInTheDocument();
    expect(note.value).toBe('Kassaya baxır');
    await waitFor(() => expect(save).toBeEnabled());
  });

  test('S11-11: a failed save keeps the dialog and the note', async () => {
    server.use(
      http.post(`${v1}/users`, () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r' } },
          { status: 500 },
        ),
      ),
    );
    const { user, note, save } = await openCreate();
    await user.type(note, 'Kassaya baxır');
    await user.click(save);
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(note.value).toBe('Kassaya baxır');
    await waitFor(() => expect(save).toBeEnabled());
  });
});

describe('OA11: the note on the edit', () => {
  test('S11-6: a changed note is sent; the list shows the new text', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/users\/u-elsen$/);
    const { user, note, save, table } = await openEdit('Elşən Quliyev');
    expect(note.value).toBe(ELSEN_NOTE);
    await user.clear(note);
    await user.type(note, 'Yalnız Quba kassası');
    await user.click(save);
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ note: 'Yalnız Quba kassası' });
    await waitFor(() =>
      expect(nameCellOf(table, 'Elşən Quliyev')?.textContent).toContain('Yalnız Quba kassası'),
    );
  });

  test('S11-7: a user without a note saved with the field empty sends no `note`', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/users\/u-op$/);
    const { user, note, save, dialog } = await openEdit('Rəşad Hüseynov');
    expect(note.value).toBe('');
    await user.clear(within(dialog).getByLabelText(/^Ad Soyad/));
    await user.type(within(dialog).getByLabelText(/^Ad Soyad/), 'Rəşad Hüseynov OA');
    await user.click(save);
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).not.toHaveProperty('note');
  });

  test('S11-8: clearing a stored note sends `note: null`; the row shows no note', async () => {
    const patches = bodiesOf('PATCH', /\/v1\/users\/u-elsen$/);
    const { user, note, save, table } = await openEdit('Elşən Quliyev');
    await user.clear(note);
    await user.click(save);
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ note: null });
    await waitFor(() =>
      expect(nameCellOf(table, 'Elşən Quliyev')?.textContent).not.toContain('Briqadir'),
    );
  });
});

describe('OA11: the mock and the guard (S11-10, S11-12)', () => {
  test('the mock stores a 500-character note and refuses 501 on `note`', async () => {
    const created = await send('POST', '/users', {
      clientUuid: crypto.randomUUID(),
      name: 'OA11 Uzun',
      email: 'oa11.uzun@shoomla.az',
      role: 'VIEWER',
      scope: { allFarms: true },
      note: 'n'.repeat(500),
    });
    expect(created.status).toBe(201);
    expect(created.data?.note).toBe('n'.repeat(500));
    const id = created.data?.id as string;
    expect(ACCOUNTS[id]?.note).toBe('n'.repeat(500));
    const tooLong = await send('PATCH', `/users/${id}`, {
      updatedAt: created.data?.updatedAt,
      note: 'n'.repeat(501),
    });
    expect(tooLong.status).toBe(422);
    expect(tooLong.error?.details?.[0]?.field).toBe('note');
    expect(tooLong.error?.details?.[0]?.constraints?.join(' ')).toContain('500');
  });

  test('`note` on POST / PATCH /v1/users is pending drift citing BR-71', () => {
    for (const op of ['POST /v1/users', 'PATCH /v1/users/{id}']) {
      const entry = contractDrift.find((item) => item.op === op && item.key === 'note');
      expect(entry).toMatchObject({ kind: 'body', slice: 'pending' });
      expect(entry?.note).toContain('BR-71');
    }
  });
});
