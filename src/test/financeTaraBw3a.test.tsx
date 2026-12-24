import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { financeApi } from '@/features/finance/api/financeApi';
import { taraApi } from '@/features/materials/api/taraApi';
import { db } from '@/mocks/db';
import { nextFinanceDocNo } from '@/mocks/financeDocNo';
import { taraCalc } from '@/mocks/tara';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { BASE_TERMS } from './terms';
import { explainRecords } from './mayaRecords';

// Group BW, slice BW3a (docs/inventory/drafts/bw3-tara.md T-1 .. T-18; owner Q453 b, Z-07 b, Q464 a, Q465 a, Q466 a):
// tara that leaves with a sale writes no automatic «Qablaşdırma» expense, the tara receipt satış opens no Məsrəf form,
// the «Qablaşdırma» category and hand-written expenses stay. Seed on Quba Bağı: Plastik yeşik 3 ₼, Taxta palet 15 ₼,
// Bim 1 ₼; TA-006 a satış receipt; MS-002 a hand-written «Qablaşdırma» expense.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
const RESIDUAL =
  'Qalıq dəyəri amortizasiya ilə mayaya düşür — ayrıca xərc yazılmır, kassaya toxunmur.';
const HELP =
  '«Qayıdır» → adi göndərmə (geri gözlənilir). «Qayıtmır» (export yeşiyi) → tara satışla gedir; qalıq dəyəri amortizasiya ilə mayaya düşür, xərc qeydi yazılmır, kassaya toxunmur.';
const ALIS_MONEY =
  'Pul qeydi yazılsın — SƏRMAYƏ. Dəyəri hər ay amortizasiya ilə mayaya düşür; qırılan / əskik taranın qalığı Ziyana.';
const INCOME = (amount: string) =>
  `Tara ayrıca SATILIB — dəyərini gəlir kimi yaz (${amount}). Saxlayanda Gəlir formu açılacaq (Xidmət/Digər).`;
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const expenses = () => db.financeEvents.filter((item) => item.kind === 'EXPENSE').length;

// ---- the sale tara block (Gəlir › Satış) ----

async function openDrawer() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), query);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  const counts = () =>
    drawer.queryAllByRole('spinbutton', { name: t('finance.incomeForm.taraQty') });
  const types = () => drawer.queryAllByRole('combobox', { name: t('finance.incomeForm.taraType') });
  const save = () => drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  const taraOn = () =>
    view.user.click(drawer.getByRole('switch', { name: t('finance.incomeForm.tara') }));
  const noReturn = (index = 0) =>
    view.user.click(
      drawer.getAllByRole('button', { name: t('finance.incomeForm.taraNoReturn') })[index]!,
    );
  /** Fuji 10 kq × 2 ₼, Bakı Marketləri, cash with a receiver. */
  const fillSale = async () => {
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
    await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await waitFor(() => expect(save()).toBeEnabled());
  };
  return { ...view, drawer, counts, types, save, taraOn, noReturn, fillSale };
}
const setCount = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 600));

test('T-1: «Qayıtmır» with a count on a priced type names no «Qablaşdırma» and no figure', async () => {
  const { drawer, counts, taraOn, noReturn } = await openDrawer();
  await taraOn();
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(RESIDUAL)).toBeVisible();
  expect(drawer.queryByText(/Dəyəri mayaya yazılacaq/)).toBeNull();
  expect(drawer.queryByText(/9\s₼/)).toBeNull();
});

test('T-2: «Qayıtmır» with the count empty or 0 shows no line', async () => {
  const { drawer, counts, taraOn, noReturn } = await openDrawer();
  await taraOn();
  await noReturn();
  await settle();
  expect(drawer.queryByText(RESIDUAL)).toBeNull();
  expect(drawer.queryByText(t('finance.incomeForm.taraNoPrice'))).toBeNull();
  setCount(counts()[0]!, '0');
  await settle();
  expect(drawer.queryByText(RESIDUAL)).toBeNull();
});

