// Slice OB8 finance B (docs/inventory/drafts/ob8-finance-b.md, owner Q717 a, Q720 a, Q722 a): the lot form, the lot
// and load reopen confirms, the Məsrəf and kassa voids, «Say balansı köhnə qaldı» and the Ziyan value, detail, delete
// and record dialogs close on Escape and the footer close; a changed form asks first; a prefilled one closes untouched.
// The busy rows (nothing closes while a request runs): financeRequestButtons.test.tsx RB-47, RB-49 .. RB-53.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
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

describe('OB8-L lots', () => {
  const FORM = t('finance.lotForm.title');
  async function openForm(user: User) {
    await user.click(
      await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
    );
    return screen.findByRole('dialog', { name: FORM });
  }

  test('OB8-L1: Yeni saxlama lotu follows the close rule', async () => {
    const { user } = openTab('storage-lots');
    await closeRule(
      user,
      () => openForm(user),
      FORM,
      typeInto(
        user,
        (dialog) =>
          within(dialog).getByRole('textbox', {
            name: new RegExp(`^${t('finance.lotForm.note')}`),
          }),
        'soyuducu',
      ),
      t('finance.lotForm.cancel'),
    );
  });

  test('OB8-L2: the backend-filled warning days untouched, and a source switched back, close at once (Q722 a)', async () => {
    const { user } = openTab('storage-lots');
    const dialog = within(await openForm(user));
    // The form's one number field.
    const warn = dialog.getByRole('spinbutton');
    await waitFor(() => expect(warn).not.toHaveValue(null));
    await user.click(dialog.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
    await user.click(dialog.getByRole('button', { name: t('finance.lotForm.sourceOwn') }));
    await user.keyboard('{Escape}');
    await gone(FORM);
    expect(ask()).toBeNull();
  });

  test('OB8-L3: the lot card closes on Escape; its reopen confirm asks once a reason is typed', async () => {
    const { user } = openTab('storage-lots');
    const NAME = /^LT-001 · /;
    const openCard = async () => {
      await user.click(
        await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
      );
      const card = await screen.findByRole('dialog', { name: NAME });
      await within(card).findByText(t('finance.lots.sourceOwn'));
      return card;
    };
    await openCard();
    await user.keyboard('{Escape}');
    await gone(NAME);
    const card = within(await openCard());
    await user.click(card.getByRole('button', { name: t('finance.lots.close') }));
    const closeAsk = within(
      await screen.findByRole('dialog', { name: t('finance.lots.closeTitle') }),
    );
    await user.click(closeAsk.getByRole('button', { name: t('finance.lots.close') }));
    const REOPEN = t('finance.lots.reopenTitle');
    await closeRule(
      user,
      async () => {
        await user.click(await card.findByRole('button', { name: t('finance.lots.reopen') }));
        return screen.findByRole('dialog', { name: REOPEN });
      },
      REOPEN,
      typeInto(user, (dialog) => within(dialog).getByLabelText(/^Səbəb/), 'gec faktura'),
      t('common.actions.dismiss'),
    );
    // Only the confirm closed: the card stays.
    expect(screen.getByRole('dialog', { name: NAME })).toBeInTheDocument();
  });
});

test('OB8-S1: the load reopen confirm asks once a reason is typed', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo: 'GS-002' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: /^GS-002 · / }));
  await card.findByText(t('finance.shipments.card.title'));
  await user.click(card.getByRole('button', { name: t('finance.shipments.card.close') }));
  const closeAsk = within(
    await screen.findByRole('dialog', { name: t('finance.shipments.card.closeTitle') }),
  );
  await user.click(closeAsk.getByRole('button', { name: t('finance.shipments.card.confirm') }));
  const REOPEN = t('finance.shipments.card.reopenTitle');
  await closeRule(
    user,
    async () => {
      await user.click(
        await card.findByRole('button', { name: t('finance.shipments.card.reopen') }),
      );
      return screen.findByRole('dialog', { name: REOPEN });
    },
    REOPEN,
    typeInto(
      user,
      (dialog) => within(dialog).getByLabelText(t('finance.shipments.card.reason')),
      'qaytarma',
    ),
    t('common.actions.dismiss'),
  );
});

