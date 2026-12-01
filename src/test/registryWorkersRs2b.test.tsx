// S3 RS2b (inventory docs/inventory/drafts/registry-workers-form-rs2b.md): the worker form, day-labour variant («Yeni
// işçi kateqoriyası» / «Redaktə — işçi kateqoriyası»): «Növ», the rates, the pay schedule and its checks, create, edit,
// the name clash, and the plan drawer «+ Yeni işçi/kateqoriya əlavə et… (tam forma)». Built on the «Tövsiyəm» line of
// owner Q307 a («Növ» on a create only, the title follows the kind, no «Günəmuzd» for a role that cannot write
// categories, 3.10-registry.md:52, :77), Q312 .. Q314 a (every row the orchard's own), Q315 a (a date picker, empty =
// today), Q316 a (whole 1..60, a field error), Q317 a (weekdays required), Q318 a (one name space with the staff, a field
// error), Q319 a (the plan drawer row opens the form; the saved or the existing category goes into the line, a person
// saved through «Növ» goes in as a named line; the add row only for category writers, Q277 b).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { EMPLOYEES, WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const day = (qepik: number) => `${formatMoney(qepik)}/gün`;
const workersPath = ROUTES.registryTab('workers');
const NEW_TITLE = 'Yeni işçi kateqoriyası';
const EDIT_TITLE = 'Redaktə — işçi kateqoriyası';
const ADD_CREW = '+ Yeni işçi/kateqoriya əlavə et… (tam forma)';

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
  const json = text
    ? (JSON.parse(text) as {
        data?: unknown;
        error?: { code: string; details?: { field?: string } };
      })
    : {};
  return { status: response.status, data: json.data, error: json.error };
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name);
const errorsOf = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('[id$="-error"]')].map((item) => item.textContent);

function formOf(dialog: HTMLElement) {
  const field = (label: RegExp) => within(dialog).queryByLabelText<HTMLInputElement>(label);
  return {
    kind: () => field(/^Növ/) as HTMLSelectElement | null,
    name: () => field(/^Kateqoriya adı/),
    rate: () => field(/^Günəmuzd qiyməti — kişi/),
    rateFemale: () => field(/^Günəmuzd qiyməti — qadın/),
    schedule: () => field(/^Ödəniş qrafiki/) as HTMLSelectElement | null,
    everyDays: () => field(/^Neçə gündən bir/),
    startDate: () => field(/^İlk ödəniş günü/),
    days: () => within(dialog).queryByRole('group', { name: /^Hansı günlər/ }),
    chip: (name: string) => within(dialog).getByRole('button', { name }),
    save: () =>
      within(dialog).getByRole('button', {
        name: new RegExp(`^(${t('common.actions.add')}|${t('common.actions.save')})$`),
      }),
  };
}

async function type(user: UserEvent, box: HTMLElement | null, value: string) {
  await user.clear(box!);
  if (value) await user.type(box!, value);
}

async function openWorkers(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(workersPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Göylərdən')).toBeTruthy());
  return { ...rendered, table };
}

async function openCreate() {
  const rendered = await openWorkers();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni kateqoriya' }));
  const dialog = await screen.findByRole('dialog', { name: NEW_TITLE });
  return { ...rendered, dialog, ...formOf(dialog) };
}

async function openEdit(name: string) {
  const rendered = await openWorkers();
  await rendered.user.click(
    within(rowOf(rendered.table, name)!).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: EDIT_TITLE });
  return { ...rendered, dialog, ...formOf(dialog) };
}

