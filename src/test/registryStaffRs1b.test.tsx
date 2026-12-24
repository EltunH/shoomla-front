// S3 RS1b (inventory docs/inventory/drafts/registry-staff-form-rs1b.md): the worker form, staff variant («Yeni işçi» /
// «Redaktə — işçi»): kind, fields per pay mode, input filters and the pay-day rules, the save gate, create, edit, the
// leave day of a switched-off person, the name clash; and the entries from other modules: the salary card «İşçi əlavə
// et» and the salary dialog row (audit F-15), the person pickers' «+ Yeni işçi əlavə et… (tam forma)» (audit D-9).
// Built on the «Tövsiyəm» line of owner Q304 a (full name unique per orchard among persons and day-labour categories,
// field error), Q306 b (leave day only on a switched-off person), Q307 a (title follows the kind, «Növ» on a create
// only), Q309 (gender always set), Q310 a (the new person goes into the picker that opened the form, the add row only
// for staff writers), Q311 a (the prototype text in every picker).
import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { BASE_TERMS } from './terms';

const t = i18n.t.bind(i18n);
const m = (qepik: number) => formatMoney(qepik);
const staffPath = ROUTES.registryTab('staff');
const ADD_FULL = '+ Yeni işçi əlavə et… (tam forma)';

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name);

async function openStaff(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(staffPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(within(table).getAllByRole('row').length).toBeGreaterThan(1));
  return { ...rendered, table };
}

function formOf(dialog: HTMLElement) {
  const field = (label: RegExp) => within(dialog).queryByLabelText<HTMLInputElement>(label);
  return {
    kind: () => field(/^Növ/) as HTMLSelectElement | null,
    name: field(/^Ad\b/)!,
    surname: field(/^Soyad/)!,
    gender: field(/^Cinsiyyət/) as unknown as HTMLSelectElement,
    position: () => field(/^Vəzifə/),
    payMode: () => field(/^Ödəniş rejimi/) as HTMLSelectElement | null,
    salary: () => field(/^Aylıq maaş \(₼\)/),
    payday: () => field(/^Ödəniş günləri/),
    hiredOn: () => field(/^İşə giriş tarixi/),
    hourRate: () => field(/^Saatlıq tarif/),
    dayRate: () => field(/^Günəmuzd \(₼\/gün\)/),
    leftOn: () => field(/^İşdən çıxma tarixi/),
    save: () =>
      within(dialog).getByRole('button', {
        name: new RegExp(`^(${t('common.actions.add')}|${t('common.actions.save')})$`),
      }),
  };
}

async function openCreate() {
  const rendered = await openStaff();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni işçi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
  return { ...rendered, dialog, ...formOf(dialog) };
}

async function type(user: UserEvent, box: HTMLElement | null, value: string) {
  await user.clear(box!);
  if (value) await user.type(box!, value);
}

const errorsOf = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('[id$="-error"]')].map((item) => item.textContent);

