import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { taraApi } from '@/features/materials/api/taraApi';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { nextFinanceDocNo } from '@/mocks/financeDocNo';
import { taraCalc } from '@/mocks/tara';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

// S3 B11d2 (audit M-02, AN-90): the money toggles of «Tara qəbzi» — the alış Sərmayə block, the satış maya toggle into a
// prefilled Məsrəf drawer, the qaldı income toggle into a prefilled Gəlir drawer with the pending receipt — and owner
// Q91 a (inventory docs/inventory/materials-tara-receipt-money.md, map wiki/prototype/Materials Tara Modals Logic.md
// §4). Mock seed on Quba Bağı: Plastik yeşik 3 ₼, 43 in the store, 35 at «Bakı Marketləri ASC»; 34 receipts.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
const INTRO =
  'Hərəkət yalnız qəbzlə («Yeni tara qəbzi» — yuxarı sağda) — düzəliş əks qəbzdir; sayımda cəmi yazırsınız, fərqi sistem tapır.';
const MONEY =
  'Pul qeydi yazılsın — SƏRMAYƏ (kapital, mayaya düşmür). Uzunömürlü tara aktivdir; xərcə yalnız itki/əskik (ziyan) və satışla gedən tara düşür.';
const MAYA = (amount: string) =>
  `Yeşiyin dəyəri məhsul MAYASINA yazılsın (${amount}) — export tarasıdır: pulu ayrıca alınmır, meyvənin qiymətinin içindədir. Saxlayanda Məsrəf formu avto-dolu açılacaq (Qablaşdırma).`;
const INCOME = (amount: string) =>
  `Tara ayrıca SATILIB — dəyərini gəlir kimi yaz (${amount}). Saxlayanda Gəlir formu açılacaq (Xidmət/Digər).`;

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByText(INTRO);
  return view;
}
async function openForm(user: UserEvent, kind?: string) {
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Tara qəbzi' });
  const form = within(dialog);
  await form.findByTestId('tara-balance');
  if (kind) await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), kind);
  return form;
}
type Form = Awaited<ReturnType<typeof openForm>>;
const errorText = (form: Form) => plain(form.queryByRole('alert')?.textContent);
const save = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });
const amount = (form: Form) => form.queryByRole('spinbutton', { name: 'Cəm məbləğ (₼)' });
async function setNumber(user: UserEvent, box: HTMLElement, value: string) {
  await user.clear(box);
  if (value) await user.type(box, value);
}
const setQty = (user: UserEvent, form: Form, value: string) =>
  setNumber(user, form.getByRole('spinbutton', { name: /^Say/ }), value);
async function pick(user: UserEvent, form: Form, label: RegExp, option: string) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
/** The options of a picker, then its add row (a button under the list). */
async function options(user: UserEvent, form: Form, label: RegExp) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  const list = within(box.parentElement!);
  const names = [
    ...list.getAllByRole('option').map((o) => plain(o.textContent)),
    ...list.queryAllByRole('button').map((b) => plain(b.textContent)),
  ];
  await user.keyboard('{Escape}');
  return names;
}
// Money is printed with a no-break space before «₼»: names are compared with the spaces folded.
const named = (text: string) => (name: string) => plain(name) === text;
const sw = (form: Form, name: string) => form.getByRole('switch', { name: named(name) });
const findSw = (form: Form, name: string) => form.findByRole('switch', { name: named(name) });

