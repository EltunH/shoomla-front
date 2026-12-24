// Backend sync slice A2 (docs/backend/sync-2026-12/a2.md, fixes F1 .. F6, F10, F11): what the backend's answers ask of the
// party, staff, crew and lock forms. Money the caller does not see is a key left out: never asked, never sent.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { EMPLOYEES, WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
type Row = Record<string, unknown>;

/** The JSON bodies of every PATCH. */
function patchBodies() {
  const seen: Row[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== 'PATCH') return;
    void request
      .clone()
      .json()
      .then((body: Row) => seen.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const refusal = (rule: string, details?: Row, status = 422) =>
  HttpResponse.json(
    { error: { code: 'VALIDATION', message: 'refused', rule, ...(details ? { details } : {}) } },
    { status },
  );

/** Quba's list as the mock answers it, each row changed, the given keys left out. */
async function hideKeys(path: string, keys: string[], change: Row = {}) {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}?farmId=f1&page=1&limit=100`, {
    headers: { Authorization: `Bearer ${issueSession(owner.id).accessToken}` },
  });
  const { data, meta } = (await response.json()) as { data: Row[]; meta: Row };
  const rows = data.map((row) =>
    Object.fromEntries(
      Object.entries({ ...row, ...change }).filter(([key]) => !keys.includes(key)),
    ),
  );
  server.use(
    http.get(`${v1}${path}`, ({ request }) =>
      new URL(request.url).searchParams.has('similarTo')
        ? undefined
        : HttpResponse.json({ data: rows, meta }),
    ),
  );
}

async function openTab(tab: 'staff' | 'workers' | 'customers', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const view = renderApp(ROUTES.registryTab(tab));
  await screen.findByRole('table');
  return view;
}
async function openEdit(tab: 'staff' | 'workers', name: string, email?: string) {
  const view = await openTab(tab, email);
  await view.user.click(await screen.findByRole('button', { name: `Redaktə et: ${name}` }));
  const dialog = await screen.findByRole('dialog', {
    name: t(`registry.catalog.editTitle.${tab}`),
  });
  const field = (label: RegExp) => within(dialog).getByLabelText<HTMLInputElement>(label);
  const save = () => within(dialog).getByRole('button', { name: t('common.actions.save') });
  return { ...view, dialog, field, save };
}
async function openDelete(tab: 'staff' | 'workers', name: string) {
  const view = await openTab(tab);
  await view.user.click(await screen.findByRole('button', { name }));
  const detail = await screen.findByRole('dialog', { name });
  await view.user.click(within(detail).getByRole('button', { name: 'Sil' }));
  const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
  return { ...view, dialog, confirm: within(dialog).getByRole('button', { name: 'Sil' }) };
}

const MONEY = ['salary', 'dayRate', 'hourRate', 'payModeSince', 'balance'];
const CREW = 'Həmyəlidən gələnlər';
const crew = () => WORKER_CATEGORIES.find((row) => row.farmId === 'f1' && row.name === CREW)!;
const person = (id: string) => EMPLOYEES.find((row) => row.id === id)!;
const HIDDEN = () => t('registry.catalog.staff.form.amountHidden');

describe('A2 F2: hidden amounts', () => {
  test('a crew with hidden rates saves its name; no rate is sent, both stored rates stay', async () => {
    Object.assign(crew(), { rate: 2500, rateFemale: 2000 });
    await hideKeys('/worker-categories', ['rate', 'rateFemale', 'balance']);
    const bodies = patchBodies();
    const { user, dialog, field, save } = await openEdit('workers', CREW);
    expect(field(/kişi \(₼\/gün\)/)).toBeDisabled();
    expect(field(/qadın \(₼\/gün\)/)).toBeDisabled();
    expect(within(dialog).getAllByText(HIDDEN())).toHaveLength(2);
    const id = crew().id;
    await user.type(field(/^Kateqoriya adı/), ' 2');
    await user.click(save());
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(Object.keys(bodies[0]!)).not.toContain('rate');
    expect(Object.keys(bodies[0]!)).not.toContain('rateFemale');
    await waitFor(() =>
      expect(WORKER_CATEGORIES.find((row) => row.id === id)).toMatchObject({
        name: `${CREW} 2`,
        rate: 2500,
        rateFemale: 2000,
      }),
    );
  });

  test('a monthly person with a hidden salary saves the position; no amount is sent', async () => {
    await hideKeys('/employees', MONEY);
    const bodies = patchBodies();
    const { user, dialog, field, save } = await openEdit('staff', 'Elşən Quliyev');
    expect(field(/^Aylıq maaş \(₼\)/)).toBeDisabled();
    expect(within(dialog).getByText(HIDDEN())).toBeTruthy();
    await user.clear(field(/^Vəzifə/));
    await user.type(field(/^Vəzifə/), 'Baş briqadir');
    await user.click(save());
    await waitFor(() => expect(bodies).toHaveLength(1));
    for (const key of ['salary', 'dayRate', 'hourRate'])
      expect(Object.keys(bodies[0]!)).not.toContain(key);
    await waitFor(() =>
      expect(person('emp-f1-1')).toMatchObject({ salary: 80_000, position: 'Baş briqadir' }),
    );
  });

  test('a day driver with a hidden rate saves; another pay mode asks and sends its own rate only', async () => {
    await hideKeys('/employees', MONEY);
    const bodies = patchBodies();
    const { user, field, save } = await openEdit('staff', 'Kamran Əliyev');
    expect(field(/^Günəmuzd \(₼\/gün\)/)).toBeDisabled();
    expect(save()).toBeEnabled();
    await user.selectOptions(field(/^Ödəniş rejimi/), 'HOURLY');
    expect(field(/^Saatlıq tarif/)).toBeEnabled();
    expect(save()).toBeDisabled();
    await user.type(field(/^Saatlıq tarif/), '9');
    await user.click(save());
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ payMode: 'HOURLY', hourRate: 900 });
    expect(Object.keys(bodies[0]!)).not.toContain('salary');
  });

  test('a driver whose rate shows but whose salary is hidden sends no salary', async () => {
    await hideKeys('/employees', ['salary']);
    const bodies = patchBodies();
    const { user, field, save } = await openEdit('staff', 'Kamran Əliyev', 'menecer@shoomla.az');
    await user.clear(field(/^Günəmuzd \(₼\/gün\)/));
    await user.type(field(/^Günəmuzd \(₼\/gün\)/), '45');
    await user.click(save());
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ dayRate: 4500 });
    expect(Object.keys(bodies[0]!)).not.toContain('salary');
  });
});

test.each([null, 'ayın sonu'])(
  'A2 F3: the Manager saves a monthly person whose stored pay days are %s',
  async (payday) => {
    person('emp-f1-1').payday = payday;
    const { user, field, save } = await openEdit('staff', 'Elşən Quliyev', 'menecer@shoomla.az');
    expect(field(/^Ödəniş günləri/)).toBeDisabled();
    await user.type(field(/^Vəzifə/), ' 2');
    await user.click(save());
    expect(await screen.findByText('Elşən Quliyev yeniləndi')).toBeTruthy();
    expect(person('emp-f1-1').payday).toBe(payday);
  },
);

describe('A2 F4: the staff rules in words', () => {
  test('a hire day to come: under the hire day', async () => {
    const { user, dialog, field, save } = await openEdit('staff', 'Elşən Quliyev');
    fireEvent.change(field(/^İşə giriş tarixi/), { target: { value: '2099-01-01' } });
    await user.click(save());
    expect(
      await within(dialog).findByText(t('registry.catalog.staff.form.hiredRefused')),
    ).toBeTruthy();
  });

  test('a switch-off before the hire day: under the leave day', async () => {
    person('emp-f1-1').hiredOn = '2026-10-01';
    const { user } = await openTab('staff');
    const row = (await screen.findByRole('button', { name: 'Elşən Quliyev' })).closest('tr')!;
    await user.click(within(row).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Elşən Quliyev» deaktiv edilsin?' });
    fireEvent.change(within(dialog).getByLabelText(/^İşdən çıxma tarixi/), {
      target: { value: '2026-09-01' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    expect(
      await within(dialog).findByText(t('registry.catalog.staff.form.leftBeforeHire')),
    ).toBeTruthy();
  });

  test.each([
    [{ salaryMonth: '2026-11' }, 'payModeUnbooked'],
    [{}, 'payModeHeld'],
  ] as const)('a refused pay mode (%o): under the pay mode', async (details, key) => {
    server.use(
      http.patch(`${v1}/employees/:id`, () =>
        refusal('3.10.5-pay-mode', { field: 'payMode', ...details }),
      ),
    );
    const { user, dialog, field, save } = await openEdit('staff', 'Kamran Əliyev');
    await user.selectOptions(field(/^Ödəniş rejimi/), 'HOURLY');
    await user.type(field(/^Saatlıq tarif/), '9');
    await user.click(save());
    expect(
      await within(dialog).findByText(
        t(`registry.catalog.staff.form.${key}`, { month: '11.2026' }),
      ),
    ).toBeTruthy();
  });

  test('a person switched off with no stored leave day saves without one', async () => {
    Object.assign(person('emp-f1-1'), { active: false, leftOn: null });
    const bodies = patchBodies();
    const { user, field, save } = await openEdit('staff', 'Elşən Quliyev');
    await user.type(field(/^Vəzifə/), ' 2');
    await user.click(save());
    expect(await screen.findByText('Elşən Quliyev yeniləndi')).toBeTruthy();
    expect(Object.keys(bodies[0]!)).not.toContain('leftOn');
  });
});

test('A2 F5: a salary over 1 000 000 ₼ is a field error, nothing to save', async () => {
  const { user, dialog, field, save } = await openEdit('staff', 'Elşən Quliyev');
  await user.clear(field(/^Aylıq maaş \(₼\)/));
  await user.type(field(/^Aylıq maaş \(₼\)/), '1000000,01');
  expect(within(dialog).getByText(t('registry.catalog.workers.form.rateMax'))).toBeTruthy();
  expect(save()).toBeDisabled();
});

test('A2 F6: a crew with hidden rates: «—», not «kişi qiyməti işlədilir»', async () => {
  await hideKeys('/worker-categories', ['rate', 'rateFemale', 'balance']);
  const { user } = await openTab('workers');
  await user.click(await screen.findByRole('button', { name: CREW }));
  const detail = await screen.findByRole('dialog', { name: CREW });
  const label = within(detail).getByText(t('registry.catalog.workers.detail.rateFemale'));
  expect(label.nextElementSibling).toHaveTextContent(/^—$/);
});

describe('A2 F1: an open balance whose amount is hidden', () => {
  const hiddenText = () => t('registry.delete.blockedNoAmount');

  test('the impact is blocked with no balance: no amount, no material text', async () => {
    server.use(
      http.get(`${v1}/employees/:id/delete-impact`, () =>
        HttpResponse.json({ data: { linkedCount: 2, blocked: true } }),
      ),
    );
    const { dialog, confirm } = await openDelete('staff', 'Elşən Quliyev');
    expect(await within(dialog).findByText(hiddenText())).toBeTruthy();
    expect(confirm).toBeDisabled();
  });

  test('the delete is refused without details: the same text, never «0 ₼»', async () => {
    server.use(
      http.get(`${v1}/employees/:id/delete-impact`, () =>
        HttpResponse.json({ data: { linkedCount: 0, balance: null } }),
      ),
      http.delete(`${v1}/employees/:id`, () => refusal('3.10.5-balance')),
    );
    const { user, dialog, confirm } = await openDelete('staff', 'Elşən Quliyev');
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    expect(await within(dialog).findByText(hiddenText())).toBeTruthy();
  });
});

test('A2 F10: a field the backend refuses shows the app text, not the English message', async () => {
  server.use(
    http.post(`${v1}/parties`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'Validation failed',
            details: [{ field: 'phone', constraints: ['phone must be shorter'] }],
          },
        },
        { status: 422 },
      ),
    ),
  );
  const { user } = await openTab('customers');
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
  const dialog = await screen.findByRole('dialog', { name: t('registry.form.newTitle.CUSTOMER') });
  await user.type(within(dialog).getByLabelText(/^Ad/), 'Yeni Müştəri');
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
  expect(await within(dialog).findByText(t('validation.textRefused'))).toBeTruthy();
  expect(within(dialog).queryByText('Validation failed')).toBeNull();
});

test('A2 F11: a lock day not yet over: the date text, not «open work not read»; the reason takes 200', async () => {
  FARM_SETTINGS.f1!.lockDate = '2026-09-30';
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.finance);
  await user.click(
    await screen.findByRole('button', { name: t('finance.lockedUntil', { date: '30.09.2026' }) }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  const day = await dialog.findByLabelText<HTMLInputElement>(t('finance.lockDialog.date'));
  fireEvent.change(day, { target: { value: '2099-01-01' } });
  expect(await dialog.findByText(t('finance.lockDialog.errors.date'))).toBeVisible();
  expect(dialog.queryByText(t('finance.lockDialog.openUnread'))).toBeNull();
  fireEvent.change(day, { target: { value: '2020-01-31' } });
  expect(
    await dialog.findByPlaceholderText(t('finance.lockDialog.reasonPlaceholder')),
  ).toHaveProperty('maxLength', 200);
});
