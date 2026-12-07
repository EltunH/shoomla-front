// Slice OB7 finance drawers (docs/inventory/drafts/ob7-finance-a.md, owner Q717 a, Q720 a, Q722 a): the Sərmayə,
// Kassa əməliyyatı, Məsrəf and Gəlir drawers close on Escape, an outside click, × and «Ləğv et»; a changed form asks
// first; an open picker list takes the first Escape itself; a tara income dropped by any close says so. The busy rows
// (a save or a quick party add running) are in financeRequestButtons.test.tsx (RB-30 .. RB-39, RB-62).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);

// The finance mocks read today from the clock (as finance.test.tsx).
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });
type User = ReturnType<typeof renderApp>['user'];

const formOf = (name: string) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: string) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());

const TABS = {
  capex: {
    title: () => t('finance.capexForm.title'),
    action: () => t('finance.tabs.capex.action'),
  },
  cash: { title: () => t('finance.cashOp.title'), action: () => t('finance.tabs.cash.action') },
  opex: {
    title: () => t('finance.expenseForm.title'),
    action: () => t('finance.tabs.opex.action'),
  },
  income: {
    title: () => t('finance.incomeForm.title'),
    action: () => t('finance.tabs.income.action'),
  },
};
type Tab = keyof typeof TABS;

async function openTab(tab: Tab) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  await screen.findByRole('button', { name: TABS[tab].action() });
  const openIt = async () => {
    await view.user.click(screen.getByRole('button', { name: TABS[tab].action() }));
    return screen.findByRole('dialog', { name: TABS[tab].title() });
  };
  return { ...view, openIt };
}
const amountOf = (drawer: HTMLElement) =>
  // A sale has no typed amount: its «Miqdar» (RB-39).
  within(drawer).getAllByRole('textbox', { name: /^(Məbləğ|Miqdar)/ })[0]!;

/** Clean Escape closes at once; reopened, a typed amount asks on Escape, «Formaya qayıt» keeps it, × and «Ləğv et» ask, «Bəli, bağla» closes. */
async function closeRule(user: User, openIt: () => Promise<HTMLElement>, name: string) {
  await openIt();
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
  const drawer = await openIt();
  const input = amountOf(drawer);
  await user.type(input, '15');
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: BACK }));
  await waitFor(() => expect(ask()).toBeNull());
  expect(formOf(name)).toBe(drawer);
  expect(input).toHaveValue('15');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.close') }));
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: BACK }));
  await waitFor(() => expect(ask()).toBeNull());
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: YES }));
  await gone(name);
}

describe('OB7 finance drawers', () => {
  test.each(['capex', 'cash', 'opex', 'income'] as const)(
    'OB7-D %s: the drawer follows the close rule',
    async (tab) => {
      const { user, openIt } = await openTab(tab);
      await closeRule(user, openIt, TABS[tab].title());
    },
  );

  test('OB7-D1b: a clean Sərmayə drawer closes on an outside click; a typed one asks', async () => {
    const { user, openIt } = await openTab('capex');
    const name = TABS.capex.title();
    let drawer = await openIt();
    fireEvent.pointerDown(drawer.parentElement!);
    fireEvent.click(drawer.parentElement!);
    await gone(name);
    drawer = await openIt();
    await user.type(amountOf(drawer), '15');
    fireEvent.pointerDown(drawer.parentElement!);
    fireEvent.click(drawer.parentElement!);
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  });

  test('OB7-D3b: Escape in an open picker list of a changed Məsrəf drawer closes the list only', async () => {
    const { user, openIt } = await openTab('opex');
    const drawer = await openIt();
    await user.type(amountOf(drawer), '15');
    const picker = within(drawer).getByRole('combobox', {
      name: new RegExp(t('finance.cashOp.assignedBy')),
    });
    await user.click(picker);
    expect(picker).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(picker).toHaveAttribute('aria-expanded', 'false');
    expect(ask()).toBeNull();
    expect(formOf(TABS.opex.title())).toBe(drawer);
  });
});

describe('OB7 tara income (Gəlir drawer with a pending tara receipt)', () => {
  const DROPPED = 'Tara qəbzi YAZILMADI — gəlir formundan imtina edildi.';
  async function openTaraIncome() {
    signInAs('sahib@shoomla.az');
    const view = renderApp(MODULE_PATHS.materials);
    const { user } = view;
    await user.click(await screen.findByRole('button', { name: 'Tara' }));
    await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    await form.findByTestId('tara-balance');
    await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qaldi');
    const from = form.getByRole('combobox', { name: /^Haradan/ });
    await user.click(from);
    await user.click(
      await within(from.parentElement!).findByRole('option', { name: 'Bakı Marketləri ASC' }),
    );
    const qty = form.getByRole('spinbutton', { name: /^Say/ });
    await user.clear(qty);
    await user.type(qty, '1');
    const save = form.getByRole('button', { name: 'Qəbzi yaz' });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    return { user, drawer: await screen.findByRole('dialog', { name: TABS.income.title() }) };
  }

  test('OB7-D4b: the prefilled tara income untouched closes on Escape (Q722 a) and says the receipt is dropped', async () => {
    const { user } = await openTaraIncome();
    await user.keyboard('{Escape}');
    await gone(TABS.income.title());
    expect(ask()).toBeNull();
    expect(await screen.findByText(DROPPED)).toBeVisible();
  });

  test('OB7-D4c: a changed tara income asks; «Formaya qayıt» drops nothing; «Bəli, bağla» drops it with the notice', async () => {
    const { user, drawer } = await openTaraIncome();
    const note = within(drawer).getByRole('textbox', { name: /^Qeyd/ });
    await user.type(note, ' x');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(screen.queryByText(DROPPED)).toBeNull();
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: YES }));
    await gone(TABS.income.title());
    expect(await screen.findByText(DROPPED)).toBeVisible();
  });
});