test('I-1, I-2, I-3, I-5, I-6, I-9: alış money block — amount auto, Nağd / Nisyə, rules 10-11, toggle off', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'alis');
  expect(sw(form, MONEY)).toBeChecked();
  expect(form.getByText(MONEY)).toBeVisible();
  // qty '': no value yet, the amount is empty
  expect(amount(form)).toHaveValue(null);
  expect(amount(form)).toHaveAttribute('placeholder', 'cəm məbləğ ₼');
  expect(form.getByText('kataloq qiyməti yoxdur — cəm məbləği yazın')).toBeVisible();
  await setQty(user, form, '2');
  await waitFor(() => expect(amount(form)).toHaveValue(6));
  expect(form.getByText('avto: say × kataloq qiyməti (6 ₼) — düzəldə bilərsiniz')).toBeVisible();
  expect(errorText(form)).toBe('Tapşırıq verəni seçin (pul qeydi üçün)');
  expect(save(form)).toBeDisabled();
  // 0 or a negative amount: no money record, no person needed
  await setNumber(user, amount(form)!, '0');
  await waitFor(() => expect(errorText(form)).toBe(''));
  await waitFor(() => expect(save(form)).toBeEnabled());
  await setNumber(user, amount(form)!, '-5');
  expect(errorText(form)).toBe('');
  // cleared: back to the auto amount once the field is left (the prototype applies inputs on `change`)
  await user.clear(amount(form)!);
  await user.tab();
  expect(amount(form)).toHaveValue(6);
  await setNumber(user, amount(form)!, '7.5');
  expect(errorText(form)).toBe('Tapşırıq verəni seçin (pul qeydi üçün)');
  // Nağd / Nisyə
  const cash = form.getByRole('button', { name: 'Nağd' });
  const owed = form.getByRole('button', { name: 'Nisyə (veriləcək)' });
  expect(cash).toHaveAttribute('aria-pressed', 'true');
  expect(owed).toHaveAttribute('aria-pressed', 'false');
  expect(form.getByRole('combobox', { name: /^Ödəyən/ })).toBeVisible();
  await user.click(owed);
  expect(owed).toHaveAttribute('aria-pressed', 'true');
  expect(form.queryByRole('combobox', { name: /^Ödəyən/ })).toBeNull();
  expect(form.getByLabelText(/^Gözlənilən ödəniş tarixi/)).toHaveAttribute('type', 'date');
  expect(form.getByText('(istəyə bağlı — yazılsa gecikmə siqnalı işləyir)')).toBeVisible();
  await pick(user, form, /^Tapşırıq verən/, 'Elşən Quliyev');
  expect(errorText(form)).toBe('');
  await user.click(cash);
  expect(form.queryByLabelText(/^Gözlənilən ödəniş tarixi/)).toBeNull();
  expect(errorText(form)).toBe('Ödəyəni seçin (nağd çıxış)');
  // toggle off: the block goes, the receipt alone may be written; on again keeps the typed amount
  await user.click(sw(form, MONEY));
  expect(sw(form, MONEY)).not.toBeChecked();
  expect(amount(form)).toBeNull();
  expect(errorText(form)).toBe('');
  expect(save(form)).toBeEnabled();
  await user.click(sw(form, MONEY));
  expect(amount(form)).toHaveValue(7.5);
  expect(errorText(form)).toBe('Ödəyəni seçin (nağd çıxış)');
});

test('I-4, I-7, I-8: supplier, «Tapşırıq verən» and «Ödəyən» lists with their add rows', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'alis');
  const parties = [
    ...new Set(
      db.parties
        .filter(
          (party) =>
            party.farmId === 'f1' &&
            party.active &&
            (party.type === 'CUSTOMER' || party.type === 'SUPPLIER'),
        )
        .map((party) => party.name),
    ),
  ].toSorted((a, b) => a.localeCompare(b, 'az'));
  expect(await options(user, form, /^Təchizatçı/)).toEqual([
    ...parties,
    '+ Yeni təchizatçı əlavə et… (tam forma)',
  ]);
  const people = EMPLOYEES.filter((person) => person.farmId === 'f1' && person.active);
  expect(await options(user, form, /^Tapşırıq verən/)).toEqual([
    ...people.map((person) => person.name),
    // the worker form lives in the registry, not built: «Tezliklə», as in the finance forms
    '+ Yeni işçi əlavə et… (tam forma) Tezliklə',
  ]);
  expect(await options(user, form, /^Ödəyən/)).toEqual([
    ...people.filter((person) => person.canPayOut !== false).map((person) => person.name),
    // the worker form lives in the registry, not built: «Tezliklə», as in the finance forms
    '+ Yeni işçi əlavə et… (tam forma) Tezliklə',
  ]);
  // the full supplier form opens from the add row
  const box = form.getByRole('combobox', { name: /^Təchizatçı/ });
  await user.click(box);
  await user.click(
    within(box.parentElement!).getByRole('button', {
      name: '+ Yeni təchizatçı əlavə et… (tam forma)',
    }),
  );
  expect(await screen.findByRole('dialog', { name: /təchizatçı/i })).toBeVisible();
});