test('T-3: «Qayıtmır» on a type without a price keeps the no-price line', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f1-bim' ? { ...type, price: null } : type,
  );
  const { user, drawer, counts, types, taraOn, noReturn } = await openDrawer();
  await taraOn();
  await noReturn();
  await user.selectOptions(types()[0]!, 'Bim');
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(t('finance.incomeForm.taraNoPrice'))).toBeVisible();
  expect(drawer.queryByText(RESIDUAL)).toBeNull();
});

test('T-4: the help under the block says no expense record is written (no «avto Məsrəf»)', async () => {
  const { drawer, taraOn, user } = await openDrawer();
  await taraOn();
  // LT5 (owner 2026-12-20): the help sits in the «i» beside the tara switch.
  const tara = drawer.getByRole('switch', { name: t('finance.incomeForm.tara') });
  await user.click(within(tara.parentElement!).getByRole('button', { name: t('common.explain') }));
  expect(await screen.findByText(HELP)).toBeInTheDocument();
  expect(screen.queryByText(/avto Məsrəf/)).toBeNull();
});

test('T-5, T-8: one save on a double click: TA gonder + TA satis, no «Qablaşdırma» expense', async () => {
  const posts = recordRequests('POST', /\/v1\/finance\/sales$/);
  const { user, drawer, counts, types, save, taraOn, noReturn, fillSale } = await openDrawer();
  const moves = db.taraMoves.length;
  const before = expenses();
  await fillSale();
  await taraOn();
  setCount(counts()[0]!, '2');
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraAdd') }));
  await user.selectOptions(types()[1]!, 'Taxta palet');
  setCount(counts()[1]!, '1');
  await noReturn(1);
  await waitFor(() => expect(save()).toBeEnabled());
  await slowDoubleClick(save());
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  expect(posts).toHaveLength(1);
  expect(db.taraMoves.slice(moves)).toMatchObject([
    { kind: 'gonder', typeId: 'tt-f1-box', qtyMilli: 2000, note: 'Satış yükü ilə — GS-007' },
    {
      kind: 'satis',
      typeId: 'tt-f1-pallet',
      qtyMilli: 1000,
      note: 'Satış yükü ilə — GS-007 · qayıtmır',
    },
  ]);
  expect(expenses()).toBe(before);
  expect(db.financeEvents.some((item) => (item.note ?? '').startsWith('Export tarası'))).toBe(
    false,
  );
});

// Owner Q628 a (FINAL OD-g-2; docs/inventory/drafts/ff-frontend-fixes.md Q628): the sale and its tara are one document.
test('Q628 a: voiding a sale with tara lines takes its TA- moves back; the farm balance is as before', async () => {
  const { counts, save, taraOn, fillSale } = await openDrawer();
  const moves = db.taraMoves.length;
  const box = () => taraApi.balances('f1', 'tt-f1-box');
  const before = await box();
  await fillSale();
  await taraOn();
  setCount(counts()[0]!, '2');
  await waitFor(() => expect(save()).toBeEnabled());
  fireEvent.click(save());
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  expect(db.taraMoves).toHaveLength(moves + 1);
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-007')!;
  await financeApi.cancelEvent(sale.id, { farmId: 'f1', reason: 'səhv satış' });
  expect(db.taraMoves).toHaveLength(moves);
  expect(await box()).toEqual(before);
});

test('Q628 a: a void whose take-back would leave the customer below zero is refused (tara «mənfi yazı BLOK»)', async () => {
  const { counts, save, taraOn, fillSale } = await openDrawer();
  await fillSale();
  await taraOn();
  setCount(counts()[0]!, '2');
  await waitFor(() => expect(save()).toBeEnabled());
  fireEvent.click(save());
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  // The customer gives every box back afterwards (35 held + the sale's 2).
  const BAKI = 'p:Bakı Marketləri ASC' as const;
  const held = taraCalc(db.taraMoves, db.taraTypes).balanceOf(BAKI, 'tt-f1-box');
  db.taraMoves = [
    ...db.taraMoves,
    {
      ...db.taraMoves.at(-1)!,
      id: 'TA-099',
      kind: 'qayit',
      qtyMilli: held,
      from: BAKI,
      to: 'f:f1',
      note: '',
      saleId: undefined,
    },
  ];
  const moves = db.taraMoves.length;
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-007')!;
  await expect(
    financeApi.cancelEvent(sale.id, { farmId: 'f1', reason: 'səhv satış' }),
  ).rejects.toMatchObject({ status: 409, code: 'STOCK_INSUFFICIENT' });
  expect(db.taraMoves).toHaveLength(moves);
  expect(db.financeEvents.find((item) => item.id === sale.id)?.status).not.toBe('VOID');
});

