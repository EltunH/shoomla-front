// Group BW slice BW4 (inventory docs/inventory/drafts/bw4-manager-defaults.md M-1 .. M-20): the Manager does not write
// the farm settings by default (owner Q340 b, ⑧ sources/wiki/Decisions.md:22; backend PATCH owner only) nor the salary
// amount and the pay day (W8-26, OWNER-QERARLAR-2.md:359; backend 403 `3.10.5-pending-salary`,
// docs/backend/w9/cmp-registry.md:59). Built on the defaults Q468 a (a settings-only read-only text for every reader),
// Q469 a (disabled inputs with the stored value and one hint), Q470 a (back-dated days are sent, the refusal shows on
// the date field). The per-farm role editor (Q458 b, AN-12) replaces these hard-coded role lists later.
import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 20_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
// BG1b G-37: nothing opens the settings to another role (Q578 a), so the note promises no such path.
const READ_ONLY = 'Tənzimləmələri yalnız Sahib yazır. Dəyişiklik lazımdırsa Sahibə müraciət edin.';
const SALARY_HINT = 'Maaşı və ödəniş gününü Sahib və ya Mühasib dəyişir.';
// FX5c owner Q657 a: the 403 `3.10.5-pending-salary` on a date field has its own text.
const PENDING_SALARY =
  'Bu işçinin ödənilməmiş maaş ayı var — bu dəyişikliyi yalnız maaşı görən rol (Sahib, Mühasib) edə bilər.';