test('I-10: alış with money: the receipt and a Sərmayə record, «TA-035 yazıldı · SR-… sərmayəyə düşdü»', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'alis');
  await setQty(user, form, '2');
  await waitFor(() => expect(amount(form)).toHaveValue(6));
  await pick(user, form, /^Təchizatçı/, 'Bakı Marketləri ASC');
  await pick(user, form, /^Tapşırıq verən/, 'Elşən Quliyev');
  await pick(user, form, /^Ödəyən/, 'Rauf Hüseynov');
  const docNo = nextFinanceDocNo('SR');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText(`TA-035 yazıldı · ${docNo} sərmayəyə düşdü`)).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'alis',
    from: null,
    to: 'f:f1',
  });
  expect(db.financeEvents.find((event) => event.docNo === docNo)).toMatchObject({
    kind: 'CAPEX',
    farmId: 'f1',
    amount: 600,
    payment: 'PAID',
    partyId: 'pty-c-01',
    assignedById: EMPLOYEES.find((person) => person.name === 'Elşən Quliyev')!.id,
    paidById: EMPLOYEES.find((person) => person.name === 'Rauf Hüseynov')!.id,
    note: 'Tara alışı — 2 ədəd (TA-035)',
  });
});

test('I-10: alış on Nisyə with a due date: «(nisyə → verəcək)»; amount 0 writes the receipt alone', async () => {
  const { user } = await openTara();
  let form = await openForm(user, 'alis');
  await setQty(user, form, '1');
  await setNumber(user, amount(form)!, '4');
  await user.click(form.getByRole('button', { name: 'Nisyə (veriləcək)' }));
  await user.type(form.getByLabelText(/^Gözlənilən ödəniş tarixi/), '2026-12-20');
  await pick(user, form, /^Tapşırıq verən/, 'Elşən Quliyev');
  const docNo = nextFinanceDocNo('SR');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(
    await screen.findByText(`TA-035 yazıldı · ${docNo} sərmayəyə düşdü (nisyə → verəcək)`),
  ).toBeVisible();
  expect(db.financeEvents.find((event) => event.docNo === docNo)).toMatchObject({
    amount: 400,
    payment: 'OWED',
    dueDate: '2026-12-20',
    paidById: null,
  });
  const events = db.financeEvents.length;
  form = await openForm(user, 'alis');
  await setQty(user, form, '1');
  await setNumber(user, amount(form)!, '0');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-036 yazıldı')).toBeVisible();
  expect(db.financeEvents).toHaveLength(events);
});

test('I-11, I-12: satış with the maya toggle: the receipt, then the Məsrəf drawer prefilled', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'satis');
  // no value without a quantity: no toggle
  expect(form.queryByRole('switch')).toBeNull();
  await setQty(user, form, '1');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  expect(await findSw(form, MAYA('3 ₼'))).toBeChecked();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(
    await screen.findByText('Məsrəf formu açıldı — yoxlayıb saxlayın (avto-doldurulub).'),
  ).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({ kind: 'satis' });
  const drawer = within(await screen.findByRole('dialog', { name: 'Yeni məsrəf' }));
  await waitFor(() =>
    expect(drawer.getByRole('combobox', { name: /^Kateqoriya/ })).toHaveValue('Qablaşdırma'),
  );
  expect(drawer.getByRole('combobox', { name: /^Tərəf/ })).toHaveValue('Bakı Marketləri ASC');
  expect(drawer.getByRole('textbox', { name: /^Məbləğ/ })).toHaveValue('3');
  expect(drawer.getByLabelText(/^Tarix/)).toHaveValue(todayIso());
  expect(drawer.getByRole('textbox', { name: /^Qeyd/ })).toHaveValue(
    'Export tarası — 1 Plastik yeşik (TA-035)',
  );
  expect(drawer.getByRole('button', { name: 'Ödənildi' })).toHaveAttribute('aria-pressed', 'true');
  // closing it writes nothing more and says nothing
  await user.click(drawer.getByRole('button', { name: t('common.actions.cancel') }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni məsrəf' })).toBeNull());
  expect(screen.queryByText(/YAZILMADI/)).toBeNull();
});

