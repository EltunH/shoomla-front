import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';

// S4 request buttons of finance (owner rule 2026-11-09, inventory docs/inventory/drafts/request-buttons.md RB-30..RB-53;
// RB-62 / RB-63 are the IncomeDrawer and StorageLotForm quick adds of the same `useQuickParty`). The flows up to the
// click are the ones of finance.test.tsx.
const t = i18n.t.bind(i18n);

// The finance mocks read today from the clock (as finance.test.tsx).
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
});
// A held answer left by a failed assert is let go and settled before setup.ts resets the mock db (this file's
// afterEach runs first), so it cannot land in the next test's data.
const held: (() => void)[] = [];
afterEach(async () => {
  held.splice(0).forEach((release) => release());
  await new Promise((resolve) => setTimeout(resolve, 100));
  vi.useRealTimers();
});
const hold = (...args: Parameters<typeof holdRequests>) => {
  const release = holdRequests(...args);
  held.push(release);
  return release;
};

type User = ReturnType<typeof renderApp>['user'];
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');
const strip = () => within(screen.getByRole('navigation', { name: t('finance.tabsLabel') }));
const gone = (name: string) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name })).toBeNull());
/** Owner Q717 a (OB7): while the request runs, Escape and an outside click keep the dialog and ask nothing. */
async function keepsWhileBusy(user: User, name?: string) {
  const box = name ? screen.getByRole('dialog', { name }) : screen.getByRole('dialog');
  const ask = () =>
    screen.queryByRole('dialog', { name: 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?' });
  await user.keyboard('{Escape}');
  // Checked before the outside click: that click would close an ask as «Formaya qayıt».
  expect(ask()).toBeNull();
  fireEvent.pointerDown(box.parentElement!);
  fireEvent.click(box.parentElement!);
  expect(box).toBeInTheDocument();
  expect(ask()).toBeNull();
}

async function pick(user: User, combobox: HTMLElement, option: string) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}
/** Pick by typing (the drawers' own `pick` in finance.test.tsx). */
async function typePick(
  user: User,
  scope: Pick<typeof screen, 'getByRole' | 'findByRole'>,
  label: RegExp,
  query: string,
  option: RegExp,
) {
  await user.type(scope.getByRole('combobox', { name: label }), query);
  await user.click(await scope.findByRole('option', { name: option }));
}
/** Two Enters on a busy machine: as `slowDoubleClick`, React does not re-render between them. */
async function slowDoubleEnter(element: Element) {
  let now = Date.now();
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 500));
  try {
    await act(async () => {
      fireEvent.keyDown(element, { key: 'Enter' });
      for (let tick = 0; tick < 5; tick += 1) await Promise.resolve();
      fireEvent.keyDown(element, { key: 'Enter' });
    });
  } finally {
    clock.mockRestore();
  }
}