test('T-6, T-7: after a sale with non-returning tara the maya and the load card carry no tara expense', async () => {
  const { user, counts, types, save, taraOn, noReturn, fillSale } = await openDrawer();
  const none = { parcelId: '', varietyId: '', type: '' as const, q: '', categoryId: '' };
  const mayaBefore = await explainRecords('f1', none);
  await fillSale();
  await taraOn();
  await user.selectOptions(types()[0]!, 'Taxta palet');
  setCount(counts()[0]!, '1');
  await noReturn();
  await waitFor(() => expect(save()).toBeEnabled());
  await user.click(save());
  expect(await screen.findByText('GS-007 — gəlir qeyd olundu')).toBeVisible();
  const mayaAfter = await explainRecords('f1', none);
  expect(mayaAfter.amount).toBe(mayaBefore.amount);
  expect(mayaAfter.recordCount).toBe(mayaBefore.recordCount);
  const sale = db.financeEvents.find((item) => item.docNo === 'GS-007')!;
  const card = await financeApi.shipmentCard(sale.id, 'f1');
  expect(card.lines.map((line) => line.kind)).toEqual(['PRODUCTION']);
});

// ---- the tara receipt form (Materiallar › Tara) ----

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
async function openForm(user: UserEvent, kind: string) {
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
  await form.findByTestId('tara-balance');
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), kind);
  return form;
}
type Form = Awaited<ReturnType<typeof openForm>>;
const saveReceipt = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });
async function setQty(user: UserEvent, form: Form, value: string) {
  const box = form.getByRole('spinbutton', { name: /^Say/ });
  await user.clear(box);
  await user.type(box, value);
}
async function pick(user: UserEvent, form: Form, label: RegExp, option: string) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
const named = (text: string) => (name: string) => plain(name) === text;

test('T-10: satış with a value: no maya toggle; the save writes TA-035 alone and stays in Materiallar', async () => {
  const { user, router } = await openTara();
  const form = await openForm(user, 'satis');
  await setQty(user, form, '1');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(form.getByTestId('tara-value')).toBeVisible());
  expect(form.queryByRole('switch')).toBeNull();
  const before = expenses();
  await waitFor(() => expect(saveReceipt(form)).toBeEnabled());
  await user.click(saveReceipt(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({ kind: 'satis' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(router.state.location.pathname).toBe(MODULE_PATHS.materials);
  expect(screen.queryByRole('dialog', { name: 'Yeni məsrəf' })).toBeNull();
  expect(expenses()).toBe(before);
});

test('T-12: qaldı toggle off → satış (no toggle) → qaldı keeps it off', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await setQty(user, form, '1');
  const income = await form.findByRole('switch', { name: named(INCOME('3 ₼')) });
  await user.click(income);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'satis');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(form.getByTestId('tara-value')).toBeVisible());
  expect(form.queryByRole('switch')).toBeNull();
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qaldi');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  expect(await form.findByRole('switch', { name: named(INCOME('3 ₼')) })).not.toBeChecked();
});