test('I-12, I-18: satış with the toggle off writes the receipt only; the flag is kept over a kind change', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'satis');
  await setQty(user, form, '1');
  await user.click(await findSw(form, MAYA('3 ₼')));
  // qaldı shares the flag (`maya`): it is off there too
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  expect(await findSw(form, INCOME('3 ₼'))).not.toBeChecked();
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'satis');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByText(/Məsrəf formu açıldı/)).toBeNull();
});

test('I-13, I-14, I-15: qaldı with the income toggle: nothing written, the Gəlir drawer; closing it writes nothing', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  expect(await findSw(form, INCOME('3 ₼'))).toBeChecked();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(
    await screen.findByText(
      'Gəlir formu açıldı — SAXLASANIZ qəbz + gəlir birgə yazılacaq; imtina etsəniz heç nə yazılmır.',
    ),
  ).toBeVisible();
  expect(db.taraMoves).toHaveLength(34);
  const drawer = within(await screen.findByRole('dialog', { name: 'Yeni gəlir' }));
  expect(drawer.getByRole('button', { name: 'Xidmət / Digər gəlir' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(drawer.getByRole('textbox', { name: /^Məbləğ/ })).toHaveValue('3');
  expect(drawer.getByRole('combobox', { name: /^Müştəri/ })).toHaveValue('Bakı Marketləri ASC');
  // owner Q92 a: the date stays empty, as the prototype
  expect(drawer.getByLabelText(/^Tarix/)).toHaveValue('');
  expect(drawer.getByRole('textbox', { name: /^Qeyd/ })).toHaveValue(
    'Tara satışı — 1 Plastik yeşik (TA-035)',
  );
  await user.click(drawer.getByRole('button', { name: t('common.actions.cancel') }));
  expect(
    await screen.findByText('Tara qəbzi YAZILMADI — gəlir formundan imtina edildi.'),
  ).toBeVisible();
  expect(db.taraMoves).toHaveLength(34);
});

test('I-16: the Gəlir drawer saved writes the receipt and the income together', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni gəlir' });
  const drawer = within(dialog);
  await user.type(drawer.getByLabelText(/^Tarix/), todayIso());
  await user.selectOptions(
    drawer.getByRole('combobox', { name: /^Kateqoriya/ }),
    'Xidmət / Digər gəlir',
  );
  await pick(user, drawer, /^Qəbul edən/, 'Elşən Quliyev');
  const incomeSave = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await waitFor(() => expect(incomeSave).toBeEnabled());
  await user.click(incomeSave);
  expect(await screen.findByText('Gəlir + tara qəbzi birgə yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'qaldi',
    from: 'p:Bakı Marketləri ASC',
    qtyMilli: 1000,
  });
  const income = db.financeEvents.find((event) => (event.note ?? '').includes('(TA-035)'));
  expect(income).toMatchObject({ kind: 'INCOME', amount: 300, partyId: 'pty-c-01' });
  // the receipt detail «Pul qeydi» finds it (P:11600-11606)
  expect((await taraApi.receipt('TA-035')).moneyRecord).toEqual({
    kind: 'INCOME',
    docNo: income!.docNo,
  });
  // no «yazılmadı» toast on the way out
  expect(screen.queryByText(/YAZILMADI/)).toBeNull();
});

test('I-17: qaldı with the toggle off writes the receipt alone', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  await user.click(await findSw(form, INCOME('3 ₼')));
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('I-19 (owner Q91 a): qayıt into another farm keeps the sender type and lands on that farm’s same-name type', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'qayit');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
  await setQty(user, form, '2');
  const store = () => taraCalc(db.taraMoves, db.taraTypes).balanceOf('f:f2', 'tt-f2-box');
  const before = store();
  // the active farm's type stays, its holders stay offered
  expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f1-box');
  expect(form.getByRole('combobox', { name: /^Haradan/ })).toHaveValue('Bakı Marketləri ASC');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'qayit',
    typeId: 'tt-f1-box',
    typeIdTo: 'tt-f2-box',
    from: 'p:Bakı Marketləri ASC',
    to: 'f:f2',
  });
  // gate G-3: the receiving farm's own type goes up (P:7448)
  expect(store()).toBe(before + 2000);
});

