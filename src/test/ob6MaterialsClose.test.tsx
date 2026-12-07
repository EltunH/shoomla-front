// Slice OB6 materials (docs/inventory/drafts/ob6-materials-agronomy.md, owner Q717 a, Q720 a, Q721 a, Q722 a): the
// stock and tara dialogs close on Escape, an outside click, × and the footer cancel; a changed form asks first; a
// prefilled form closes untouched; nothing closes while a request runs; the purchase drawer keeps part of its draft
// (Q721 a) and asks only when a field it does not keep was changed (OB gate G-3, Q729 b).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { keepsOnEveryClose } from './closeAttempts';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const CANCEL = 'İmtina';
const ask = () => screen.queryByRole('dialog', { name: ASK });
const TOPAZ = 'Topaz 100 EC';

type User = ReturnType<typeof renderApp>['user'];

async function openStock() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  return view;
}
async function openTara() {
  const view = await openStock();
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('button', { name: 'Tara növü' });
  return view;
}
const groupOf = (state: 'IN_STOCK' | 'IN_FIELD') =>
  within(
    screen
      .getByRole('heading', { name: t(`materials.stock.states.${state}.label`) })
      .closest('section')!,
  );
/** Opens a dialog of the Topaz row in «Anbarda». */
const rowDialog = (user: User, button: string, title: string) => async () => {
  const row = groupOf('IN_STOCK').getByRole('button', {
    name: new RegExp(`^${TOPAZ}`),
  }).parentElement!;
  await user.click(within(row).getByRole('button', { name: button }));
  return screen.findByRole('dialog', { name: title });
};

/** The form under the ask is aria-hidden: found with `hidden`. */
const formOf = (name: string | RegExp) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: string | RegExp) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());

/** Clean Escape closes at once; reopened, a typed value asks on Escape, «Formaya qayıt» keeps it, the cancel asks, «Bəli, bağla» closes. */
async function closeRule(
  user: User,
  openIt: () => Promise<HTMLElement>,
  name: string | RegExp,
  field: (dialog: HTMLElement) => HTMLElement,
  typed: string,
  cancel = CANCEL,
) {
  await openIt();
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
  const dialog = await openIt();
  const input = field(dialog);
  await user.clear(input);
  await user.type(input, typed);
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: BACK }));
  await waitFor(() => expect(ask()).toBeNull());
  expect(formOf(name)).toBe(dialog);
  expect(input).toHaveValue(input.getAttribute('type') === 'number' ? Number(typed) : typed);
  // The footer cancel: the last button of that name (a list modal also has a × «Bağla»).
  await user.click(within(dialog).getAllByRole('button', { name: cancel }).at(-1)!);
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: YES }));
  await gone(name);
}

/** While the held request runs, every close attempt keeps the dialog and asks nothing. */
async function keepsWhileBusy(user: User, dialog: HTMLElement, save: HTMLElement, cancel = CANCEL) {
  fireEvent.click(save);
  await waitFor(() => expect(within(dialog).getByRole('button', { name: cancel })).toBeDisabled());
  await keepsOnEveryClose(user, dialog, save);
}

