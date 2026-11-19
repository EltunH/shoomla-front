// Group BW slice BW7 (inventory docs/inventory/drafts/bw7-all-farms-finance.md W-1 .. W-26, A-1 .. A-23): Maliyyə is view
// only under «Bütün bağlar», like the land list, field work and Materiallar (owner OQ-2 c, OWNER_QUESTIONS_2026-11-03.md:11;
// the prototype writes there, P:16623-16645, overruled). Built on the defaults Q478 a (an info notice for the finance
// writers) and Q479 a (the period lock dialog reads only). Reads stay: «İxrac», details, filters.
import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { FinanceTab } from '@/features/finance/tabs';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 20_000 });
const t = i18n.t.bind(i18n);
/** A key built at run time (a tab's primary, a pattern's template). */
const translate = i18n.t.bind(i18n) as unknown as (key: string, values?: object) => string;
const tk = (key: string, values: Record<string, string> = {}) => translate(key, values);
const NOTICE = 'finance.allFarmsNotice';
const TABS: FinanceTab[] = [
  'income',
  'opex',
  'cash',
  'cost-price',
  'capex',
  'shipments',
  'storage-lots',
  'write-offs',
];
const PRIMARY: Partial<Record<FinanceTab, string>> = {
  income: 'finance.tabs.income.action',
  opex: 'finance.tabs.opex.action',
  cash: 'finance.tabs.cash.action',
  capex: 'finance.tabs.capex.action',
  shipments: 'finance.tabs.shipments.action',
  'storage-lots': 'finance.tabs.storage-lots.action',
  'write-offs': 'finance.tabs.write-offs.action',
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** An accessible-name pattern from a key with placeholders («{{docNo}} — ləğv et» → /^.* — ləğv et$/). */
const named = (key: string) =>
  new RegExp(
    `^${tk(key, {
      docNo: '\u0001',
      party: '\u0001',
      object: '\u0001',
      farm: '\u0001',
      parcel: '\u0001',
    })
      .split('\u0001')
      .map(escape)
      .join('.*')}$`,
  );
/** Every Maliyyə write control (W-1 .. W-24) by its accessible name. */
const WRITES = [
  ...Object.values(PRIMARY).map(named),
  named('finance.cash.count'),
  named('finance.interFarm.return'),
  named('finance.balances.approve'),
  named('finance.payment.titleOut'),
  named('finance.payment.titleIn'),
  named('finance.voidPayment.button'),
  named('finance.voidPayment.buttonOp'),
  named('finance.expenses.voidOf'),
  named('finance.opening.button'),
  named('finance.capex.initialEdit'),
  named('finance.shipments.card.addCost'),
  named('finance.shipments.card.close'),
  named('finance.shipments.card.reopen'),
  named('finance.lots.close'),
  named('finance.lots.reopen'),
  named('finance.writeOffs.addValue'),
  named('finance.writeOffs.deleteOf'),
  named('finance.maya.fc.save'),
  named('finance.nisye.pay'),
];
const writeControls = (root: HTMLElement = document.body) =>
  within(root)
    .queryAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? button.textContent.trim())
    .filter((name) => WRITES.some((pattern) => pattern.test(name)));
/** The page body; a dialog hides it from the role queries (aria-hidden). */
const main = () => document.querySelector('main')!;
const rowsOf = (key: string) => () =>
  expect(screen.getAllByRole('button', { name: named(key) }).length).toBeGreaterThan(0);

function open(email: string, selection: string, tab: FinanceTab = 'income') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(tab === 'income' ? MODULE_PATHS.finance : `${MODULE_PATHS.finance}?tab=${tab}`);
}
const findExport = () => screen.findByRole('button', { name: t('finance.export') });
async function openCash(email: string, selection: string) {
  const view = open(email, selection, 'cash');
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}

describe('BW7 every tab under «Bütün bağlar» (A-1, A-2, A-19, A-21)', () => {
  test.each(TABS)(
    'A-1, A-2: teskilat@ «%s»: no primary, «İxrac» stays, the notice',
    async (tab) => {
      open('teskilat@shoomla.az', ALL_FARMS, tab);
      await findExport();
      const primary = PRIMARY[tab];
      if (primary) expect(screen.queryByRole('button', { name: tk(primary) })).toBeNull();
      expect(screen.getByText(t(NOTICE))).toBeVisible();
    },
  );

  test('A-19: muhasib@ under «Bütün bağlar»: no «Yeni gəlir», the notice', async () => {
    open('muhasib@shoomla.az', ALL_FARMS);
    await findExport();
    expect(screen.queryByRole('button', { name: t('finance.tabs.income.action') })).toBeNull();
    expect(screen.getByText(t(NOTICE))).toBeVisible();
  });

  test('A-20: baxis@ under «Bütün bağlar»: no notice (a reader, no write to explain)', async () => {
    open('baxis@shoomla.az', ALL_FARMS);
    await findExport();
    expect(screen.queryByText(t(NOTICE))).toBeNull();
  });

  test('A-21: bos@ (one empty farm) under «Bütün bağlar»: no primary, the notice', async () => {
    open('bos@shoomla.az', ALL_FARMS, 'cash');
    await findExport();
    expect(screen.queryByRole('button', { name: t('finance.tabs.cash.action') })).toBeNull();
    expect(screen.getByText(t(NOTICE))).toBeVisible();
  });

  test('A-3: picking «Sezon Bağı» brings the primary back and drops the notice, no reload', async () => {
    open('teskilat@shoomla.az', ALL_FARMS);
    await findExport();
    expect(screen.queryByRole('button', { name: t('finance.tabs.income.action') })).toBeNull();
    act(() => {
      useFarmScopeStore.setState({ selection: 'f4' });
    });
    expect(
      await screen.findByRole('button', { name: t('finance.tabs.income.action') }),
    ).toBeVisible();
    expect(screen.queryByText(t(NOTICE))).toBeNull();
  });
});