test('G-1, G-2: after the Gəlir save the tara lists re-read, so the next pending receipt names the next number', async () => {
  const { user } = await openTara();
  let form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  const drawer = within(await screen.findByRole('dialog', { name: 'Yeni gəlir' }));
  await user.type(drawer.getByLabelText(/^Tarix/), todayIso());
  await user.selectOptions(
    drawer.getByRole('combobox', { name: /^Kateqoriya/ }),
    'Xidmət / Digər gəlir',
  );
  await pick(user, drawer, /^Qəbul edən/, 'Elşən Quliyev');
  const incomeSave = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await waitFor(() => expect(incomeSave).toBeEnabled());
  await user.click(incomeSave);
  expect(await screen.findByText('Gəlir + tara qəbzi birgə yazıldı')).toBeVisible();
  // back to Materiallar › Tara: the journal has the receipt, the same draft asks for the next number
  await user.click(screen.getAllByRole('link', { name: /Materiallar/ })[0]!);
  await screen.findByText(INTRO);
  expect(await screen.findByText('TA-035')).toBeVisible();
  form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  const next = within(await screen.findByRole('dialog', { name: 'Yeni gəlir' }));
  expect(next.getByRole('textbox', { name: /^Qeyd/ })).toHaveValue(
    'Tara satışı — 1 Plastik yeşik (TA-036)',
  );
});

test('G-4 (owner Q3): Menecer writes tara without finance: no money toggle, the receipt alone', async () => {
  const { user } = await openTara('menecer@shoomla.az');
  let form = await openForm(user, 'alis');
  await setQty(user, form, '1');
  expect(form.queryByRole('switch')).toBeNull();
  expect(amount(form)).toBeNull();
  form = within(screen.getByRole('dialog', { name: 'Tara qəbzi' }));
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'satis');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(form.getByTestId('tara-value')).toBeVisible());
  expect(form.queryByRole('switch')).toBeNull();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(screen.queryByText(/Məsrəf formu açıldı/)).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  await waitFor(() => expect(form.getByTestId('tara-value')).toBeVisible());
  expect(form.queryByRole('switch')).toBeNull();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-036 yazıldı')).toBeVisible();
  // the backend refuses a money record from a role without finance write
  await expect(
    taraApi.createMove({
      farmId: 'f1',
      kind: 'alis',
      typeId: 'tt-f1-box',
      qtyMilli: 1000,
      from: null,
      to: 'f:f1',
      depositQepik: null,
      date: todayIso(),
      note: '',
      money: {
        amountQepik: 300,
        partyId: null,
        payment: 'OWED',
        dueDate: null,
        assignedById: 'emp-f1-1',
        paidById: null,
      },
    }),
  ).rejects.toMatchObject({ status: 403 });
});

test('G-6: the Nağd / Nisyə segment has no extra top margin (P:6257)', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'alis');
  expect(form.getByRole('button', { name: 'Nağd' }).parentElement).not.toHaveClass('mt-3');
});