describe('StocktakeDialog (OB6-M1)', () => {
  const NAME = t('materials.stocktake.title', { name: TOPAZ });
  const counted = (dialog: HTMLElement) =>
    within(dialog).getByLabelText(new RegExp(`^${t('materials.stocktake.counted')}`));

  test('OB6-M1a: the count form follows the close rule', async () => {
    const { user } = await openStock();
    await closeRule(user, rowDialog(user, t('materials.stock.count'), NAME), NAME, counted, '7');
  });

  test('OB6-M1b: a clean form closes on an outside click; a running save keeps it', async () => {
    const { user } = await openStock();
    const openIt = rowDialog(user, t('materials.stock.count'), NAME);
    let dialog = await openIt();
    fireEvent.pointerDown(dialog.parentElement!);
    fireEvent.click(dialog.parentElement!);
    await gone(NAME);
    const release = holdRequests('post', '/v1/stocktakes');
    dialog = await openIt();
    await user.type(counted(dialog), '7');
    const reason = await within(dialog).findByLabelText(
      new RegExp(`^${t('materials.stocktake.reason')}`),
    );
    await user.type(reason, 'sayım fərqi');
    const save = within(dialog).getByRole('button', { name: t('common.actions.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await keepsWhileBusy(user, dialog, save);
    release();
  });
});

describe('TransferDialog (OB6-M2)', () => {
  const NAME = t('materials.transfer.title', { name: TOPAZ });
  test('OB6-M2: the transfer form follows the close rule', async () => {
    const { user } = await openStock();
    await closeRule(
      user,
      rowDialog(user, t('materials.stock.transfer'), NAME),
      NAME,
      (dialog) =>
        within(dialog).getByLabelText(
          new RegExp(`^${t('materials.transfer.quantity', { unit: '' }).split(' (')[0]!}`),
        ),
      '2',
    );
  });

  test('OB6-M2b: a running transfer keeps it', async () => {
    const release = holdRequests('post', '/v1/stock-transfers');
    const { user } = await openStock();
    const dialog = await rowDialog(user, t('materials.stock.transfer'), NAME)();
    const pick = async (label: string, option: string) => {
      await user.click(within(dialog).getByLabelText(new RegExp(`^${label}`)));
      await user.click(await within(dialog).findByRole('option', { name: option }));
    };
    await user.type(
      within(dialog).getByLabelText(
        new RegExp(`^${t('materials.transfer.quantity', { unit: '' }).split(' (')[0]!}`),
      ),
      '5',
    );
    await pick(t('materials.transfer.requestedBy'), 'Vasif Məmmədov');
    await pick(t('materials.transfer.handedOverBy'), 'Elşən Quliyev');
    const submit = within(dialog).getByRole('button', { name: t('materials.transfer.submit') });
    await waitFor(() => expect(submit).toBeEnabled());
    await keepsWhileBusy(user, dialog, submit);
    release();
  });
});

describe('BulkPriceDialog (OB6-M3)', () => {
  const NAME = t('materials.bulkPrice.title');
  test('OB6-M3: a typed price asks; «Bağla» goes through the same ask', async () => {
    const { user } = await openStock();
    const openIt = async () => {
      await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
      return screen.findByRole('dialog', { name: NAME });
    };
    await closeRule(
      user,
      openIt,
      NAME,
      (dialog) => within(dialog).getAllByRole('textbox')[0]!,
      '3',
      t('common.actions.close'),
    );
  });
});

describe('FieldOrphanDialog (OB6-M4)', () => {
  const NAME = t('materials.stock.orphan.returnTitle');
  const openIt = (user: User) => async () => {
    const group = groupOf('IN_FIELD');
    const pill = () =>
      group.queryByRole('button', { name: t('materials.stock.orphan.returnPill') });
    // The row stays open after the dialog closes.
    if (!pill()) await user.click(group.getByRole('button', { name: /^Anker/ }));
    await user.click(pill()!);
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB6-M4a: the prefilled qty untouched closes (Q722 a); a changed qty asks', async () => {
    const { user } = await openStock();
    await closeRule(
      user,
      openIt(user),
      NAME,
      (dialog) => within(dialog).getByRole('textbox', { name: /Qaytarılan miqdar/ }),
      '5',
      t('materials.stock.orphan.cancel'),
    );
  });

  test('OB6-M4b: a running return keeps it', async () => {
    const release = holdRequests('post', '/v1/materials/field/:id/return');
    const { user } = await openStock();
    const dialog = await openIt(user)();
    await keepsWhileBusy(
      user,
      dialog,
      within(dialog).getByRole('button', { name: t('materials.stock.orphan.returnConfirm') }),
      t('materials.stock.orphan.cancel'),
    );
    release();
  });
});

describe('TaraTypeForm (OB6-M5)', () => {
  const NAME = 'Yeni tara növü · Quba Bağı';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Tara növü' }));
    const dialog = await screen.findByRole('dialog', { name: NAME });
    await within(dialog).findByRole('combobox', { name: 'Vahid' });
    return dialog;
  };
  const nameBox = (dialog: HTMLElement) => within(dialog).getByRole('textbox', { name: /^Ad/ });

  test('OB6-M5a: the type form follows the close rule', async () => {
    const { user } = await openTara();
    await closeRule(user, openIt(user), NAME, nameBox, 'Bidon');
  });

  test('OB6-M5b: a running save keeps it', async () => {
    const release = holdRequests('post', '/v1/tara-types');
    const { user } = await openTara();
    const dialog = await openIt(user)();
    await user.type(nameBox(dialog), 'Bidon');
    const save = within(dialog).getByRole('button', { name: 'Yadda saxla' });
    await waitFor(() => expect(save).toBeEnabled());
    await keepsWhileBusy(user, dialog, save);
    release();
  });
});

describe('TaraCountForm (OB6-M6)', () => {
  const NAME = 'Tara sayımı';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Sayım' }));
    const dialog = await screen.findByRole('dialog', { name: NAME });
    await within(dialog).findByTestId('tara-count-system');
    return dialog;
  };
  test('OB6-M6: the count form follows the close rule', async () => {
    const { user } = await openTara();
    await closeRule(
      user,
      openIt(user),
      NAME,
      (dialog) => within(dialog).getByRole('spinbutton', { name: /^İndi neçə var/ }),
      '9',
    );
  });
});

describe('TaraReceiptForm (OB6-M7)', () => {
  const NAME = 'Tara qəbzi';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
    const dialog = await screen.findByRole('dialog', { name: NAME });
    await within(dialog).findByTestId('tara-balance');
    return dialog;
  };
  test('OB6-M7: the receipt form follows the close rule', async () => {
    const { user } = await openTara();
    await closeRule(
      user,
      openIt(user),
      NAME,
      (dialog) => within(dialog).getByRole('spinbutton', { name: /^Say/ }),
      '4',
    );
  });
});

