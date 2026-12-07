// Slice OB7 finance dialogs (docs/inventory/drafts/ob7-finance-a.md, owner Q717 a, Q720 a, Q722 a): Kassa sayımı,
// the record detail (its date and party fixes), Açılış qalığı, Ödəniş, Dövr kilidi and Əmək haqqı close on Escape, an
// outside click, × and the footer close; a changed form asks first; a prefilled one closes untouched; nothing closes
// while a request runs (the save rows: financeRequestButtons.test.tsx RB-33, RB-42, RB-43, RB-48, financeOpening I-21).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);

// The finance mocks read today from the clock (as finance.test.tsx).
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
});
const held: (() => void)[] = [];
afterEach(async () => {
  held.splice(0).forEach((release) => release());
  await new Promise((resolve) => setTimeout(resolve, 100));
  vi.useRealTimers();
});

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });
type User = ReturnType<typeof renderApp>['user'];
type Name = string | RegExp;

const formOf = (name: Name) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: Name) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());

/**
 * Clean Escape closes at once; reopened, a change asks on Escape, «Formaya qayıt» keeps it, the footer close asks,
 * «Bəli, bağla» closes. `change` makes the change and returns a check that it is still there.
 */
async function closeRule(
  user: User,
  openIt: () => Promise<HTMLElement>,
  name: Name,
  change: (dialog: HTMLElement) => Promise<() => void>,
  footer: string,
) {
  await openIt();
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
  const dialog = await openIt();
  const kept = await change(dialog);
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: BACK }));
  await waitFor(() => expect(ask()).toBeNull());
  expect(formOf(name)).toBe(dialog);
  kept();
  await user.click(within(dialog).getAllByRole('button', { name: footer }).at(-1)!);
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: YES }));
  await gone(name);
}
const typeInto =
  (user: User, field: (dialog: HTMLElement) => HTMLElement, text: string) =>
  async (dialog: HTMLElement) => {
    const input = field(dialog);
    await user.type(input, text);
    return () => expect(input).toHaveValue(text);
  };

function openTab(tab: string) {
  signInAs('sahib@shoomla.az');
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}

test('OB7-M1: Kassa sayımı follows the close rule', async () => {
  const { user } = openTab('cash');
  const name = t('finance.count.title', { farm: 'Quba Bağı' });
  const openIt = async () => {
    await user.click(await screen.findByRole('button', { name: t('finance.cash.count') }));
    return screen.findByRole('dialog', { name });
  };
  await closeRule(
    user,
    openIt,
    name,
    typeInto(
      user,
      (dialog) => within(dialog).getByRole('textbox', { name: /^Sayılan məbləğ/ }),
      '100',
    ),
    t('finance.count.dismiss'),
  );
});

describe('OB7-M2 record detail (date and party fixes)', () => {
  const NAME = /^MS-002 · /;
  async function openOpex() {
    const view = openTab('opex');
    await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
    await view.user.type(
      screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
      'MS-002',
    );
    const openIt = async () => {
      await view.user.click(
        (
          await screen.findAllByRole('button', {
            name: t('finance.expenses.viewOf', { docNo: 'MS-002' }),
          })
        )[0]!,
      );
      const dialog = await screen.findByRole('dialog', { name: NAME });
      await within(dialog).findByText(t('finance.expenseDetail.party'));
      return dialog;
    };
    return { ...view, openIt };
  }
  const dateOf = (dialog: HTMLElement) =>
    within(dialog).getByLabelText(t('finance.expenseDetail.editTitle'));

  test('OB7-M2a: a changed date asks; «Bağla» goes through the same ask', async () => {
    const { user, openIt } = await openOpex();
    await closeRule(
      user,
      openIt,
      NAME,
      (dialog) => {
        const input = dateOf(dialog);
        fireEvent.change(input, { target: { value: '2026-10-20' } });
        return Promise.resolve(() => expect(input).toHaveValue('2026-10-20'));
      },
      t('common.actions.close'),
    );
  });

  test('OB7-M2b: a date typed back to the stored one closes at once; a running date save keeps the detail', async () => {
    const { user, openIt } = await openOpex();
    let dialog = await openIt();
    const stored = (dateOf(dialog) as HTMLInputElement).value;
    fireEvent.change(dateOf(dialog), { target: { value: '2026-10-20' } });
    fireEvent.change(dateOf(dialog), { target: { value: stored } });
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();
    dialog = await openIt();
    fireEvent.change(dateOf(dialog), { target: { value: '2026-10-20' } });
    held.push(holdRequests('patch', '/v1/finance/events/:id/business-date'));
    const save = within(dialog).getByRole('button', { name: t('finance.expenseDetail.editSave') });
    fireEvent.click(save);
    await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
    await user.keyboard('{Escape}');
    // Checked before the outside click: that click would close an ask as «Formaya qayıt».
    expect(ask()).toBeNull();
    fireEvent.pointerDown(dialog.parentElement!);
    fireEvent.click(dialog.parentElement!);
    expect(dialog).toBeInTheDocument();
    expect(ask()).toBeNull();
  });

  test('OB7-M2c: a picked supplier in «TƏCHİZATÇI YAZ» asks', async () => {
    // A credit purchase without a supplier (bf3TaraCreditParty seedNoParty).
    db.financeEvents = [
      event({
        farmId: 'f1',
        docNo: 'TA-099',
        kind: 'CAPEX',
        categoryId: 'fc-f1-well-water',
        amount: 4_500,
        payment: 'OWED',
        partyId: null,
        note: 'Tara alışı — 15 ədəd (TA-099)',
        assignedById: 'emp-f1-1',
      }),
      ...db.financeEvents,
    ];
    const { user } = openTab('capex');
    const name = /^TA-099 · /;
    await user.click(
      (
        await screen.findAllByRole('button', {
          name: t('finance.expenses.viewOf', { docNo: 'TA-099' }),
        })
      )[0]!,
    );
    const dialog = await screen.findByRole('dialog', { name });
    const picker = await within(dialog).findByRole('combobox', {
      name: new RegExp(t('finance.expenseDetail.partyFix.label')),
    });
    await user.click(picker);
    await user.click(
      await within(picker.parentElement!).findByRole('option', { name: 'Box Pak MMC' }),
    );
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: YES }));
    await gone(name);
  });
});

