import { cleanup, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { writeMove } from '@/mocks/fuel';
import { formatMoney } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// AV3 (docs/inventory/drafts/av3-finance-records-maya.md): audit M-12, M-14, M-15, M-20, M-22, M-23, Y-11, Y-12. Mock
// seed, Quba Bağı (f1): expense MS-001, sale GS-002 «qismən alınıb», tank tk-f1-main.
const t = i18n.t.bind(i18n);
const startsWith = (prefix: string) => (name: string) => name.startsWith(prefix);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');

/** A Quba expense copied from MS-001 into the farm's Yanacaq category under its own id and number. */
function addFuelExpense(id: string, docNo: string) {
  const base = db.financeEvents.find((item) => item.docNo === 'MS-001')!;
  db.financeEvents.push({ ...base, id, docNo, categoryId: 'fc-f1-fuel', note: null });
}

async function openRecord(docNo: string, tab: 'opex' | 'income' = 'opex') {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.expenses.viewOf', { docNo }) }),
  );
  const box = await screen.findByRole('dialog', { name: startsWith(`${docNo} · `) });
  return { ...view, box, dialog: within(box) };
}

/** The «key → value» rows of the record detail, in order. */
const detailKeys = (box: HTMLElement) =>
  [...box.querySelectorAll('dl dt')].map((cell) => cell.textContent);

test('M-12: a fuel purchase record shows «Təsvir» with the scope text after «Status»; a hand-written Yanacaq record does not', async () => {
  // The pair the fuel purchase writes (`POST /v1/fuel-moves/purchases`): the YN- move and its expense `ev-fuel-{move}`.
  const move = writeMove(db, {
    farmId: 'f1',
    tankId: 'tk-f1-main',
    kind: 'PURCHASE',
    businessDate: '2026-10-01',
    litresMilli: 100_000,
    unitPrice: 180,
    createdByName: 'Elçin Şəfa',
  })!;
  addFuelExpense(`ev-fuel-${move.id}`, 'YN-AV3');
  addFuelExpense('ev-av3-plain', 'YN-AV4');

  const { box, dialog, user } = await openRecord('YN-AV3');
  expect(await dialog.findByText(t('finance.expenseDetail.fuelStockScope'))).toBeVisible();
  const keys = detailKeys(box);
  expect(keys.indexOf(t('finance.expenseDetail.scope'))).toBe(
    keys.indexOf(t('finance.expenseDetail.state')) + 1,
  );
  await user.keyboard('{Escape}');
  cleanup();

  const plain = await openRecord('YN-AV4');
  await plain.dialog.findByText(t('finance.expenseDetail.party'));
  expect(detailKeys(plain.box)).not.toContain(t('finance.expenseDetail.scope'));
});

test('M-14: the record detail head has no close button; the footer «Bağla» stays', async () => {
  const { dialog } = await openRecord('MS-001');
  await dialog.findByText(t('finance.expenseDetail.party'));
  expect(dialog.getAllByRole('button', { name: t('common.actions.close') })).toHaveLength(1);
});

test('M-15: a nisyə sale shows its status, no «Ödənilib» / «QALIQ» lines and no FIFO note', async () => {
  // GS-002 is «alınacaq (nisyə)» in the unit seed («qismən alınıb» on the live mock: the live run checks that state).
  const { box, dialog } = await openRecord('GS-002', 'income');
  expect(
    await dialog.findByText(t('finance.expenseDetail.stateCollect'), {}, { timeout: 5000 }),
  ).toBeVisible();
  const keys = detailKeys(box);
  expect(keys).not.toContain(t('finance.expenseDetail.paid'));
  expect(keys).not.toContain(t('finance.expenseDetail.remaining'));
  expect(dialog.queryByText(t('finance.expenseDetail.fifoNote'))).toBeNull();
});

test('M-20: the transfer «Digər bağ» sub reads «— · qalıq 0 ₼» before a pick', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await user.click(await screen.findByRole('button', { name: t('finance.tabs.cash.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
  const sub = plain(t('finance.cashOp.balanceOf', { farm: '—', amount: formatMoney(0) }));
  expect(
    await drawer.findByText((_, node) => node?.tagName === 'P' && plain(node.textContent) === sub),
  ).toBeVisible();
});

test('M-22: the movement detail «Bağla» is 13.5px with 9px 18px padding', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await user.click(await screen.findByRole('button', { name: /· KS-006$/ }));
  const dialog = within(await screen.findByRole('dialog'));
  const close = dialog.getAllByRole('button', { name: t('common.actions.close') }).at(-1);
  expect(close).toHaveClass('px-[18px]', 'py-[9px]', 'text-[13.5px]');
});

test('M-23: the payment and the void cards keep 22px at the sides below 960 px', async () => {
  signInAs('sahib@shoomla.az');
  const cash = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await cash.user.click(
    await screen.findByRole('button', { name: startsWith(t('finance.balances.payableExternal')) }),
  );
  const pay = t('finance.payment.titleOut', { party: 'AgroKimya MMC' });
  await cash.user.click(await screen.findByRole('button', { name: pay }));
  expect(await screen.findByRole('dialog', { name: pay })).toHaveClass('max-lg:px-[22px]');
  cleanup();

  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-002' }) }),
  );
  expect(await screen.findByRole('dialog', { name: t('finance.voidPayment.title') })).toHaveClass(
    'max-lg:px-[22px]',
  );
});

test('Y-11 / Y-12: «Sezonları idarə et» is 11.5px / 700 with 7px 11px; the Xərc-izahat filters read text-ink', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const seasons = await screen.findByRole('link', { name: t('finance.maya.manageSeasons') });
  expect(seasons).toHaveClass('px-[11px]', 'text-[11.5px]', 'font-bold');
  // The icon: 14px, #16a34a (av3-proto-maya.txt).
  expect(seasons.querySelector('svg')).toHaveClass('size-3.5', 'text-brand-600');
  const controls = [
    await screen.findByRole('combobox', { name: t('finance.maya.explain.allTypes') }),
    screen.getByRole('combobox', { name: t('finance.maya.explain.season') }),
    screen.getByRole('combobox', { name: startsWith('Kvartal: hamısı') }),
    screen.getByRole('combobox', { name: t('finance.maya.explain.allVarieties') }),
    screen.getByRole('textbox', { name: t('finance.maya.explain.search') }),
  ];
  for (const control of controls) {
    expect(control).toHaveClass('text-ink');
    expect(control).not.toHaveClass('text-ink-2');
  }
});