describe('TaraView DeleteType (OB6-M8)', () => {
  const NAME = '«Köhnə səbət» silinsin?';
  const openIt = (user: User) => async () => {
    await user.click(
      await screen.findByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }),
    );
    return screen.findByRole('dialog', { name: NAME });
  };
  const reason = (dialog: HTMLElement) =>
    within(dialog).getByRole('textbox', { name: /^Silmə səbəbi/ });

  test('OB6-M8a: the reason form follows the close rule', async () => {
    const { user } = await openTara();
    await closeRule(user, openIt(user), NAME, reason, 'səhv yaradılıb');
  });

  test('OB6-M8b: a running delete keeps it', async () => {
    const release = holdRequests('delete', '/v1/tara-types/:id');
    const { user } = await openTara();
    const dialog = await openIt(user)();
    await user.type(reason(dialog), 'səhv yaradılıb');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Sil' }));
    release();
  });
});

describe('read-only tara details (OB6-M9)', () => {
  const closesOnEscape = async (user: User, name: string | RegExp) => {
    await screen.findByRole('dialog', { name });
    await user.keyboard('{Escape}');
    await gone(name);
    expect(ask()).toBeNull();
  };

  test('OB6-M9a: the place detail and the «harada» list close on Escape', async () => {
    const { user } = await openTara();
    const balance = within(
      (await screen.findByRole('heading', { name: 'Balans — kimdə nə var' })).closest('section')!,
    );
    await user.click(await balance.findByRole('button', { name: /^Bakı Marketləri ASC/ }));
    await closesOnEscape(user, /Bakı Marketləri ASC/);
    const types = within(
      screen.getByRole('heading', { name: /^Tara növləri/ }).closest('section')!,
    );
    await user.click(await types.findByRole('button', { name: /^Plastik yeşik/ }));
    const places = await screen.findByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' });
    fireEvent.pointerDown(places.parentElement!);
    fireEvent.click(places.parentElement!);
    await gone('Plastik yeşik — harada nə qədər');
  });

  test('OB6-M9b: the receipt detail closes on Escape', async () => {
    const { user } = await openTara();
    const journal = within(
      (await screen.findByRole('heading', { name: 'Qəbz jurnalı' })).closest('section')!,
    );
    const row = (await journal.findAllByRole('row')).find((item) =>
      item.textContent.startsWith('TA-011'),
    )!;
    await user.click(row);
    await closesOnEscape(user, 'Tara qəbzi — TA-011');
  });
});

describe('PurchaseDrawer (OB6-M10, Q721 a)', () => {
  const NAME = t('materials.purchaseForm.title');
  const field = (dialog: HTMLElement, key: string) =>
    within(dialog).getByLabelText(
      new RegExp(
        `^${t(key as 'materials.purchaseForm.quantity').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
      ),
    );
  const openIt = async (user: User) => {
    await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB6-M10a (OB gate G-3, Q729 b): a kept field changed closes at once and is kept; a lost field typed asks', async () => {
    const { user } = await openStock();
    const kind = (dialog: HTMLElement) => field(dialog, 'materials.purchaseForm.kind');
    const quantity = (dialog: HTMLElement) => field(dialog, 'materials.purchaseForm.quantity');
    const dialog = await openIt(user);
    await user.selectOptions(kind(dialog), 'EXPENSE');
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();

    const again = await openIt(user);
    expect(kind(again)).toHaveValue('EXPENSE');
    await user.type(quantity(again), '50');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(quantity(again)).toHaveValue('50');
    // Typed back to its start (empty): nothing is lost, it closes at once.
    await user.clear(quantity(again));
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();

    const third = await openIt(user);
    await user.type(quantity(third), '50');
    await user.click(
      within(third)
        .getAllByRole('button', { name: t('common.actions.cancel') })
        .at(-1)!,
    );
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: YES }));
    await gone(NAME);
    const fourth = await openIt(user);
    expect(kind(fourth)).toHaveValue('EXPENSE');
    expect(quantity(fourth)).toHaveValue('');
  });

  test('OB6-M10b: a running save keeps it', async () => {
    const release = holdRequests('post', '/v1/purchases');
    const { user } = await openStock();
    const dialog = await openIt(user);
    const pick = async (key: string, label: string) => {
      await user.click(field(dialog, key));
      await user.click(await within(dialog).findByRole('option', { name: label }));
    };
    await pick('materials.purchaseForm.material', 'Karbamid');
    await user.type(field(dialog, 'materials.purchaseForm.quantity'), '50');
    await user.type(field(dialog, 'materials.purchaseForm.price'), '1,2');
    await user.selectOptions(field(dialog, 'materials.purchaseForm.kind'), 'EXPENSE');
    await user.selectOptions(field(dialog, 'materials.purchaseForm.pay'), 'CASH');
    await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
    await pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
    const save = within(dialog).getByRole('button', { name: t('common.actions.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await keepsWhileBusy(user, dialog, save, t('common.actions.cancel'));
    release();
  });
});