test('T-13: the satış receipt TA-006 keeps its catalogue value and has no «Pul qeydi» row', async () => {
  const { user } = await openTara();
  const card = within(
    (await screen.findAllByRole('table')).find((table) =>
      within(table)
        .queryAllByRole('row')
        .some((row) => row.textContent.startsWith('TA-006')),
    )!,
  );
  await user.click(
    (await card.findAllByRole('row')).find((row) => row.textContent.startsWith('TA-006'))!,
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-006' }));
  expect(await dialog.findByText(t('materials.tara.receipt.value'))).toBeVisible();
  expect(dialog.queryByText(t('materials.tara.receipt.money'))).toBeNull();
  expect(dialog.queryByText(/Mayaya yazılıb/)).toBeNull();
  expect((await taraApi.receipt('TA-006', 'f1')).moneyRecord).toBeNull();
});

test('T-18: the alış money toggle text follows Z-07 b (depreciation into maya)', async () => {
  const { user } = await openTara();
  const form = await openForm(user, 'alis');
  expect(await form.findByRole('switch', { name: named(ALIS_MONEY) })).toBeChecked();
  expect(form.queryByText(/mayaya düşmür/)).toBeNull();
});

// ---- Məsrəf ----

test('T-15: MS-002 is a hand-written «Qablaşdırma» expense: its void closes with no «Say balansı köhnə qaldı»', async () => {
  const record = db.financeEvents.find((item) => item.docNo === 'MS-002')!;
  expect(record.categoryId).toBe('fc-f1-packaging');
  expect(record.note ?? '').not.toMatch(/\(TA-\d+\)/);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-002' }) }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  expect(await screen.findByText(t('finance.voidExpense.done', { docNo: 'MS-002' }))).toBeVisible();
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: t('finance.voidPayment.title') })).toBeNull(),
  );
  expect(screen.queryByRole('dialog', { name: 'Say balansı köhnə qaldı' })).toBeNull();
});

test.each(['sahib@shoomla.az', 'muhasib@shoomla.az'])(
  'T-16: %s writes a hand-written «Qablaşdırma» expense like any other',
  async (email) => {
    const posts = recordRequests('POST', /\/v1\/finance\/events$/);
    signInAs(email);
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await user.click(await screen.findByRole('button', { name: t('finance.tabs.opex.action') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
    );
    const category = await drawer.findByRole('combobox', {
      name: (name) => name.startsWith(t('finance.expenseForm.category')),
    });
    await user.click(category);
    await user.click(
      await within(category.parentElement!).findByRole('option', { name: 'Qablaşdırma' }),
    );
    await user.type(
      drawer.getByRole('textbox', {
        name: (name) => name.startsWith(t('finance.expenseForm.amount')),
      }),
      '50',
    );
    for (const [label, person] of [
      [t('finance.cashOp.assignedBy'), 'Elşən Quliyev'],
      [t('finance.payment.paidBy'), 'Rauf Hüseynov'],
    ] as const) {
      const box = drawer.getByRole('combobox', { name: new RegExp(label) });
      await user.click(box);
      await user.click(await within(box.parentElement!).findByRole('option', { name: person }));
    }
    const save = drawer.getByRole('button', { name: t('finance.expenseForm.save') });
    const docNo = nextFinanceDocNo('MS');
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('finance.expenseForm.saved', { docNo }))).toBeVisible();
    expect(posts).toHaveLength(1);
    expect(db.financeEvents.find((item) => item.docNo === docNo)).toMatchObject({
      kind: 'EXPENSE',
      categoryId: 'fc-f1-packaging',
      amount: 5000,
    });
  },
);

test('T-17: an old history entry carrying `taraExpense` state opens Məsrəf with no drawer', async () => {
  signInAs('sahib@shoomla.az');
  const { router } = renderApp('/registry/units');
  await act(() =>
    router.navigate(`${MODULE_PATHS.finance}?tab=opex`, {
      state: {
        taraExpense: {
          farmId: 'f1',
          date: '2026-11-19',
          categoryId: 'fc-f1-packaging',
          party: null,
          amount: 300,
          note: 'Export tarası — 1 Plastik yeşik (TA-035)',
        },
      },
    }),
  );
  expect(
    await screen.findByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-002' }) }),
  ).toBeVisible();
  await settle();
  expect(screen.queryByRole('dialog', { name: t('finance.expenseForm.title') })).toBeNull();
});