describe('RS2b create form', () => {
  test('WF-1 .. WF-7, BF-1 (Q307 a): title, orchard note, «Növ» Günəmuzd, fields, schedule «Ümumi», save grey', async () => {
    const { dialog, kind, name, rate, rateFemale, schedule, everyDays, days, save } =
      await openCreate();
    expect(
      within(dialog).getByText('Bu qeyd Quba Bağı bağına yazılacaq — işçilər bağ-bağ saxlanır.'),
    ).toBeTruthy();
    expect(kind()?.value).toBe('DAILY');
    expect([...(kind()?.options ?? [])].map((option) => option.text)).toEqual([
      'Günəmuzd',
      'Aylıq maaşlı',
      'Sürücü',
    ]);
    expect(name()?.placeholder).toBe('məs. Dəvəçidən gələnlər');
    expect(name()?.maxLength).toBe(120);
    expect(rate()?.placeholder).toBe('məs. 25');
    expect(rateFemale()?.placeholder).toBe('boşsa kişi qiyməti işlədilir');
    expect([...(schedule()?.options ?? [])].map((option) => option.text)).toEqual([
      'Ümumi qrafik (Tənzimləmələr)',
      'Hər N gündən bir',
      'Həftə günləri',
    ]);
    expect([everyDays(), days()]).toEqual([null, null]);
    expect(save()).toHaveProperty('disabled', true);
  });

  test('WF-4, WF-5, WF-6, BF-3 .. BF-6: the name gate and the number filters', async () => {
    const { user, name, rate, rateFemale, save } = await openCreate();
    await type(user, name(), 'K');
    await type(user, rate(), '25');
    expect(save()).toHaveProperty('disabled', true);
    await type(user, name(), ' K ');
    expect(save()).toHaveProperty('disabled', true);
    await type(user, name(), 'Ka');
    expect(save()).toHaveProperty('disabled', false);
    for (const [typed, kept, open] of [
      ['', '', false],
      ['0', '0', false],
      ['abc', '', false],
      ['-5', '5', true],
      ['1,5', '1,5', true],
      ['12.5', '12.5', true],
    ] as const) {
      await type(user, rate(), typed);
      expect(rate()?.value).toBe(kept);
      expect(save()).toHaveProperty('disabled', !open);
    }
    await type(user, rateFemale(), 'abc');
    expect(rateFemale()?.value).toBe('');
  });

  test('WF-8, WF-9, BF-7 .. BF-9 (Q315 a, Q316 a): «Hər N gündən bir»: whole 1..60 as a field error, a date picker', async () => {
    const { user, dialog, name, rate, schedule, everyDays, startDate, save } = await openCreate();
    await type(user, name(), 'QA Növbə');
    await type(user, rate(), '25');
    await user.selectOptions(schedule()!, 'EVERY_N');
    expect(everyDays()?.placeholder).toBe('məs. 10');
    expect(startDate()?.type).toBe('date');
    // BW8b4 (resolved Q315 a corrected): the first day is prefilled with today, never sent empty.
    expect(startDate()?.value).toBe(todayIso());
    expect(save()).toHaveProperty('disabled', true);
    const error = '«Neçə gündən bir» 1–60 arası tam ədəd olmalıdır.';
    for (const [typed, wrong] of [
      ['0', true],
      ['61', true],
      ['1,5', true],
      ['abc', false],
      ['10', false],
    ] as const) {
      await type(user, everyDays(), typed);
      expect(errorsOf(dialog)).toEqual(wrong ? [error] : []);
      expect(save()).toHaveProperty('disabled', typed !== '10');
    }
  });

  test('WF-10, BF-13 (Q317 a): «Həftə günləri» is required: save grey until a day is picked', async () => {
    const { user, name, rate, schedule, days, chip, save } = await openCreate();
    await type(user, name(), 'QA Həftə');
    await type(user, rate(), '25');
    await user.selectOptions(schedule()!, 'WEEKDAYS');
    expect(days()).toBeTruthy();
    expect(
      within(days()!)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([
      'Bazar ertəsi',
      'Çərşənbə axşamı',
      'Çərşənbə',
      'Cümə axşamı',
      'Cümə',
      'Şənbə',
      'Bazar',
    ]);
    expect(save()).toHaveProperty('disabled', true);
    await user.click(chip('Cümə'));
    expect(chip('Cümə').getAttribute('aria-pressed')).toBe('true');
    expect(save()).toHaveProperty('disabled', false);
    await user.click(chip('Cümə'));
    expect(save()).toHaveProperty('disabled', true);
  });

  test('WF-13, BF-14, BF-21: a valid create, double click: one POST, toast, the row, the store', async () => {
    const posts = recordRequests('POST', /\/v1\/worker-categories$/);
    const { user, table, name, rate, rateFemale, schedule, chip, save } = await openCreate();
    await type(user, name(), 'QA Həftəlik');
    await type(user, rate(), '22');
    await type(user, rateFemale(), '18,5');
    await user.selectOptions(schedule()!, 'WEEKDAYS');
    for (const label of ['Bazar ertəsi', 'Cümə', 'Bazar']) await user.click(chip(label));
    await slowDoubleClick(save());
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    expect(posts).toHaveLength(1);
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'QA Həftəlik')!).slice(0, 5)).toEqual([
        'QA Həftəlik',
        'Günəmuzd',
        day(2200),
        day(1850),
        'həftə: B., B.e, C.',
      ]),
    );
    expect(WORKER_CATEGORIES.find((row) => row.name === 'QA Həftəlik')).toMatchObject({
      farmId: 'f1',
      kind: 'DAILY',
      rate: 2200,
      rateFemale: 1850,
      schedule: { mode: 'WEEKDAYS', weekdays: [0, 1, 5] },
      active: true,
    });
  });

  test('BG1b G-14 (P:8379-8382, P:16553): «12.» and «,5» are amounts in either rate; women «0» saves without a women rate', async () => {
    const { user, name, rate, rateFemale, save } = await openCreate();
    await type(user, name(), 'QA Nöqtə');
    for (const [men, women] of [
      ['12.', ''],
      [',5', ''],
      ['25', '12.'],
      ['25', ',5'],
      ['25', '0'],
    ] as const) {
      await type(user, rate(), men);
      await type(user, rateFemale(), women);
      expect(save()).toHaveProperty('disabled', false);
    }
    await type(user, rate(), '12.');
    await type(user, rateFemale(), '0');
    await user.click(save());
    await waitFor(() =>
      expect(WORKER_CATEGORIES.find((row) => row.name === 'QA Nöqtə')).toMatchObject({
        rate: 1200,
        rateFemale: null,
      }),
    );
  });

  test('BG1b G-59 (P:16428, P:16553): a women rate of «.», «,» or «..» keeps «Əlavə et» on and saves no women rate', async () => {
    const { user, name, rate, rateFemale, save } = await openCreate();
    await type(user, name(), 'QA Tək nöqtə');
    await type(user, rate(), '25');
    for (const women of ['.', ',', '..']) {
      await type(user, rateFemale(), women);
      expect(save()).toHaveProperty('disabled', false);
    }
    await type(user, rateFemale(), '.');
    await user.click(save());
    await waitFor(() =>
      expect(WORKER_CATEGORIES.find((row) => row.name === 'QA Tək nöqtə')).toMatchObject({
        rate: 2500,
        rateFemale: null,
      }),
    );
  });

  test('WF-9, BF-12 (Q315 a): «Hər N…» with no start day starts today', async () => {
    const { user, table, name, rate, schedule, everyDays, save } = await openCreate();
    await type(user, name(), 'QA Onluq');
    await type(user, rate(), '20');
    await user.selectOptions(schedule()!, 'EVERY_N');
    await type(user, everyDays(), '10');
    await user.click(save());
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'QA Onluq')!)[4]).toBe(
        `hər 10 gündən bir · ${formatDate(todayIso())}-dən`,
      ),
    );
    expect(WORKER_CATEGORIES.find((row) => row.name === 'QA Onluq')?.schedule).toEqual({
      mode: 'EVERY_N',
      everyDays: 10,
      startDate: todayIso(),
    });
  });

  test('WF-14, BF-17, BF-18 (Q318 a): a taken category or staff name: field error, stays open, nothing written', async () => {
    const { user, dialog, name, rate, save } = await openCreate();
    await type(user, name(), 'göylərdən');
    await type(user, rate(), '25');
    await user.click(save());
    expect(
      await within(dialog).findByText(
        '«Göylərdən» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
    await type(user, name(), 'ELŞƏN QULİYEV');
    expect(errorsOf(dialog)).toEqual([]);
    await user.click(save());
    expect(
      await within(dialog).findByText(
        '«Elşən Quliyev» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
    expect(WORKER_CATEGORIES.filter((row) => row.farmId === 'f1')).toHaveLength(5);
  });

  test('WF-3, BF-22 (Q307 a): «Növ» Aylıq maaşlı switches to the staff form, back to the category form', async () => {
    const { user, kind } = await openCreate();
    await user.selectOptions(kind()!, 'MONTHLY');
    const staff = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    expect(within(staff).getByLabelText(/^Aylıq maaş \(₼\)/)).toBeTruthy();
    await user.selectOptions(within(staff).getByLabelText(/^Növ/), 'DAILY');
    const back = await screen.findByRole('dialog', { name: NEW_TITLE });
    expect(formOf(back).rate()).toBeTruthy();
  });

  test('WF-3 (Q307 a, 3.10-registry.md:52): the staff tab offers «Günəmuzd» to Sahib, not to the Accountant', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const owner = renderApp(ROUTES.registryTab('staff'));
    await owner.user.click(await screen.findByRole('button', { name: 'Yeni işçi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    const kind = within(dialog).getByLabelText<HTMLSelectElement>(/^Növ/);
    expect([...kind.options].map((option) => option.text)).toEqual([
      'Günəmuzd',
      'Aylıq maaşlı',
      'Sürücü',
    ]);
    expect(kind.value).toBe('MONTHLY');
    await owner.user.selectOptions(kind, 'DAILY');
    expect(await screen.findByRole('dialog', { name: NEW_TITLE })).toBeTruthy();
    cleanup();
    owner.queryClient.clear();
    signInAs('muhasib@shoomla.az');
    const accountant = renderApp(ROUTES.registryTab('staff'));
    await accountant.user.click(await screen.findByRole('button', { name: 'Yeni işçi' }));
    const form = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    expect(
      [...within(form).getByLabelText<HTMLSelectElement>(/^Növ/).options].map((o) => o.text),
    ).toEqual(['Aylıq maaşlı', 'Sürücü']);
  });
});

describe('RS2b edit form', () => {
  test('WF-16, WF-18, BF-25: prefilled, no «Növ», «Sil» from the pencil; a schedule change saves', async () => {
    const patches = recordRequests('PATCH', '/v1/worker-categories/');
    const {
      user,
      dialog,
      table,
      kind,
      name,
      rate,
      rateFemale,
      schedule,
      everyDays,
      startDate,
      chip,
      save,
    } = await openEdit('Göylərdən');
    expect(kind()).toBeNull();
    expect([name()?.value, rate()?.value, rateFemale()?.value, schedule()?.value]).toEqual([
      'Göylərdən',
      '30',
      '',
      'EVERY_N',
    ]);
    expect([everyDays()?.value, startDate()?.value]).toEqual(['5', '2026-10-02']);
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeTruthy();
    expect(within(dialog).getByText(t('registry.form.editNote'))).toBeTruthy();
    await user.selectOptions(schedule()!, 'WEEKDAYS');
    expect(save()).toHaveProperty('disabled', true);
    await user.click(chip('Cümə'));
    await user.click(save());
    expect(await screen.findByText('Göylərdən yeniləndi')).toBeTruthy();
    expect(patches).toHaveLength(1);
    await waitFor(() => expect(cellsOf(rowOf(table, 'Göylərdən')!)[4]).toBe('həftə: C.'));
  });

  test('BF-15, BF-23: back to «Ümumi» clears the schedule; an unchanged save still toasts', async () => {
    const { user, table, schedule, save } = await openEdit('Qonaqkənddən');
    await user.selectOptions(schedule()!, 'GENERAL');
    await user.click(save());
    expect(await screen.findByText('Qonaqkənddən yeniləndi')).toBeTruthy();
    await waitFor(() => expect(cellsOf(rowOf(table, 'Qonaqkənddən')!)[4]).toBe('ümumi'));
    expect(WORKER_CATEGORIES.find((row) => row.id === 'wc-f1-qonaqkend')?.schedule).toBeNull();
  });

  test('WF-17, BF-24 (Q318 a): a rename onto another category or a person is refused on the field', async () => {
    const { user, dialog, name, save } = await openEdit('Alətli işçi');
    await type(user, name(), 'qonaqkənddən');
    await user.click(save());
    expect(
      await within(dialog).findByText(
        '«Qonaqkənddən» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
    expect(WORKER_CATEGORIES.find((row) => row.id === 'wc-f1-aletli')?.name).toBe('Alətli işçi');
  });
});

describe('RS2b plan drawer «+ Yeni işçi/kateqoriya əlavə et… (tam forma)» (Q319 a)', () => {
  async function openDrawer(email = 'sahib@shoomla.az') {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    const rendered = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await rendered.user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    const crewPicker = () =>
      [...drawer.querySelectorAll<HTMLInputElement>('input[role="combobox"]')].find((input) =>
        input.id.includes('-who-'),
      )!;
    await waitFor(() => expect(crewPicker()).toBeTruthy());
    return { ...rendered, drawer, crewPicker };
  }

  test('WF-25, BF-30: the row opens the category form; the saved category goes into the line', async () => {
    const { user, drawer, crewPicker } = await openDrawer();
    await user.click(crewPicker());
    await user.click(await within(drawer).findByRole('button', { name: ADD_CREW }));
    const form = formOf(await screen.findByRole('dialog', { name: NEW_TITLE }));
    await type(user, form.name(), 'QA Briqada');
    await type(user, form.rate(), '27');
    await user.click(form.save());
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(crewPicker()).toHaveValue('QA Briqada'));
  });

  test('WF-25, P:16555: a duplicate category puts the existing one into the line, with the text', async () => {
    const { user, drawer, crewPicker } = await openDrawer();
    await user.click(crewPicker());
    await user.click(await within(drawer).findByRole('button', { name: ADD_CREW }));
    const form = formOf(await screen.findByRole('dialog', { name: NEW_TITLE }));
    await type(user, form.name(), 'göylərdən');
    await type(user, form.rate(), '30');
    await user.click(form.save());
    expect(
      await screen.findByText('«Göylərdən» artıq var — mövcud kateqoriya seçildi.'),
    ).toBeTruthy();
    await waitFor(() => expect(crewPicker()).toHaveValue('Göylərdən'));
  });

  test('BF-31 (Q307 a, Q319 a): a person saved through «Növ» goes in as a named line', async () => {
    const { user, drawer, crewPicker } = await openDrawer();
    await user.click(crewPicker());
    await user.click(await within(drawer).findByRole('button', { name: ADD_CREW }));
    const category = await screen.findByRole('dialog', { name: NEW_TITLE });
    await user.selectOptions(formOf(category).kind()!, 'MONTHLY');
    const staff = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    await type(user, within(staff).getByLabelText(/^Ad\b/), 'Turxan');
    await type(user, within(staff).getByLabelText(/^Aylıq maaş \(₼\)/), '700');
    await type(user, within(staff).getByLabelText(/^Ödəniş günləri/), '1-5');
    await user.click(within(staff).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    // The line is now a named one (the names button) with the person picked.
    await waitFor(() =>
      expect(
        within(drawer)
          .getAllByRole('button', { expanded: false })
          .some((button) => button.textContent === 'Turxan'),
      ).toBe(true),
    );
    expect(EMPLOYEES.find((item) => item.name === 'Turxan')?.farmId).toBe('f1');
  });

  test('Q277 b, 3.10-registry.md:52: the Operator sees no add row in the crew picker', async () => {
    const { user, drawer, crewPicker } = await openDrawer('operator@shoomla.az');
    await user.click(crewPicker());
    expect(await within(drawer).findByRole('option', { name: 'Göylərdən' })).toBeTruthy();
    expect(within(drawer).queryByRole('button', { name: ADD_CREW })).toBeNull();
    expect(within(drawer).queryByText(/Tezliklə/)).toBeNull();
  });
});

describe('RS2b mock rules (AN-253 .. AN-255)', () => {
  const create = (email: string, body: Record<string, unknown>) =>
    // BW8b4: the body is `CreateWorkerCategoryRequestDTO`.
    send(email, 'POST', '/worker-categories', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'QA Qayda',
      payType: 'DAILY',
      rate: 2500,
      ...body,
    });

  test('the schedule: whole 1..60 days, a real start day, at least one weekday (Q315 .. Q317 a)', async () => {
    // BW8b4: openapi `paySchedule`, rule 3.10.5-pay-schedule naming the field.
    for (const [paySchedule, field] of [
      [{ everyDays: 61, startOn: todayIso() }, 'paySchedule.everyDays'],
      [{ everyDays: 1.5, startOn: todayIso() }, 'paySchedule.everyDays'],
      [{ everyDays: 5, startOn: '2026-13-32' }, 'paySchedule.startOn'],
      [{ weekdays: [] }, 'paySchedule.weekdays'],
      [{ weekdays: [7] }, 'paySchedule.weekdays'],
    ] as const) {
      const answer = await create('sahib@shoomla.az', { paySchedule });
      expect([answer.status, answer.error?.details?.field]).toEqual([422, field]);
    }
    expect((await create('sahib@shoomla.az', { rate: 0 })).status).toBe(422);
  });

  test('rights (3.10-registry.md:52): the Manager creates, the Accountant and the Operator may not', async () => {
    expect((await create('menecer@shoomla.az', {})).status).toBe(201);
    expect((await create('muhasib@shoomla.az', { name: 'QA M' })).status).toBe(403);
    expect((await create('operator@shoomla.az', { name: 'QA O' })).status).toBe(403);
  });
});