async function api(email: string, path: string, init: RequestInit = {}) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown>;
    error?: { code?: string; rule?: string; details?: unknown };
  };
  return { status: response.status, json };
}
const person = (id: string) => EMPLOYEES.find((item) => item.id === id)!;
const patchPerson = (email: string, id: string, body: object) =>
  api(email, `/employees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ updatedAt: person(id).updatedAt, ...body }),
  });

async function openSettings(email: string, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const view = renderApp('/registry/config');
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
  return view;
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name)!;

async function openStaff(email: string, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('staff'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(within(table).getAllByRole('row').length).toBeGreaterThan(1));
  return { ...rendered, table };
}
async function openEdit(email: string, name: string, farm = 'f1') {
  const rendered = await openStaff(email, farm);
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Redaktə — işçi' });
  const field = (label: RegExp) => within(dialog).queryByLabelText<HTMLInputElement>(label);
  return {
    ...rendered,
    dialog,
    name: field(/^Ad\b/)!,
    position: () => field(/^Vəzifə/),
    payMode: () => field(/^Ödəniş rejimi/) as HTMLSelectElement | null,
    salary: () => field(/^Aylıq maaş \(₼\)/),
    payday: () => field(/^Ödəniş günləri/),
    hiredOn: () => field(/^İşə giriş tarixi/),
    dayRate: () => field(/^Günəmuzd \(₼\/gün\)/),
    save: () => within(dialog).getByRole('button', { name: t('common.actions.save') }),
  };
}
async function type(user: UserEvent, box: HTMLElement | null, value: string) {
  await user.clear(box!);
  if (value) await user.type(box!, value);
}
const optionsOf = (select: HTMLSelectElement | null) =>
  [...(select?.options ?? [])].map((option) => option.value);

describe('BW4 settings: only the Sahib writes (Q340 b, Q468 a)', () => {
  test('M-1: Menecer on Quba reads: the settings text, no input, no chip, values as text', async () => {
    await openSettings('menecer@shoomla.az');
    expect(screen.getByText(READ_ONLY)).toBeTruthy();
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
    expect(screen.getByText('Kənd tərəfi')).toBeTruthy();
    expect(screen.getByText('2,2')).toBeTruthy();
    expect(screen.getByText('default: Kvartal')).toBeTruthy();
  });

  test('M-2: Menecer, salary start row as for the Mühasib: unset «yalnız Sahib yazır», no month input', async () => {
    await openSettings('menecer@shoomla.az', 'f2');
    expect(screen.getByText('yazılmayıb — yalnız Sahib yazır')).toBeTruthy();
    expect(screen.queryByLabelText('Maaş uçotunun başlanğıc ayı')).toBeNull();
  });

  test('M-5: Menecer in «Bütün bağlar»: the text, every row asks for an orchard, no input', async () => {
    await openSettings('menecer@shoomla.az', 'all');
    expect(screen.getByText(READ_ONLY)).toBeTruthy();
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getAllByText('Bağ seçin — hər bağın öz dəyəri').length).toBeGreaterThanOrEqual(
      11,
    );
  });

  test('M-3: the Sahib still writes, without the text', async () => {
    await openSettings('sahib@shoomla.az');
    expect(screen.getByRole('textbox', { name: 'İcarə bitmə xəbərdarlığı (gün)' })).toBeTruthy();
    expect(screen.queryByText(READ_ONLY)).toBeNull();
  });

  test('M-6: mock PATCH /v1/farm-settings: the Manager 403 FORBIDDEN_SCOPE, the stored value kept; the Sahib 200', async () => {
    const before = await api('sahib@shoomla.az', '/farm-settings?farmId=f1');
    const updatedAt = before.json.data?.updatedAt;
    const denied = await api('menecer@shoomla.az', '/farm-settings', {
      method: 'PATCH',
      body: JSON.stringify({ farmId: 'f1', updatedAt, leaseWarnDays: 90 }),
    });
    expect(denied.status).toBe(403);
    expect(denied.json.error?.code).toBe('FORBIDDEN_SCOPE');
    const after = await api('sahib@shoomla.az', '/farm-settings?farmId=f1');
    expect(after.json.data?.leaseWarnDays).toBe(before.json.data?.leaseWarnDays);
    const owner = await api('sahib@shoomla.az', '/farm-settings', {
      method: 'PATCH',
      body: JSON.stringify({ farmId: 'f1', updatedAt, leaseWarnDays: 90 }),
    });
    expect(owner.status).toBe(200);
  });

  test('M-7: Menecer on the land list reads the two level names as text (TermToggle reads the settings right)', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('menecer@shoomla.az');
    renderApp(MODULE_PATHS.orchards);
    const row = (await screen.findByText(t('land.terminology'))).parentElement!;
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
    expect(within(row).getByText('Kvartal')).toBeTruthy();
    expect(within(row).getByText('Seksiya')).toBeTruthy();
  });
});

describe('BW4 salary and pay day: Sahib and Mühasib only (W8-26, Q469 a)', () => {
  test('M-9: Menecer edits a monthly person: salary and pay day disabled with their values and the hint', async () => {
    const { name, position, salary, payday, hiredOn, dialog } = await openEdit(
      'menecer@shoomla.az',
      'Elşən Quliyev',
    );
    expect(salary()).toBeDisabled();
    expect(salary()?.value).toBe('800');
    expect(payday()).toBeDisabled();
    expect(payday()?.value).toBe('1-5');
    expect(within(dialog).getByText(SALARY_HINT)).toBeTruthy();
    expect(name).toBeEnabled();
    expect(position()).toBeEnabled();
    expect(hiredOn()).toBeEnabled();
  });

  test('M-10: Menecer changes the position only: 200, the body carries the stored salary and pay day', async () => {
    const bodies: Record<string, unknown>[] = [];
    const seen = recordRequests('PATCH', '/v1/employees/');
    const { user, position, save } = await openEdit('menecer@shoomla.az', 'Elşən Quliyev');
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PATCH')
        void request
          .clone()
          .json()
          .then((body: Record<string, unknown>) => bodies.push(body));
    });
    await type(user, position(), 'Baş briqadir');
    await user.click(save());
    expect(await screen.findByText('Elşən Quliyev yeniləndi')).toBeTruthy();
    expect(seen).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ salary: 80_000, payday: '1-5', position: 'Baş briqadir' });
    expect(person('emp-f1-1').position).toBe('Baş briqadir');
  });

  test('M-11: Menecer edits a driver on monthly pay: the pay mode locked on «Aylıq maaş»', async () => {
    const { payMode, salary, payday, dialog } = await openEdit(
      'menecer@shoomla.az',
      'Tural Həsənov',
      'f2',
    );
    expect(payMode()).toBeDisabled();
    expect(payMode()?.value).toBe('MONTHLY');
    expect(salary()).toBeDisabled();
    expect(payday()).toBeDisabled();
    expect(within(dialog).getByText(SALARY_HINT)).toBeTruthy();
  });

  test('M-12: Menecer edits a day-wage driver: «Günəmuzd» and «Saatlıq» only; the day rate saves', async () => {
    const { user, payMode, dayRate, save } = await openEdit('menecer@shoomla.az', 'Kamran Əliyev');
    expect(payMode()).toBeEnabled();
    expect(optionsOf(payMode())).toEqual(['DAILY', 'HOURLY']);
    await type(user, dayRate(), '45');
    await user.click(save());
    expect(await screen.findByText('Kamran Əliyev yeniləndi')).toBeTruthy();
    expect(person('emp-f1-4').dayRate).toBe(4500);
  });

  test('M-13: Menecer creates a monthly person with a salary (the Registry create right)', async () => {
    const { user } = await openStaff('menecer@shoomla.az');
    await user.click(screen.getByRole('button', { name: 'Yeni işçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    const field = (label: RegExp) => within(dialog).getByLabelText<HTMLInputElement>(label);
    expect(field(/^Aylıq maaş \(₼\)/)).toBeEnabled();
    expect(within(dialog).queryByText(SALARY_HINT)).toBeNull();
    await type(user, field(/^Ad\b/), 'Test');
    await type(user, field(/^Aylıq maaş \(₼\)/), '800');
    await type(user, field(/^Ödəniş günləri/), '5');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() =>
      expect(EMPLOYEES.find((item) => item.name === 'Test')?.salary).toBe(80_000),
    );
  });

  test.each(['muhasib@shoomla.az', 'sahib@shoomla.az'])(
    'M-14: %s changes salary and pay day',
    async (email) => {
      const { user, salary, payday, payMode, save, dialog } = await openEdit(
        email,
        'Elşən Quliyev',
      );
      expect(salary()).toBeEnabled();
      expect(within(dialog).queryByText(SALARY_HINT)).toBeNull();
      expect(payMode()).toBeNull();
      await type(user, salary(), '850');
      await type(user, payday(), '1-8');
      await user.click(save());
      expect(await screen.findByText('Elşən Quliyev yeniləndi')).toBeTruthy();
      expect(person('emp-f1-1')).toMatchObject({ salary: 85_000, payday: '1-8' });
    },
  );

  test('M-14: the Mühasib may move a driver off monthly pay (all three modes offered)', async () => {
    const { payMode } = await openEdit('muhasib@shoomla.az', 'Tural Həsənov', 'f2');
    expect(payMode()).toBeEnabled();
    expect(optionsOf(payMode())).toEqual(['DAILY', 'HOURLY', 'MONTHLY']);
  });
});

describe('BW4 back-dated days (Q470 a: sent, the refusal on the field)', () => {
  test('M-15: Menecer switches off with a past leave day: the 403 text under the date field, nothing written', async () => {
    const { table, user } = await openStaff('menecer@shoomla.az');
    await user.click(within(rowOf(table, 'Rauf Hüseynov')).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
    await user.type(within(dialog).getByLabelText(/^İşdən çıxma tarixi/), '2026-10-20');
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    expect(await within(dialog).findByText(PENDING_SALARY)).toBeTruthy();
    expect(person('emp-f1-2')).toMatchObject({ active: true, leftOn: null });
  });

  test('M-15: Menecer switches off with no day (today) as before', async () => {
    const { table, user } = await openStaff('menecer@shoomla.az');
    await user.click(within(rowOf(table, 'Rauf Hüseynov')).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    expect(await screen.findByText('Rauf Hüseynov — deaktiv edildi')).toBeTruthy();
    expect(person('emp-f1-2')).toMatchObject({ active: false, leftOn: todayIso() });
  });

  test('M-15: Menecer sets a past hire day in the form: the 403 text under the hire day field', async () => {
    const { user, hiredOn, save } = await openEdit('menecer@shoomla.az', 'Elşən Quliyev');
    await type(user, hiredOn(), '2026-09-01');
    await user.click(save());
    const field = hiredOn()!;
    await waitFor(() =>
      expect(document.getElementById(`${field.id}-error`)?.textContent).toBe(PENDING_SALARY),
    );
    expect(person('emp-f1-1').hiredOn).toBeNull();
  });
});

describe('BW4 mock PATCH /v1/employees/:id for the Manager (M-16, M-17)', () => {
  const refused = (result: Awaited<ReturnType<typeof api>>) => {
    expect(result.status).toBe(403);
    expect(result.json.error).toMatchObject({
      code: 'FORBIDDEN_SCOPE',
      rule: '3.10.5-pending-salary',
    });
    expect(result.json.error?.details).toBeUndefined();
  };

  test('M-16: a changed salary, a changed pay day, leaving and joining monthly pay are refused', async () => {
    refused(await patchPerson('menecer@shoomla.az', 'emp-f1-1', { salary: 90_000 }));
    refused(await patchPerson('menecer@shoomla.az', 'emp-f1-1', { payday: '1-8' }));
    refused(
      await patchPerson('menecer@shoomla.az', 'emp-f2-2', { payMode: 'DAILY', dayRate: 4000 }),
    );
    refused(
      await patchPerson('menecer@shoomla.az', 'emp-f1-4', {
        payMode: 'MONTHLY',
        salary: 80_000,
        payday: '5',
      }),
    );
    refused(await patchPerson('menecer@shoomla.az', 'emp-f1-1', { hiredOn: '2026-09-01' }));
    refused(
      await patchPerson('menecer@shoomla.az', 'emp-f1-2', { active: false, leftOn: '2026-10-20' }),
    );
    expect(person('emp-f1-1')).toMatchObject({ salary: 80_000, payday: '1-5', hiredOn: null });
    expect(person('emp-f2-2').payMode).toBe('MONTHLY');
    expect(person('emp-f1-4').payMode).toBe('DAILY');
    expect(person('emp-f1-2').active).toBe(true);
  });

  test('M-17: the stored salary sent back, a day-rate change, a hire day of today pass', async () => {
    expect(
      (await patchPerson('menecer@shoomla.az', 'emp-f1-1', { salary: 80_000, payday: '1-5' }))
        .status,
    ).toBe(200);
    expect((await patchPerson('menecer@shoomla.az', 'emp-f1-4', { dayRate: 4500 })).status).toBe(
      200,
    );
    expect(
      (await patchPerson('menecer@shoomla.az', 'emp-f1-1', { hiredOn: todayIso() })).status,
    ).toBe(200);
  });

  test('M-16: the Mühasib and the Sahib change the salary', async () => {
    expect((await patchPerson('muhasib@shoomla.az', 'emp-f1-1', { salary: 90_000 })).status).toBe(
      200,
    );
    expect((await patchPerson('sahib@shoomla.az', 'emp-f1-1', { payday: '1-8' })).status).toBe(200);
  });
});