describe('OB8-V voids', () => {
  const VOID = t('finance.voidPayment.title');
  const reasonOf = (dialog: HTMLElement) =>
    within(dialog).getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') });

  test('OB8-V1: the Məsrəf void follows the close rule', async () => {
    const { user } = openTab('opex');
    await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
    await closeRule(
      user,
      async () => {
        await user.click(
          screen.getByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'MS-001' }) }),
        );
        return screen.findByRole('dialog', { name: VOID });
      },
      VOID,
      typeInto(user, reasonOf, 'səhv'),
      t('finance.payment.dismiss'),
    );
  });

  test('OB8-V2: «Say balansı köhnə qaldı» closes on Escape (no input)', async () => {
    db.financeEvents = db.financeEvents.map((event) =>
      event.docNo === 'SR-001' ? { ...event, note: 'Tara alışı — 100 ədəd (TA-001)' } : event,
    );
    const { user } = openTab('capex');
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.expenses.voidOf', { docNo: 'SR-001' }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: VOID });
    await user.type(reasonOf(dialog), 'səhv');
    await user.click(
      within(dialog).getByRole('button', { name: t('finance.voidPayment.confirm') }),
    );
    const STALE = t('finance.voidExpense.taraStale.title');
    await screen.findByRole('dialog', { name: STALE });
    await user.keyboard('{Escape}');
    await gone(STALE);
    expect(ask()).toBeNull();
  });

  test('OB8-V3: the kassa void follows the close rule', async () => {
    const withdrawal = db.cashOperations.find((op) => op.op === 'OWNER_WITHDRAWAL')!;
    const { user } = openTab('cash');
    await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
    await closeRule(
      user,
      async () => {
        await user.click(
          await screen.findByRole('button', {
            name: t('finance.voidPayment.buttonOp', { docNo: withdrawal.docNo }),
          }),
        );
        return screen.findByRole('dialog', { name: VOID });
      },
      VOID,
      typeInto(user, reasonOf, 'səhv yazılıb'),
      t('finance.payment.dismiss'),
    );
  });
});

describe('OB8-W Ziyan', () => {
  async function openWriteOffs() {
    const view = openTab('write-offs');
    await screen.findAllByText('Quruma');
    return view;
  }

  test('OB8-W1: the ₼ value follows the close rule; a written value untouched closes at once', async () => {
    db.writeOffs.push({
      id: 'wo-ob8',
      farmId: 'f1',
      businessDate: '2026-10-05',
      category: 'PRODUCT',
      parcelId: null,
      description: 'Dolu vurdu',
      quantityMilli: null,
      unit: null,
      value: 4_550,
      reason: 'dolu',
      materialId: null,
      machineId: null,
      createdByName: null,
      createdAt: '2026-10-05T10:00:00.000Z',
    });
    const { user } = await openWriteOffs();
    const TITLE = t('finance.writeOffs.valueTitle');
    await user.click(screen.getAllByTitle(t('finance.writeOffs.editValueTitle'))[0]!);
    const filled = await screen.findByRole('dialog', { name: TITLE });
    expect(within(filled).getByRole('textbox')).not.toHaveValue('');
    await user.keyboard('{Escape}');
    await gone(TITLE);
    expect(ask()).toBeNull();
    await closeRule(
      user,
      async () => {
        const tree = screen
          .getAllByRole('button', { name: t('finance.writeOffs.addValue') })
          .find((button) => button.closest('div')?.textContent.includes('Quruma'));
        await user.click(tree!);
        return screen.findByRole('dialog', { name: TITLE });
      },
      TITLE,
      typeInto(user, (dialog) => within(dialog).getByRole('textbox'), '45'),
      t('finance.writeOffs.dismiss'),
    );
  });

  test('OB8-W2: the detail closes on Escape; the delete confirm asks once a reason is typed', async () => {
    db.writeOffs.push({
      id: 'wo-ob8d',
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
    const DETAIL = t('finance.writeOffs.detail.title');
    await user.click(
      screen.getByRole('button', {
        name: t('finance.writeOffs.openDetailOf', { object: 'Dolu vurdu' }),
      }),
    );
    await screen.findByRole('dialog', { name: DETAIL });
    await user.keyboard('{Escape}');
    await gone(DETAIL);
    const DELETE = t('finance.writeOffs.deleteTitle');
    await closeRule(
      user,
      async () => {
        await user.click(
          screen.getByRole('button', {
            name: t('finance.writeOffs.deleteOf', { object: 'Dolu vurdu' }),
          }),
        );
        return screen.findByRole('dialog', { name: DELETE });
      },
      DELETE,
      typeInto(
        user,
        (dialog) =>
          within(dialog).getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
        'səhv yazılıb',
      ),
      t('common.actions.dismiss'),
    );
  });

  test('OB8-W3: the Ziyan record follows the close rule', async () => {
    const { user } = await openWriteOffs();
    const TITLE = t('finance.writeOffForm.title');
    await closeRule(
      user,
      async () => {
        await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
        return screen.findByRole('dialog', { name: TITLE });
      },
      TITLE,
      typeInto(
        user,
        (dialog) => within(dialog).getByRole('textbox', { name: /^Nə zərər gördü/ }),
        'dolu',
      ),
      t('finance.writeOffForm.dismiss'),
    );
  });

  test('OB8-W4: a changed category asks too (a select, not only text)', async () => {
    const { user } = await openWriteOffs();
    const TITLE = t('finance.writeOffForm.title');
    await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Kateqoriya' }), {
      target: { value: 'MATERIAL' },
    });
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  });
});