async function openTab(tab: string, ready: () => Promise<unknown>) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  await ready();
  return view;
}
const openCash = () =>
  openTab('cash', () => screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' })));
const openExpenses = () =>
  openTab('opex', () => screen.findByRole('heading', { name: t('finance.expenses.allGroup') }));
const openCapex = () => openTab('capex', () => screen.findByText(t('finance.capex.title')));
const openWriteOffs = () => openTab('write-offs', () => screen.findAllByText('Quruma'));
async function openDrawer(open: () => Promise<{ user: User }>, action: string, title: string) {
  const view = await open();
  await view.user.click(screen.getByRole('button', { name: action }));
  return { ...view, drawer: within(await screen.findByRole('dialog', { name: title })) };
}
const openCapexDrawer = () =>
  openDrawer(openCapex, t('finance.tabs.capex.action'), t('finance.capexForm.title'));
const openExpenseDrawer = () =>
  openDrawer(openExpenses, t('finance.tabs.opex.action'), t('finance.expenseForm.title'));
const openIncomeDrawer = () =>
  openDrawer(
    () => openTab('income', () => screen.findByText(t('finance.income.summaryTitle'))),
    t('finance.tabs.income.action'),
    t('finance.incomeForm.title'),
  );
const openLotForm = () =>
  openDrawer(
    () =>
      openTab('storage-lots', () =>
        screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
      ),
    t('finance.tabs.storage-lots.action'),
    t('finance.lotForm.title'),
  );

/** A quick add on a party picker (`useQuickParty`): one POST /v1/parties, the picker busy and read-only meanwhile. */
async function quickAdd(
  user: User,
  combobox: HTMLElement,
  row: string,
  name: string,
  cancel = t('common.actions.cancel'),
  title?: string,
) {
  const posts = recordRequests('POST', /\/v1\/parties$/);
  await user.click(combobox);
  await user.type(combobox, name);
  const add = await screen.findByRole('button', { name: row });
  const release = hold('post', '/v1/parties');
  await slowDoubleClick(add);
  expect(combobox).toHaveAttribute('aria-busy', 'true');
  expect(combobox).toBeDisabled();
  // Gate G-4: the drawer's «Ləğv et» waits for the add, so the new party is picked.
  expect(screen.getAllByRole('button', { name: cancel }).at(-1)).toBeDisabled();
  if (title) await keepsWhileBusy(user, title);
  release();
  await waitFor(() => expect(combobox).toHaveValue(name));
  expect(posts).toHaveLength(1);
  expect(db.parties.filter((party) => party.name === name)).toHaveLength(1);
}

describe('S4 request buttons (finance)', () => {
  test('RB-30: «Sərmayəni qeyd et» sends one POST, busy, the drawer cannot be cancelled meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/events$/);
    const { user, drawer } = await openCapexDrawer();
    await user.click(drawer.getByRole('combobox', { name: /^Kateqoriya/ }));
    await typePick(user, drawer, /^Kateqoriya/, 'Tikili', /^Tikili \(anbar, hasar…\)$/);
    await typePick(user, drawer, /^Obyekt/, 'Alma', /^Alma bağı — Kvartal: hamısı/);
    await user.type(drawer.getByRole('textbox', { name: /^Məbləğ/ }), '1500');
    await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.OWED') }));
    await typePick(user, drawer, /^Tapşırıq verən/, 'Elşən', /^Elşən Quliyev$/);
    await typePick(user, drawer, /^Tərəf/, 'Box', /^Box Pak MMC$/);
    const save = drawer.getByRole('button', { name: t('finance.capexForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/finance/events');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(drawer.getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.capexForm.title'));
    release();
    await gone(t('finance.capexForm.title'));
    expect(posts).toHaveLength(1);
  }, 30_000);

  test('RB-31: the quick supplier row of the Sərmayə drawer adds one supplier; the picker is busy meanwhile', async () => {
    const { user, drawer } = await openCapexDrawer();
    await quickAdd(
      user,
      drawer.getByRole('combobox', { name: /^Tərəf/ }),
      t('finance.expenseForm.quickParty', { name: 'Kənd Təchizat' }),
      'Kənd Təchizat',
      undefined,
      t('finance.capexForm.title'),
    );
  }, 20_000);

  test('RB-32: the quick supplier row of the Məsrəf drawer adds one supplier; the picker is busy meanwhile', async () => {
    const { user, drawer } = await openExpenseDrawer();
    await quickAdd(
      user,
      drawer.getByRole('combobox', {
        name: (name) => name.startsWith(t('finance.expenseForm.party')),
      }),
      t('finance.expenseForm.quickParty', { name: 'Kənd Təchizat' }),
      'Kənd Təchizat',
      undefined,
      t('finance.expenseForm.title'),
    );
  }, 20_000);

  test('RB-62: the quick customer row of the Gəlir drawer adds one customer; the picker is busy meanwhile', async () => {
    const { user, drawer } = await openIncomeDrawer();
    await quickAdd(
      user,
      drawer.getByRole('combobox', { name: /^Müştəri/ }),
      t('finance.incomeForm.quickCustomer', { name: 'Yeni Alıcı' }),
      'Yeni Alıcı',
      undefined,
      t('finance.incomeForm.title'),
    );
  }, 20_000);

  test('RB-63: the quick seller row of a purchase lot adds one supplier; the picker is busy meanwhile', async () => {
    const { user, drawer } = await openLotForm();
    await user.click(drawer.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
    await quickAdd(
      user,
      await drawer.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.seller')}`) }),
      t('finance.expenseForm.quickParty', { name: 'Kənd Təchizat' }),
      'Kənd Təchizat',
      t('finance.lotForm.cancel'),
    );
  }, 20_000);

  test('RB-33: «Sayımı qeyd et» sends one POST, busy, the dialog cannot be dismissed meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/cash-counts$/);
    const { user } = await openCash();
    await user.click(screen.getByRole('button', { name: t('finance.cash.count') }));
    const title = t('finance.count.title', { farm: 'Quba Bağı' });
    const dialog = within(await screen.findByRole('dialog', { name: title }));
    await dialog.findByText(money(1_250_000));
    await user.type(dialog.getByRole('textbox', { name: /^Sayılan məbləğ/ }), '12 500');
    const confirm = dialog.getByRole('button', { name: t('finance.count.confirm') });
    await waitFor(() => expect(confirm).toBeEnabled());
    const release = hold('post', '/v1/cash-counts');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.count.dismiss') })).toBeDisabled();
    await keepsWhileBusy(user, title);
    release();
    await gone(title);
    expect(posts).toHaveLength(1);
  });

  test('RB-34: the initial capital «Saxla» sends one PUT, busy, «Ləğv» locked meanwhile', async () => {
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const { user } = await openCapex();
    await user.click(await screen.findByRole('button', { name: t('finance.capex.initialEdit') }));
    await user.type(screen.getByRole('textbox', { name: t('finance.capex.initial') }), '2000');
    const save = screen.getByRole('button', { name: t('finance.capex.initialSave') });
    const release = hold('put', '/v1/farm-settings/initial-investment');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: t('finance.capex.initialCancel') })).toBeDisabled();
    release();
    expect(await screen.findByText(t('finance.capex.initialSaved'))).toBeVisible();
    expect(puts).toHaveLength(1);
  });

  test('RB-35: two Enters in the initial capital field send one PUT', async () => {
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const { user } = await openCapex();
    await user.click(await screen.findByRole('button', { name: t('finance.capex.initialEdit') }));
    const input = screen.getByRole('textbox', { name: t('finance.capex.initial') });
    await user.type(input, '2000');
    const release = hold('put', '/v1/farm-settings/initial-investment');
    await slowDoubleEnter(input);
    expect(screen.getByRole('button', { name: t('finance.capex.initialSave') })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    release();
    expect(await screen.findByText(t('finance.capex.initialSaved'))).toBeVisible();
    expect(puts).toHaveLength(1);
  });

  test('RB-36: the clear confirm «Sil» sends one PUT, busy meanwhile', async () => {
    db.initialCapital.set('f1', 500_000);
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/initial-investment$/);
    const { user } = await openCapex();
    await user.click(await screen.findByRole('button', { name: t('finance.capex.initialEdit') }));
    await user.clear(screen.getByRole('textbox', { name: t('finance.capex.initial') }));
    await user.click(screen.getByRole('button', { name: t('finance.capex.initialSave') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.capex.clearTitle') }),
    );
    const confirm = dialog.getByRole('button', { name: t('finance.capex.clearConfirm') });
    const release = hold('put', '/v1/farm-settings/initial-investment');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    release();
    expect(await screen.findByText(t('finance.capex.initialSaved'))).toBeVisible();
    expect(puts).toHaveLength(1);
  });

  test('RB-37: «Əməliyyatı qeyd et» sends one POST, busy, the drawer cannot be cancelled meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/cash-operations$/);
    const { user, drawer } = await openDrawer(
      openCash,
      t('finance.tabs.cash.action'),
      t('finance.cashOp.title'),
    );
    await user.selectOptions(drawer.getByLabelText(t('finance.cashOp.otherFarm')), 'f2');
    await user.type(
      drawer.getByRole('textbox', { name: (name) => name.startsWith(t('finance.payment.amount')) }),
      '400',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
      'Elşən Quliyev',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
      // BW8j1: a transfer's sender is a system user of the sending farm's cash list (BE `userOnly`, P selKsO).
      'Elçin Şəfa (siz)',
    );
    const save = drawer.getByRole('button', { name: t('finance.cashOp.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/cash-operations');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(drawer.getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.cashOp.title'));
    release();
    await gone(t('finance.cashOp.title'));
    expect(posts).toHaveLength(1);
  }, 20_000);

  test('RB-38: «Məsrəfi qeyd et» sends one POST, busy, the drawer cannot be cancelled meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/events$/);
    const { user, drawer } = await openExpenseDrawer();
    await drawer.findByText(
      t('finance.cashOp.kassaOf', { farm: 'Quba Bağı', amount: money(1_250_000) }),
    );
    await user.type(
      drawer.getByRole('textbox', {
        name: (name) => name.startsWith(t('finance.expenseForm.amount')),
      }),
      '150,5',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.cashOp.assignedBy')) }),
      'Elşən Quliyev',
    );
    await pick(
      user,
      drawer.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
      'Rauf Hüseynov',
    );
    const save = drawer.getByRole('button', { name: t('finance.expenseForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/finance/events');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(drawer.getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.expenseForm.title'));
    release();
    await gone(t('finance.expenseForm.title'));
    expect(posts).toHaveLength(1);
  }, 20_000);

  test('RB-39: «Gəliri qeyd et» sends one POST, busy, the drawer cannot be cancelled meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/sales$/);
    const { user, drawer } = await openIncomeDrawer();
    await typePick(user, drawer, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '100');
    await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1,5');
    await drawer.findByText(money(15_000));
    await typePick(user, drawer, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await typePick(user, drawer, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/finance/sales');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(drawer.getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.incomeForm.title'));
    release();
    await gone(t('finance.incomeForm.title'));
    expect(posts).toHaveLength(1);
  }, 30_000);

  const openForecast = async () => {
    const view = await openTab('cost-price', () =>
      screen.findByRole('button', { name: t('finance.maya.forecast') }),
    );
    await view.user.click(screen.getByRole('button', { name: t('finance.maya.forecast') }));
    const parcel = 'Alma bağı · Kvartal 1';
    const tons = screen.getByRole('textbox', { name: t('finance.maya.fc.tons', { parcel }) });
    return { ...view, tons };
  };

  test('RB-40: the forecast «Saxla» sends one PUT, busy meanwhile', async () => {
    const puts = recordRequests('PUT', /\/v1\/finance\/maya\/forecast$/);
    const { user, tons } = await openForecast();
    await user.type(tons, '10');
    const save = screen.getByRole('button', { name: t('finance.maya.fc.save') });
    const release = hold('put', '/v1/finance/maya/forecast');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    release();
    expect(await screen.findByText(t('finance.maya.fc.saved'))).toBeVisible();
    expect(puts).toHaveLength(1);
  });

  test('RB-41: the forecast clear confirm «Sil» sends one PUT, busy meanwhile', async () => {
    const puts = recordRequests('PUT', /\/v1\/finance\/maya\/forecast$/);
    const { user, tons } = await openForecast();
    await user.type(tons, '10');
    await user.click(screen.getByRole('button', { name: t('finance.maya.fc.save') }));
    await screen.findByRole('button', { name: 'Proqnoz · 1' });
    await user.clear(tons);
    await user.click(screen.getByRole('button', { name: t('finance.maya.fc.save') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.maya.fc.clearTitle') }),
    );
    const confirm = dialog.getByRole('button', { name: t('finance.maya.fc.clearConfirm') });
    const release = hold('put', '/v1/finance/maya/forecast');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    release();
    await screen.findByRole('button', { name: t('finance.maya.forecast') });
    expect(puts).toHaveLength(2);
  });

  test('RB-42: «Ödənişi qeyd et» sends one POST, busy, the dialog cannot be dismissed meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/payments$/);
    const { user } = await openCash();
    await user.click(
      await screen.findByRole('button', {
        name: new RegExp(`^${t('finance.balances.payableExternal')}`),
      }),
    );
    const title = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
    await user.click(await screen.findByRole('button', { name: title }));
    const dialog = within(await screen.findByRole('dialog', { name: title }));
    await dialog.findByText('MS-002');
    await user.click(dialog.getByRole('button', { name: t('finance.payment.breakdown.pick') }));
    await waitFor(() =>
      expect(
        dialog.getByRole('textbox', {
          name: (name) => name.startsWith(t('finance.payment.amount')),
        }),
      ).toHaveValue('1200'),
    );
    await pick(
      user,
      dialog.getByRole('combobox', { name: new RegExp(t('finance.payment.assignedBy')) }),
      'Elşən Quliyev',
    );
    await pick(
      user,
      dialog.getByRole('combobox', { name: new RegExp(t('finance.payment.paidBy')) }),
      'Rauf Hüseynov',
    );
    const save = dialog.getByRole('button', { name: t('finance.payment.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/payments');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.payment.dismiss') })).toBeDisabled();
    await keepsWhileBusy(user, title);
    release();
    await gone(title);
    expect(posts).toHaveLength(1);
  }, 20_000);

  test('RB-43: the period lock «Saxla» sends one PUT, busy, «Bağla» locked meanwhile', async () => {
    const puts = recordRequests('PUT', /\/v1\/farm-settings\/lock-date$/);
    const { user } = await openTab('income', () =>
      screen.findByText(t('finance.income.summaryTitle')),
    );
    await user.click(await strip().findByRole('button', { name: t('finance.lock') }));
    const title = t('finance.lockDialog.title');
    const dialog = within(await screen.findByRole('dialog', { name: title }));
    await user.click(
      dialog.getByRole('button', { name: t('finance.lockDialog.scopeAll', { n: 2 }) }),
    );
    fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), {
      target: { value: '2026-10-29' },
    });
    const save = dialog.getByRole('button', { name: t('finance.lockDialog.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('put', '/v1/farm-settings/lock-date');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(
      dialog.getAllByRole('button', { name: t('finance.lockDialog.close') }).at(-1),
    ).toBeDisabled();
    await keepsWhileBusy(user, title);
    release();
    await gone(title);
    expect(puts).toHaveLength(1);
  });

  test('RB-45: closing a load, the confirm «Təsdiqlə» sends one POST, busy meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/sales\/[^/]+\/close$/);
    signInAs('sahib@shoomla.az');
    // The load's own orchard: closing is a write, «Bütün bağlar» is view only (OQ-2 c, BW7).
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.shipments.openOf', { docNo: 'GS-002' }),
      }),
    );
    const card = within(await screen.findByRole('dialog', { name: /^GS-002 · / }));
    await card.findByText(t('finance.shipments.card.title'));
    await user.click(card.getByRole('button', { name: t('finance.shipments.card.close') }));
    const ask = within(
      await screen.findByRole('dialog', { name: t('finance.shipments.card.closeTitle') }),
    );
    const confirm = ask.getByRole('button', { name: t('finance.shipments.card.confirm') });
    const release = hold('post', '/v1/finance/sales/:id/close');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    release();
    expect(
      await screen.findByText(t('finance.shipments.card.closedToast', { docNo: 'GS-002' })),
    ).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('RB-46: closing a lot, the confirm «Yekunlaşdır» sends one POST, busy meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/storage-lots\/[^/]+\/close$/);
    const { user } = await openTab('storage-lots', () =>
      screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    await user.click(
      screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = within(await screen.findByRole('dialog', { name: /^LT-001 · / }));
    await card.findByText(t('finance.lots.sourceOwn'));
    await user.click(card.getByRole('button', { name: t('finance.lots.close') }));
    const ask = within(await screen.findByRole('dialog', { name: t('finance.lots.closeTitle') }));
    const confirm = ask.getByRole('button', { name: t('finance.lots.close') });
    const release = hold('post', '/v1/finance/storage-lots/:id/close');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    release();
    expect(
      await screen.findByText(t('finance.lots.closedLeft', { docNo: 'LT-001' })),
    ).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('RB-47: «Lotu yarat» sends one POST, busy, the form cannot be dismissed meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/storage-lots$/);
    const { user, drawer: form } = await openLotForm();
    await user.selectOptions(
      await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
      'Alma',
    );
    await pick(
      user,
      form.getByRole('combobox', { name: t('finance.lotForm.lineVariety', { n: 1 }) }),
      'Fuji',
    );
    await user.type(
      form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
      '100',
    );
    await form.findByText(/^sərbəst: /);
    await user.click(form.getByRole('button', { name: t('finance.lotForm.placeExternal') }));
    await user.type(
      form.getByRole('textbox', { name: new RegExp(`^${t('finance.lotForm.externalParty')}`) }),
      'Xaçmaz Soyuducu',
    );
    const save = form.getByRole('button', { name: t('finance.lotForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/finance/storage-lots');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(form.getByRole('button', { name: t('finance.lotForm.cancel') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.lotForm.title'));
    release();
    expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
    expect(posts).toHaveLength(1);
  }, 20_000);

  test('RB-48: the salary «Təsdiqlə» sends one POST, busy, «İmtina» locked meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/salaries\/calculate$/);
    const { user } = await openExpenses();
    // The button waits for its own salaries read, not for the «Bütün məsrəflər» list `openExpenses` waits for.
    await user.click(
      await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const rows = await dialog.findAllByRole('checkbox');
    for (const box of rows.slice(1)) await user.click(box);
    await user.click(dialog.getByRole('button', { name: t('finance.salary.owed') }));
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.salary.earlyReason') }),
      'tez yazılır',
    );
    await user.click(dialog.getByPlaceholderText(t('finance.salary.personSearch')));
    await user.click(await screen.findByRole('option', { name: 'Rauf Hüseynov' }));
    const confirm = dialog.getByRole('button', { name: t('finance.salary.confirm') });
    await waitFor(() => expect(confirm).toBeEnabled());
    const release = hold('post', '/v1/finance/salaries/calculate');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.salary.cancel') })).toBeDisabled();
    await keepsWhileBusy(user);
    release();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(posts).toHaveLength(1);
  }, 20_000);

  test('RB-49: the kassa void «Ləğv et» sends one POST, busy, «İmtina» locked meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/cash-operations\/[^/]+\/cancel$/);
    const withdrawal = db.cashOperations.find((op) => op.op === 'OWNER_WITHDRAWAL')!;
    const { user } = await openCash();
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.voidPayment.buttonOp', { docNo: withdrawal.docNo }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'səhv yazılıb',
    );
    const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
    await waitFor(() => expect(confirm).toBeEnabled());
    const release = hold('post', '/v1/cash-operations/:id/cancel');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.payment.dismiss') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.voidPayment.title'));
    release();
    expect(
      await screen.findByText(t('finance.voidPayment.doneOp', { docNo: withdrawal.docNo })),
    ).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('RB-50: the Məsrəf void «Ləğv et» sends one POST, busy, «İmtina» locked meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/finance\/events\/[^/]+\/cancel$/);
    const { user } = await openExpenses();
    await user.click(
      screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-001' }) }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
      'abc',
    );
    const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
    await waitFor(() => expect(confirm).toBeEnabled());
    const release = hold('post', '/v1/finance/events/:id/cancel');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.payment.dismiss') })).toBeDisabled();
    await keepsWhileBusy(user, t('finance.voidPayment.title'));
    release();
    expect(
      await screen.findByText(t('finance.voidExpense.done', { docNo: 'MS-001' })),
    ).toBeVisible();
    expect(posts).toHaveLength(1);
  });

  test('RB-51: the Ziyan value «Saxla» sends one PUT, busy, «İmtina» locked meanwhile', async () => {
    const puts = recordRequests('PUT', /\/v1\/finance\/write-offs\/[^/]+\/value$/);
    const { user } = await openWriteOffs();
    const tree = screen
      .getAllByRole('button', { name: t('finance.writeOffs.addValue') })
      .find((button) => button.closest('div')?.textContent.includes('Quruma'));
    await user.click(tree!);
    const title = t('finance.writeOffs.valueTitle');
    const dialog = within(await screen.findByRole('dialog', { name: title }));
    await user.type(dialog.getByRole('textbox'), '45,5');
    const save = dialog.getByRole('button', { name: t('finance.writeOffs.save') });
    const release = hold('put', '/v1/finance/write-offs/:id/value');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.writeOffs.dismiss') })).toBeDisabled();
    await keepsWhileBusy(user, title);
    release();
    expect(await screen.findByText(t('finance.writeOffs.valueSaved'))).toBeVisible();
    expect(puts).toHaveLength(1);
  });

  test('RB-52: the Ziyan delete confirm «Sil» sends one cancel, busy meanwhile', async () => {
    // BW8j8: a record by hand is cancelled with a reason (`…/damage-entries/{id}/cancel`); a disposal has no ×.
    const deletes = recordRequests('POST', /\/v1\/finance\/damage-entries\/[^/]+\/cancel$/);
    db.writeOffs.push({
      id: 'wo-rb52',
      farmId: 'f1',
      businessDate: '2026-10-05',
      category: 'PRODUCT',
      parcelId: null,
      description: 'Dolu vurdu',
      quantityMilli: null,
      unit: null,
      value: null,
      reason: 'dolu',
      materialId: null,
      machineId: null,
      createdByName: null,
      createdAt: '2026-10-05T10:00:00.000Z',
    });
    const { user } = await openWriteOffs();
    await user.click(
      screen.getByRole('button', {
        name: t('finance.writeOffs.deleteOf', { object: 'Dolu vurdu' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
      'səhv yazılıb',
    );
    const confirm = dialog.getByRole('button', { name: t('finance.writeOffs.delete') });
    await waitFor(() => expect(confirm).toBeEnabled());
    const release = hold('post', '/v1/finance/damage-entries/:id/cancel');
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    await keepsWhileBusy(user, t('finance.writeOffs.deleteTitle'));
    release();
    expect(await screen.findByText(t('finance.writeOffs.deleted'))).toBeVisible();
    expect(deletes).toHaveLength(1);
  });

  test('RB-53: the Ziyan record «Qeyd et» sends one POST, busy, «İmtina» locked meanwhile', async () => {
    // BW8j8: a record by hand is `POST /v1/finance/damage-entries`.
    const posts = recordRequests('POST', /\/v1\/finance\/damage-entries$/);
    const { user } = await openWriteOffs();
    await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
    const title = t('finance.writeOffForm.title');
    const dialog = within(await screen.findByRole('dialog', { name: title }));
    const parcel = dialog.getByRole('combobox', { name: /^Kvartal/ });
    await user.click(parcel);
    await user.click(
      await within(parcel.parentElement!).findByRole('option', { name: /^Şaftalı bağı · 1-ci/ }),
    );
    await user.type(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ }), '300 kq alma zay');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'dolu');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    const release = hold('post', '/v1/finance/damage-entries');
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(dialog.getByRole('button', { name: t('finance.writeOffForm.dismiss') })).toBeDisabled();
    await keepsWhileBusy(user, title);
    release();
    expect(await screen.findByText(t('finance.writeOffForm.done'))).toBeVisible();
    expect(posts).toHaveLength(1);
  });
});