describe('BW7 row and card writes under «Bütün bağlar» (A-4 .. A-14), back on one farm (A-22)', () => {
  test('A-4, A-5: Kassa: no «Kassanı say», «Təsdiqlə», «Ödə» / «Ödəniş al», cashbook ×; Bağlararası without «Qaytar»', async () => {
    const { user } = await openCash('sahib@shoomla.az', ALL_FARMS);
    expect(screen.getByText(t('finance.cash.total'))).toBeVisible();
    expect(writeControls(main())).toEqual([]);
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(`^${t('finance.balances.receivableInterFarm')}`),
      }),
    );
    expect(
      await screen.findByText(
        t('finance.interFarm.owes', { debtor: 'Şamaxı Bağı', creditor: 'Quba Bağı' }),
      ),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: t('finance.interFarm.return') })).toBeNull();
  });

  test('A-22: Kassa on Quba: the same controls are there', async () => {
    const { user } = await openCash('sahib@shoomla.az', 'f1');
    await waitFor(rowsOf('finance.voidPayment.buttonOp'));
    const names = writeControls(main());
    expect(names).toContain(t('finance.tabs.cash.action'));
    expect(names).toContain(t('finance.cash.count'));
    expect(names.some((name) => named('finance.payment.titleOut').test(name))).toBe(true);
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(`^${t('finance.balances.receivableInterFarm')}`),
      }),
    );
    expect(
      await screen.findByRole('button', { name: t('finance.interFarm.return') }),
    ).toBeVisible();
  });

  test('A-6: Alacaq: no «Ödəniş al» nor «+ İlkin qalıq»; a nisyə sale opens without «Ödəniş al»', async () => {
    const { user } = await openCash('sahib@shoomla.az', ALL_FARMS);
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
      }),
    );
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
      }),
    );
    const party = within(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' }));
    await party.findByRole('button', { name: /GS-002 · 25\.09\.2026/ });
    expect(writeControls()).toEqual([]);
    await user.click(await party.findByRole('button', { name: /GS-002 · 25\.09\.2026/ }));
    const sale = await screen.findByRole('dialog', { name: 'GS-002 · açıq nisyə' });
    await within(sale).findByText(t('finance.nisye.lines.customer'));
    expect(within(sale).queryByRole('button', { name: t('finance.nisye.pay') })).toBeNull();
  });

  test('A-7: Məsrəf: rows without «Ödə» and ×; «Maaş hesabla» stays disabled with its reason', async () => {
    open('sahib@shoomla.az', ALL_FARMS, 'opex');
    await waitFor(rowsOf('finance.expenses.viewOf'));
    expect(writeControls(main())).toEqual([]);
    const salary = screen.getByRole('button', { name: t('finance.expenses.calculateSalary') });
    expect(salary).toBeDisabled();
    expect(salary).toHaveAttribute('title', t('finance.salary.pickFarm'));
  });

  test('A-22: Məsrəf on Quba: «Ödə» and × on the rows', async () => {
    open('sahib@shoomla.az', 'f1', 'opex');
    await waitFor(rowsOf('finance.expenses.viewOf'));
    await waitFor(rowsOf('finance.expenses.voidOf'));
    expect(
      screen.getAllByRole('button', { name: named('finance.payment.titleOut') }).length,
    ).toBeGreaterThan(0);
  });

  test('A-9: Gəlir: sale rows and «Xidmət / Digər gəlir» without ×, the eye stays', async () => {
    open('sahib@shoomla.az', ALL_FARMS);
    await waitFor(rowsOf('finance.expenses.viewOf'));
    expect(writeControls(main())).toEqual([]);
  });

  test('A-10: Sərmayə: rows without ×, no «Dəyiş»', async () => {
    open('sahib@shoomla.az', ALL_FARMS, 'capex');
    await waitFor(rowsOf('finance.expenses.viewOf'));
    expect(writeControls(main())).toEqual([]);
  });

  test('A-11: Maya forecast: the inputs disabled, as for a reader', async () => {
    const { user } = open('sahib@shoomla.az', ALL_FARMS, 'cost-price');
    await user.click(await screen.findByRole('button', { name: t('finance.maya.forecast') }));
    const inputs = await screen.findAllByRole('textbox', { name: named('finance.maya.fc.tons') });
    for (const input of inputs) expect(input).toBeDisabled();
  });

  test('A-12: a load card under «Bütün bağlar»: no «+ Xərc əlavə et», reminder disabled, no close', async () => {
    const { user } = open('sahib@shoomla.az', ALL_FARMS, 'shipments');
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.shipments.openOf', { docNo: 'GS-002' }),
      }),
    );
    const card = await screen.findByRole('dialog', { name: /^GS-002 · / });
    await within(card).findByText(t('finance.shipments.card.title'));
    expect(writeControls(card)).toEqual([]);
    expect(
      within(card).getByRole('spinbutton', { name: t('finance.shipments.card.reminderLabel') }),
    ).toBeDisabled();
  });

  test('A-13: a lot card under «Bütün bağlar»: no «+ Xərc əlavə et», no close', async () => {
    const { user } = open('sahib@shoomla.az', ALL_FARMS, 'storage-lots');
    await user.click(
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = await screen.findByRole('dialog', { name: /LT-001/ });
    await within(card).findByText(t('finance.lots.costTitle'));
    expect(writeControls(card)).toEqual([]);
  });

  test('A-22: the lot card on Quba keeps «+ Xərc əlavə et» and the close', async () => {
    const { user } = open('sahib@shoomla.az', 'f1', 'storage-lots');
    await user.click(
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = await screen.findByRole('dialog', { name: /LT-001/ });
    await within(card).findByText(t('finance.lots.costTitle'));
    expect(writeControls(card).length).toBeGreaterThan(0);
  });

  test('A-14: Ziyan: no «₼ dəyər», no row ×', async () => {
    open('sahib@shoomla.az', ALL_FARMS, 'write-offs');
    await screen.findByText(t('finance.writeOffs.note'));
    await screen.findAllByText('Quruma');
    expect(writeControls(main())).toEqual([]);
  });

  test('A-22: Ziyan on Quba: «₼ dəyər» on the rows', async () => {
    open('sahib@shoomla.az', 'f1', 'write-offs');
    await screen.findByText(t('finance.writeOffs.note'));
    await screen.findAllByText('Quruma');
    expect(writeControls(main())).toContain(t('finance.writeOffs.addValue'));
  });

  test('A-18: menecer@ under «Bütün bağlar»: no wage «Ödə» on Kassa › Bu gün', async () => {
    await openCash('menecer@shoomla.az', ALL_FARMS);
    expect(writeControls(main())).toEqual([]);
  });
});