describe('RS1b create form', () => {
  test('E-1 .. E-3, E-15, B-1: title, orchard note, «Növ» Aylıq maaşlı, monthly fields, save grey', async () => {
    const { dialog, kind, salary, payday, hiredOn, position, payMode, leftOn, save } =
      await openCreate();
    expect(
      within(dialog).getByText('Bu qeyd Quba Bağı bağına yazılacaq — işçilər bağ-bağ saxlanır.'),
    ).toBeTruthy();
    expect(kind()?.value).toBe('MONTHLY');
    // S3 RS2b (Q307 a): «Günəmuzd» joins for a category writer and switches to the category form.
    expect([...(kind()?.options ?? [])].map((option) => option.text)).toEqual([
      'Günəmuzd',
      'Aylıq maaşlı',
      'Sürücü',
    ]);
    expect(formOf(dialog).gender.value).toBe('MALE');
    expect(position()?.placeholder).toBe('məs. Suvarma operatoru');
    expect(salary()?.placeholder).toBe('məs. 800');
    expect(payday()?.placeholder).toBe('məs. 1-8 və ya 5');
    expect(hiredOn()?.type).toBe('date');
    expect(payMode()).toBeNull();
    expect(leftOn()).toBeNull();
    expect(formOf(dialog).name.maxLength).toBe(120);
    expect(save()).toHaveProperty('disabled', true);
    expect(within(dialog).queryByText(/Qeyd birbaşa Reyestrə/)).toBeNull();
  });

  test('E-4, E-11, E-12, B-2 .. B-10: the name gate, the number filter, the pay-day clean-up and errors', async () => {
    const { user, dialog, name, salary, payday, save } = await openCreate();
    await type(user, salary(), '-5');
    expect(salary()?.value).toBe('5');
    await type(user, salary(), 'abc');
    expect(salary()?.value).toBe('');
    await type(user, salary(), '800');
    await type(user, payday(), '5');
    await type(user, name, 'Q');
    expect(save()).toHaveProperty('disabled', true);
    await type(user, name, ' Q ');
    expect(save()).toHaveProperty('disabled', true);
    await type(user, name, 'QA');
    expect(save()).toHaveProperty('disabled', false);
    await type(user, salary(), '0');
    expect(save()).toHaveProperty('disabled', true);
    await type(user, salary(), '12.5');
    expect(save()).toHaveProperty('disabled', false);
    const cases: [string, string, string | null][] = [
      ['32', '32', 'Gün 1 ilə 31 arasında olmalıdır.'],
      ['0', '0', 'Gün 1 ilə 31 arasında olmalıdır.'],
      ['9-3', '9-3', 'Aralığın sonu əvvəlindən kiçik ola bilməz.'],
      ['1-9', '1-9', 'Aralıq ən çox 1 həftə ola bilər (məs. 1-8).'],
      ['1-', '1-', 'Format: gün (5) və ya aralıq (1-8).'],
      ['a1–5x', '1-5', null],
      ['156-965', '15-96', 'Gün 1 ilə 31 arasında olmalıdır.'],
      ['1-8', '1-8', null],
      ['05', '05', null],
    ];
    for (const [typed, kept, error] of cases) {
      await type(user, payday(), typed);
      expect(payday()?.value).toBe(kept);
      expect(errorsOf(dialog)).toEqual(error ? [error] : []);
      expect(save()).toHaveProperty('disabled', error !== null);
    }
    await type(user, payday(), '');
    expect(errorsOf(dialog)).toEqual([]);
    expect(save()).toHaveProperty('disabled', true);
  });

  test('E-7 .. E-10, B-11: «Sürücü» swaps the fields per pay mode', async () => {
    const { user, kind, position, payMode, dayRate, hourRate, salary, payday, hiredOn } =
      await openCreate();
    await user.selectOptions(kind()!, 'DRIVER');
    expect(position()).toBeNull();
    expect(payMode()?.value).toBe('DAILY');
    expect([...(payMode()?.options ?? [])].map((option) => option.text)).toEqual([
      'Günəmuzd (₼/gün)',
      'Saatlıq (motor-saat)',
      'Aylıq maaş',
    ]);
    expect(dayRate()?.placeholder).toBe('məs. 40');
    expect([salary(), payday(), hiredOn(), hourRate()]).toEqual([null, null, null, null]);
    await user.selectOptions(payMode()!, 'HOURLY');
    expect(hourRate()?.placeholder).toBe('məs. 8');
    expect(dayRate()).toBeNull();
    await user.selectOptions(payMode()!, 'MONTHLY');
    expect([salary(), payday(), hiredOn()].every(Boolean)).toBe(true);
    await user.selectOptions(kind()!, 'MONTHLY');
    expect(position()).toBeTruthy();
  });

  test('E-16, E-18, B-16: a valid create, double click: one POST, toast, the row', async () => {
    const posts = recordRequests('POST', /\/v1\/employees$/);
    const { user, dialog, table, name, surname, salary, payday, hiredOn, save } =
      await openCreate();
    await type(user, name, 'Səbuhi');
    await type(user, surname, 'Qurbanov');
    await user.selectOptions(formOf(dialog).gender, 'MALE');
    await type(user, salary(), '800');
    await type(user, payday(), '1-5');
    await type(user, hiredOn(), '2026-09-01');
    await slowDoubleClick(save());
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    expect(posts).toHaveLength(1);
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Səbuhi Qurbanov')!).slice(0, 4)).toEqual([
        'Səbuhi Qurbanov',
        '— · Kişi · Quba Bağı',
        `${m(80_000)}/ay`,
        '1-5',
      ]),
    );
    expect(EMPLOYEES.find((item) => item.name === 'Səbuhi')).toMatchObject({
      farmId: 'f1',
      surname: 'Qurbanov',
      gender: 'MALE',
      position: null,
      isDriver: false,
      payMode: 'MONTHLY',
      salary: 80_000,
      payday: '1-5',
      hiredOn: '2026-09-01',
      active: true,
    });
  });

  test('E-16, B-12: a day-wage driver is written with the day rate only', async () => {
    const { user, table, kind, name, dayRate, save } = await openCreate();
    await user.selectOptions(kind()!, 'DRIVER');
    await type(user, name, 'Zaur');
    expect(save()).toHaveProperty('disabled', true);
    await type(user, dayRate(), '40');
    await user.click(save());
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Zaur')!).slice(1, 4)).toEqual([
        'Sürücü · Kişi · Quba Bağı',
        `${m(4000)}/gün`,
        'günəmuzd (iş qeydindən)',
      ]),
    );
    expect(EMPLOYEES.find((item) => item.name === 'Zaur')).toMatchObject({
      isDriver: true,
      payMode: 'DAILY',
      dayRate: 4000,
      salary: null,
      payday: null,
    });
  });

  test('E-17 (Q304 a): a taken full name (other case) or a day-labour category name: field error, stays open', async () => {
    const { user, dialog, name, surname, salary, payday, save } = await openCreate();
    await type(user, name, 'elşən');
    await type(user, surname, 'QULİYEV');
    await type(user, salary(), '800');
    await type(user, payday(), '5');
    await user.click(save());
    expect(
      await within(dialog).findByText(
        '«Elşən Quliyev» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
    await type(user, surname, '');
    await type(user, name, 'Həmyəlidən gələnlər');
    expect(errorsOf(dialog)).toEqual([]);
    await user.click(save());
    expect(
      await within(dialog).findByText(
        '«Həmyəlidən gələnlər» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
    expect(EMPLOYEES.filter((item) => item.farmId === 'f1')).toHaveLength(4);
  });
});

describe('RS1b edit form', () => {
  async function openEdit(name: string, farm = 'f1') {
    const rendered = await openStaff('sahib@shoomla.az', farm);
    await rendered.user.click(
      within(rowOf(rendered.table, name)!).getByRole('button', { name: `Redaktə et: ${name}` }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — işçi' });
    return { ...rendered, dialog, ...formOf(dialog) };
  }

  test('E-19, E-21: prefilled, no «Növ», «Sil» from the pencil; a save toasts «{name} yeniləndi»', async () => {
    const patches = recordRequests('PATCH', '/v1/employees/');
    const { user, dialog, table, kind, name, surname, salary, payday, leftOn, save } =
      await openEdit('Elşən Quliyev');
    expect(kind()).toBeNull();
    expect([name.value, surname.value, salary()?.value, payday()?.value]).toEqual([
      'Elşən',
      'Quliyev',
      '800',
      '1-5',
    ]);
    expect(leftOn()).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeTruthy();
    expect(within(dialog).getByText(t('registry.form.editNote'))).toBeTruthy();
    await type(user, salary(), '900');
    await user.click(save());
    expect(await screen.findByText('Elşən Quliyev yeniləndi')).toBeTruthy();
    expect(patches).toHaveLength(1);
    await waitFor(() => expect(cellsOf(rowOf(table, 'Elşən Quliyev')!)[2]).toBe(`${m(90_000)}/ay`));
  });

  test('E-22 (Q304 a): a rename onto another person of the orchard is refused on the field', async () => {
    const { user, dialog, name, surname, save } = await openEdit('Rauf Hüseynov');
    await type(user, name, 'Elşən');
    await type(user, surname, 'Quliyev');
    await user.click(save());
    expect(
      await within(dialog).findByText(
        '«Elşən Quliyev» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).',
      ),
    ).toBeTruthy();
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-2')?.name).toBe('Rauf');
  });

  test('E-14, E-20 (Q306 b): a switched-off person: the leave day not before the hire day; another day is refused on the field (sync A2 F4)', async () => {
    const { user, dialog, leftOn, hiredOn, save } = await openEdit('Nərmin Testova', 'f2');
    expect(leftOn()?.value).toBe('2026-10-17');
    await type(user, hiredOn(), '2026-10-20');
    expect(errorsOf(dialog)).toEqual(['İşdən çıxma tarixi işə girişdən əvvəl ola bilməz.']);
    expect(save()).toHaveProperty('disabled', true);
    await type(user, hiredOn(), '2026-09-01');
    await type(user, leftOn(), '2026-10-31');
    await user.click(save());
    // The backend moves the day of a person already out only through a new switch-off (request R1 in sync a2.md).
    expect(await within(dialog).findByText(t('registry.catalog.staff.leave.fixed'))).toBeTruthy();
    await type(user, leftOn(), '2026-10-17');
    await user.click(save());
    expect(await screen.findByText('Nərmin Testova yeniləndi')).toBeTruthy();
    expect(EMPLOYEES.find((item) => item.id === 'emp-f2-3')).toMatchObject({
      active: false,
      leftOn: '2026-10-17',
      hiredOn: '2026-09-01',
    });
  });
});

describe('RS1b entries from other modules', () => {
  test('E-25 (F-15): the salary card of an orchard without monthly staff opens the form; the card counts the person', async () => {
    useFarmScopeStore.setState({ selection: null });
    signInAs('yeni@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    const card = (await screen.findByText(t('finance.expenses.salaryNoStaff'))).closest('section')!;
    await user.click(within(card).getByRole('button', { name: 'İşçi əlavə et' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    expect(within(dialog).getByText(/^Bu qeyd Test Bağı bağına yazılacaq/)).toBeTruthy();
    const form = formOf(dialog);
    await type(user, form.name, 'Lalə');
    await user.selectOptions(form.gender, 'FEMALE');
    await type(user, form.salary(), '600');
    await type(user, form.payday(), '1-5');
    await user.click(form.save());
    await waitFor(() => expect(screen.queryByText(t('finance.expenses.salaryNoStaff'))).toBeNull());
    expect(EMPLOYEES.find((item) => item.name === 'Lalə')?.farmId).toBe('f3');
  });

  test('E-26 (F-15): the salary dialog row opens the form over it; «Ləğv et» keeps the dialog; a saved person joins', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await user.click(await screen.findByRole('button', { name: /Maaş hesabla/ }));
    const salary = await screen.findByRole('dialog', { name: /maaşları$/ });
    await user.click(
      within(salary).getByRole('button', { name: '+ İşçi əlavə et (aylıq maaşlı)' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.cancel') }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni işçi' })).toBeNull());
    expect(screen.getByRole('dialog', { name: /maaşları$/ })).toBeTruthy();
    await user.click(
      within(salary).getByRole('button', { name: '+ İşçi əlavə et (aylıq maaşlı)' }),
    );
    const again = formOf(await screen.findByRole('dialog', { name: 'Yeni işçi' }));
    await type(user, again.name, 'Fuad');
    await type(user, again.surname, 'Kərimov');
    await type(user, again.salary(), '700');
    await type(user, again.payday(), '1-5');
    await user.click(again.save());
    expect(await within(salary).findByText('Fuad Kərimov')).toBeTruthy();
  });

  test('E-27 (D-9, Q310 a, Q311 a): a picker add row opens the form and puts the new person in; a payer picker not', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.materials);
    await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
    await user.click(await screen.findByRole('button', { name: 'Tara' }));
    await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
    const tara = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    await user.selectOptions(tara.getByRole('combobox', { name: 'Qəbz növü' }), 'alis');
    const assigned = tara.getByRole('combobox', { name: /^Tapşırıq verən/ });
    await user.click(assigned);
    await user.click(within(assigned.parentElement!).getByRole('button', { name: ADD_FULL }));
    const form = formOf(await screen.findByRole('dialog', { name: 'Yeni işçi' }));
    await type(user, form.name, 'Murad');
    await type(user, form.surname, 'Əsədov');
    await type(user, form.salary(), '700');
    await type(user, form.payday(), '1-5');
    await user.click(form.save());
    await waitFor(() => expect(assigned).toHaveValue('Murad Əsədov'));
    // A new person has no kassa permission yet (P:9596): the payer picker offers the form but stays empty.
    const payer = tara.getByRole('combobox', { name: /^Ödəyən/ });
    await user.click(payer);
    expect(within(payer.parentElement!).getByRole('button', { name: ADD_FULL })).toBeTruthy();
    expect(within(payer.parentElement!).queryByRole('option', { name: 'Murad Əsədov' })).toBeNull();
  });
});