test('OB7-M3: Açılış qalığı follows the close rule; × asks too', async () => {
  const { user } = openTab('cash');
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  const name = t('finance.opening.title', { farm: 'Quba Bağı' });
  const openIt = async () => {
    await user.click(await screen.findByRole('button', { name: t('finance.opening.button') }));
    return screen.findByRole('dialog', { name });
  };
  const amount = (dialog: HTMLElement) =>
    within(dialog).getByLabelText(t('finance.opening.amount'), { exact: false });
  await closeRule(user, openIt, name, typeInto(user, amount, '50'), t('finance.opening.close'));
  const dialog = await openIt();
  await user.type(amount(dialog), '50');
  // The header × is the first «Bağla».
  await user.click(within(dialog).getAllByRole('button', { name: t('common.actions.close') })[0]!);
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
});

test('OB7-M4: Ödəniş from a Məsrəf row opens prefilled (amount refilled by the backend) and closes untouched; a note asks', async () => {
  const { user } = openTab('opex');
  const title = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
  const name = new RegExp(`^${title}`);
  const openIt = async () => {
    await user.click((await screen.findAllByRole('button', { name: title }))[0]!);
    const dialog = await screen.findByRole('dialog', { name });
    // The record's remaining is filled in once the backend answers (`fillPending`).
    await within(dialog).findByText('MS-002');
    return dialog;
  };
  await closeRule(
    user,
    openIt,
    name,
    typeInto(
      user,
      (dialog) =>
        within(dialog).getByRole('textbox', { name: new RegExp(t('finance.payment.note')) }),
      'qeyd',
    ),
    t('finance.payment.dismiss'),
  );
});

test('OB7-M5: Dövr kilidi follows the close rule', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.finance);
  await screen.findByRole('heading', { name: t('shell.nav.finance') });
  const name = t('finance.lockDialog.title');
  const openIt = async () => {
    const strip = within(screen.getByRole('navigation', { name: t('finance.tabsLabel') }));
    await user.click(await strip.findByRole('button', { name: t('finance.lock') }));
    return screen.findByRole('dialog', { name });
  };
  await closeRule(
    user,
    openIt,
    name,
    async (dialog) => {
      const input = await within(dialog).findByLabelText(t('finance.lockDialog.date'));
      fireEvent.change(input, { target: { value: '2026-09-20' } });
      return () => expect(input).toHaveValue('2026-09-20');
    },
    t('finance.lockDialog.close'),
  );
});

test('OB7-M6: Əmək haqqı follows the close rule; a row toggled back is clean', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  const { user } = openTab('opex');
  const openIt = async () => {
    await user.click(
      await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findAllByRole('checkbox');
    return dialog;
  };
  // The title names the month: read it from the open dialog.
  const name = (await openIt()).querySelector('h2')!.textContent;
  await user.keyboard('{Escape}');
  await gone(name);
  await closeRule(
    user,
    openIt,
    name,
    async (dialog) => {
      const box = within(dialog).getAllByRole('checkbox')[1]!;
      const was = (box as HTMLInputElement).checked;
      await user.click(box);
      return () => expect(box).toHaveProperty('checked', !was);
    },
    t('finance.salary.cancel'),
  );
  const dialog = await openIt();
  const box = within(dialog).getAllByRole('checkbox')[1]!;
  await user.click(box);
  await user.click(box);
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
});