describe('BW7 period lock under «Bütün bağlar» (A-15, Q479 a)', () => {
  test('A-15: the Sahib reads each farm’s lock: no date, no «Saxla», a note to pick one farm', async () => {
    const { user } = open('sahib@shoomla.az', ALL_FARMS);
    await findExport();
    await user.click(await screen.findByRole('button', { name: t('finance.lock') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }),
    );
    expect(
      await dialog.findByText(/^Hazırkı kilid: Quba Bağı — yoxdur · Şamaxı Bağı — yoxdur/),
    ).toBeVisible();
    expect(dialog.queryByLabelText(t('finance.lockDialog.date'))).toBeNull();
    expect(dialog.queryByRole('button', { name: t('finance.lockDialog.save') })).toBeNull();
    expect(dialog.queryByRole('button', { name: t('finance.lockDialog.lastMonthEnd') })).toBeNull();
    expect(dialog.getByText(t('finance.lockDialog.pickFarm'))).toBeVisible();
    expect(dialog.getByRole('button', { name: t('finance.lockDialog.close') })).toBeEnabled();
  });

  test('A-16: on Quba the scope buttons and the save are there', async () => {
    const { user } = open('sahib@shoomla.az', 'f1');
    await findExport();
    await user.click(await screen.findByRole('button', { name: t('finance.lock') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }),
    );
    expect(dialog.getByLabelText(t('finance.lockDialog.date'))).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Bütün bağlara eyni (2)' })).toBeVisible();
    expect(dialog.getByRole('button', { name: t('finance.lockDialog.save') })).toBeVisible();
    expect(dialog.queryByText(t('finance.lockDialog.pickFarm'))).toBeNull();
  });
});

describe('BW7 a prefill arriving under «Bütün bağlar» opens no drawer (A-17)', () => {
  test('A-17: an `expenseFor` link state shows the tab, no Məsrəf drawer', async () => {
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    signInAs('sahib@shoomla.az');
    const { router } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await findExport();
    await act(() =>
      router.navigate(`${MODULE_PATHS.finance}?tab=opex`, {
        state: {
          expenseFor: {
            kind: 'SHIPMENT',
            id: 'ld-1',
            docNo: 'GS-002',
            farmId: 'f1',
            categoryId: null,
          },
        },
      }),
    );
    await findExport();
    expect(router.state.location.state).not.toBeNull();
    expect(screen.queryByRole('dialog', { name: t('finance.expenseForm.title') })).toBeNull();
  });
});
