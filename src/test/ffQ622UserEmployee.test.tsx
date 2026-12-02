// Owner Q622 a (MORNING_QUESTIONS.md Q622, docs/questions/open-2026-11-23.md Q622; FINAL OD-a-2, BR-71): the system-user
// form picks the linked İşçilər person; the backend keeps `employeeId` on the account and answers `employee {id, farmId}`
// (docs/inventory/drafts/ff-frontend-fixes.md Q622).
import { screen, waitFor, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ACCOUNTS } from '@/mocks/users';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });

function bodiesOf(method: string, pathEnd: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && pathEnd.test(new URL(request.url).pathname))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return () => Promise.all(seen);
}

async function openUsers() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const app = renderApp('/registry/users');
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  await waitFor(() => expect(within(table).getByText('Leyla Məmmədova')).toBeTruthy());
  return { ...app, table };
}

test('Q622 a: a new user is linked to the picked İşçilər person (`employeeId`)', async () => {
  const posts = bodiesOf('POST', /\/v1\/users$/);
  const { user } = await openUsers();
  await user.click(screen.getByRole('button', { name: 'Yeni istifadəçi' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Yeni istifadəçi' }));
  await user.type(dialog.getByLabelText(/^Ad Soyad/), 'Rauf Hüseynov');
  await user.type(dialog.getByLabelText(/^E-poçt/), 'rauf@shoomla.az');
  await user.click(dialog.getByRole('checkbox', { name: 'Quba Bağı' }));
  await user.selectOptions(dialog.getByLabelText(/Quba Bağı/, { selector: 'select' }), 'VIEWER');
  const person = dialog.getByLabelText(/^İşçi/, { selector: 'select' });
  expect(person).toHaveValue('');
  await user.selectOptions(person, 'emp-f1-2');
  await user.click(dialog.getByRole('button', { name: 'Əlavə et' }));
  const [body] = await waitFor(async () => {
    const all = await posts();
    expect(all).toHaveLength(1);
    return all;
  });
  expect(body).toMatchObject({ employeeId: 'emp-f1-2' });
  await waitFor(() =>
    expect(Object.values(ACCOUNTS).some((meta) => meta.employeeId === 'emp-f1-2')).toBe(true),
  );
});

test('Q622 a: the edit shows the stored link and «— bağlı deyil» clears it (`employeeId: null`)', async () => {
  const patches = bodiesOf('PATCH', /\/v1\/users\/u-elsen$/);
  const { user, table } = await openUsers();
  const row = within(table)
    .getAllByRole('row')
    .find((tr) => tr.querySelector('td p')?.textContent === 'Elşən Quliyev')!;
  await user.click(within(row).getByRole('button', { name: /Redaktə/ }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' }));
  const person = dialog.getByLabelText(/^İşçi/, { selector: 'select' });
  await waitFor(() => expect(person).toHaveValue('emp-f1-1'));
  await user.selectOptions(person, '');
  await user.click(dialog.getByRole('button', { name: /Yadda saxla/ }));
  const [body] = await waitFor(async () => {
    const all = await patches();
    expect(all).toHaveLength(1);
    return all;
  });
  expect(body).toMatchObject({ employeeId: null });
  await waitFor(() => expect(ACCOUNTS['u-elsen']?.employeeId).toBeNull());
});

// FF gate G-4 (BR-71 «absent = unchanged»): an edit that leaves «İşçi» as it opened sends no `employeeId`, so a person
// switched off meanwhile does not refuse a name change.
test('Q622 a: an edit that leaves «İşçi» untouched sends no `employeeId`; the link stays', async () => {
  const patches = bodiesOf('PATCH', /\/v1\/users\/u-elsen$/);
  const { user, table } = await openUsers();
  const row = within(table)
    .getAllByRole('row')
    .find((tr) => tr.querySelector('td p')?.textContent === 'Elşən Quliyev')!;
  await user.click(within(row).getByRole('button', { name: /Redaktə/ }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Redaktə — istifadəçi' }));
  await waitFor(() =>
    expect(dialog.getByLabelText(/^İşçi/, { selector: 'select' })).toHaveValue('emp-f1-1'),
  );
  await user.click(dialog.getByRole('button', { name: /Yadda saxla/ }));
  const [body] = await waitFor(async () => {
    const all = await patches();
    expect(all).toHaveLength(1);
    return all;
  });
  expect(body).not.toHaveProperty('employeeId');
  await waitFor(() => expect(ACCOUNTS['u-elsen']?.employeeId).toBe('emp-f1-1'));
});
