// S3 RS1 test gaps (after RS1b, commit f478ced): (a) every person picker that carries the registry worker form row
// «+ Yeni işçi əlavə et… (tam forma)» (`useNewStaff().add`, audit D-9, owner Q310 a / Q311 a) shows it, enabled, to a
// staff writer, and the row opens the form for the right orchard; the reader half is checked on the hook; (b) the
// Operator's «Tamamla» has no person picker and no add row (R-21); (c) a leaver stays in the salary month of the leave
// day and is gone the month after (AN-252, owner §34 Q8).
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { createSessionBridge, useMeQuery } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useNewStaff } from '@/features/registry';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const ADD_FULL = '+ Yeni işçi əlavə et… (tam forma)';
const startsWith = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

async function send(email: string, method: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const json = (await response.json()) as { data?: unknown };
  return { status: response.status, data: json.data };
}

function openApp(path: string, email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(path);
}

type Opened = { user: UserEvent; host: HTMLElement };

async function openFinanceDrawer(
  tab: string,
  ready: () => Promise<unknown>,
  title: string,
): Promise<Opened> {
  const { user } = openApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  await ready();
  await user.click(
    screen.getByRole('button', {
      name: t(`finance.tabs.${tab}.action` as 'finance.tabs.opex.action'),
    }),
  );
  return { user, host: await screen.findByRole('dialog', { name: title }) };
}

async function openMaterials(): Promise<{ user: UserEvent }> {
  const { user } = openApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  return { user };
}

async function openComplete(email: string, docNo = 'Sİ-011'): Promise<Opened> {
  const { user } = openApp(MODULE_PATHS.fieldWork, email);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await screen.findByText(docNo);
  const row = screen.getByText(docNo).closest('tr')!;
  await user.click(within(row).getByRole('button', { name: t('fieldWork.journal.complete') }));
  return { user, host: await screen.findByRole('dialog', { name: t('fieldWork.complete.title') }) };
}

type Picker = { label: RegExp; farm: string };
type Host = { name: string; open: () => Promise<Opened>; pickers: Picker[] };
const QUBA = 'Quba Bağı';

/**
 * Every host of `useNewStaff().add` (grep `staff.add(`), opened as Sahib on Quba Bağı. `farm` is the orchard the form
 * writes to: the host's farm, the receiving farm for the transfer's «İstəyən» (TransferDialog `values.toFarmId`).
 */
const HOSTS: Host[] = [
  {
    name: 'ExpenseDrawer',
    open: () =>
      openFinanceDrawer(
        'opex',
        () => screen.findByRole('heading', { name: t('finance.expenses.allGroup') }),
        t('finance.expenseForm.title'),
      ),
    pickers: [
      { label: startsWith(t('finance.cashOp.assignedBy')), farm: QUBA },
      { label: startsWith(t('finance.payment.paidBy')), farm: QUBA },
    ],
  },
  {
    name: 'CapexDrawer',
    open: () =>
      openFinanceDrawer(
        'capex',
        () => screen.findByText(t('finance.capex.title')),
        t('finance.capexForm.title'),
      ),
    pickers: [
      { label: startsWith(t('finance.cashOp.assignedBy')), farm: QUBA },
      { label: startsWith(t('finance.payment.paidBy')), farm: QUBA },
    ],
  },
  {
    name: 'CashOperationDrawer',
    open: () =>
      openFinanceDrawer(
        'cash',
        () => screen.findByText(t('finance.cash.balanceOf', { farm: QUBA })),
        t('finance.cashOp.title'),
      ),
    pickers: [
      { label: startsWith(t('finance.cashOp.assignedBy')), farm: QUBA },
      { label: startsWith(t('finance.payment.paidBy')), farm: QUBA },
    ],
  },
  {
    name: 'IncomeDrawer',
    open: () =>
      openFinanceDrawer(
        'income',
        () => screen.findByText(t('finance.income.summaryTitle')),
        t('finance.incomeForm.title'),
      ),
    pickers: [{ label: startsWith(t('finance.incomeForm.receivedBy')), farm: QUBA }],
  },
  {
    name: 'PaymentDialog',
    open: async () => {
      const { user } = openApp(`${MODULE_PATHS.finance}?tab=cash`);
      await screen.findByText(t('finance.cash.balanceOf', { farm: QUBA }));
      await user.click(
        await screen.findByRole('button', {
          name: startsWith(t('finance.balances.payableExternal')),
        }),
      );
      const title = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
      await user.click(await screen.findByRole('button', { name: title }));
      return { user, host: await screen.findByRole('dialog', { name: title }) };
    },
    pickers: [
      { label: startsWith(t('finance.payment.assignedBy')), farm: QUBA },
      { label: startsWith(t('finance.payment.paidBy')), farm: QUBA },
    ],
  },
  {
    name: 'PurchaseDrawer',
    open: async () => {
      const { user } = await openMaterials();
      await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
      const host = await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') });
      // The persons are asked once the purchase moves money (a price, not a retro entry; PurchaseDrawer `movesMoney`).
      await user.type(
        within(host).getByLabelText(startsWith(t('materials.purchaseForm.price'))),
        '48',
      );
      return { user, host };
    },
    pickers: [
      { label: startsWith(t('materials.purchaseForm.assignedBy')), farm: QUBA },
      { label: startsWith(t('materials.purchaseForm.paidBy')), farm: QUBA },
    ],
  },
  {
    name: 'TransferDialog',
    open: async () => {
      const { user } = await openMaterials();
      const section = screen
        .getByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') })
        .closest('section')!;
      const row = within(section).getByRole('button', { name: /^Topaz 100 EC/ }).parentElement!;
      await user.click(within(row).getByRole('button', { name: t('materials.stock.transfer') }));
      return {
        user,
        host: await screen.findByRole('dialog', {
          name: t('materials.transfer.title', { name: 'Topaz 100 EC' }),
        }),
      };
    },
    pickers: [
      { label: startsWith(t('materials.transfer.requestedBy')), farm: 'Şamaxı Bağı' },
      { label: startsWith(t('materials.transfer.handedOverBy')), farm: QUBA },
    ],
  },
  {
    name: 'TaraMoneyBlock',
    open: async () => {
      const { user } = await openMaterials();
      await user.click(screen.getByRole('button', { name: 'Tara' }));
      await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
      const host = await screen.findByRole('dialog', { name: 'Tara qəbzi' });
      await within(host).findByTestId('tara-balance');
      await user.selectOptions(within(host).getByRole('combobox', { name: 'Qəbz növü' }), 'alis');
      return { user, host };
    },
    pickers: [
      { label: /^Tapşırıq verən/, farm: QUBA },
      { label: /^Ödəyən/, farm: QUBA },
    ],
  },
  // BG1b G-7: the salary dialog and the storage lot's «Alış» (prototype P:16172-16184, `_wOpt` on both pickers).
  {
    name: 'SalaryDialog',
    open: async () => {
      const { user } = openApp(`${MODULE_PATHS.finance}?tab=opex`);
      await user.click(
        await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
      );
      const host = await screen.findByRole('dialog');
      // «Ödəyən» shows once the preview has the payout.
      await within(host).findByRole('combobox', {
        name: startsWith(t('finance.salary.executedBy')),
      });
      return { user, host };
    },
    pickers: [
      { label: startsWith(t('finance.salary.assignedBy')), farm: QUBA },
      { label: startsWith(t('finance.salary.executedBy')), farm: QUBA },
    ],
  },
  {
    name: 'StorageLotForm',
    open: async () => {
      const { user } = openApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
      await user.click(
        await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
      );
      const host = await screen.findByRole('dialog', { name: t('finance.lotForm.title') });
      await user.click(
        within(host).getByRole('button', { name: t('finance.lotForm.sourcePurchase') }),
      );
      return { user, host };
    },
    pickers: [
      { label: startsWith(t('finance.lotForm.assignedBy')), farm: QUBA },
      { label: startsWith(t('finance.lotForm.paidBy')), farm: QUBA },
    ],
  },
  {
    name: 'CompleteDialog',
    open: () => openComplete('sahib@shoomla.az'),
    pickers: [
      { label: startsWith(t('fieldWork.complete.assignedBy')), farm: QUBA },
      { label: startsWith(t('fieldWork.complete.paidBy')), farm: QUBA },
    ],
  },
];

describe('RS1 gaps (a): the worker form row in every person picker, staff writer', () => {
  test.each(HOSTS)(
    '$name: each person picker lists people and the enabled add row; the row opens the form for the orchard',
    async ({ open, pickers }) => {
      const { user, host } = await open();
      for (const { label, farm } of pickers) {
        const box = within(host).getByRole('combobox', { name: label });
        await user.click(box);
        const list = within(box.parentElement!);
        // The kassa drawer's payer list is its own read (BW8j1 `/v1/users/cash-persons`): it may still be loading.
        expect((await list.findAllByRole('option')).length).toBeGreaterThan(0);
        const add = list.getByRole('button', { name: ADD_FULL });
        expect(add).toBeEnabled();
        await user.click(add);
        const form = await screen.findByRole('dialog', { name: 'Yeni işçi' });
        expect(
          within(form).getByText(`Bu qeyd ${farm} bağına yazılacaq — işçilər bağ-bağ saxlanır.`),
        ).toBeTruthy();
        await user.click(within(form).getByRole('button', { name: t('common.actions.cancel') }));
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni işçi' })).toBeNull());
        expect(host).toBeInTheDocument();
      }
    },
    30_000,
  );
});

/**
 * Q349 a: a new person has no kassa permission yet (BE employee.entity.ts:79 `cashPay` false; a payment naming them is
 * 403 R-53), so the payer / receiver picker that opened the form stays as it was.
 */
describe('RS1 gaps (a): a person saved from a kassa picker is not put into it', () => {
  test.each(HOSTS.filter((item) => item.name !== 'TransferDialog'))(
    '$name',
    async ({ open, pickers }) => {
      const { user, host } = await open();
      const box = within(host).getByRole('combobox', { name: pickers.at(-1)!.label });
      const picker = within(box.parentElement!);
      await user.click(box);
      await picker.findAllByRole('option');
      const isFilled = () =>
        picker.queryByRole('button', { name: t('common.actions.clear') }) !== null;
      // The closed list shows the picked name (an open one the typed text).
      await user.keyboard('{Escape}');
      const before = [(box as HTMLInputElement).value, isFilled()];
      await user.click(box);
      await user.click(picker.getByRole('button', { name: ADD_FULL }));
      const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi' });
      const form = within(dialog);
      await user.type(form.getByLabelText(/^Ad\b/), 'Lalə');
      await user.selectOptions(form.getByLabelText(/^Cinsiyyət/), 'FEMALE');
      await user.type(form.getByLabelText(/^Aylıq maaş \(₼\)/), '600');
      await user.type(form.getByLabelText(/^Ödəniş günləri/), '1-5');
      await user.click(form.getByRole('button', { name: t('common.actions.add') }));
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
      expect([(box as HTMLInputElement).value, isFilled()]).toEqual(before);
    },
    30_000,
  );
});

/**
 * The reader half is checked on the hook, not in the hosts: no role that lacks the staff write right can open a host's
 * person picker. Finance hosts open for `financePermissions.canWrite` (Owner, Accountant) and PaymentDialog also for the
 * Manager's wage payments (BalanceBits `canPayWages`); materials hosts for `materialPermissions.canWrite` (Owner,
 * Manager), the tara money block only with finance write (TaraReceiptForm `canMoney`); CompleteDialog's two pickers
 * only with `fieldWorkPermissions.canSetWage` (Owner, Manager): the Operator completes without them (test (b)). All of
 * these roles write staff (`catalogPermissions(role, 'staff')`: Owner, Accountant, Manager).
 */
describe('RS1 gaps (a): useNewStaff().add by role', () => {
  function wrapperFor(email: string) {
    signInAs(email);
    configureApiAuth(createSessionBridge(() => undefined));
    const queryClient = createQueryClient();
    function Ready({ children }: { children: ReactNode }) {
      return useMeQuery().data ? children : null;
    }
    return ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Ready>{children}</Ready>
      </QueryClientProvider>
    );
  }

  test.each([
    ['sahib@shoomla.az', true],
    ['muhasib@shoomla.az', true],
    ['menecer@shoomla.az', true],
    ['aqronom@shoomla.az', false],
    ['operator@shoomla.az', false],
    ['baxis@shoomla.az', false],
  ])('%s: add row %s', async (email, isWriter) => {
    const { result } = renderHook(() => useNewStaff(), { wrapper: wrapperFor(email) });
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current.canAdd).toBe(isWriter);
    const add = result.current.add('f1');
    // No orchard, no row (the form writes to one orchard).
    expect(result.current.add(null)).toBeUndefined();
    if (!isWriter) {
      expect(add).toBeUndefined();
      return;
    }
    expect(add?.fullLabel).toBe(ADD_FULL);
    expect(typeof add?.onFull).toBe('function');
    expect(result.current.dialog).toBeNull();
    act(() => add?.onFull?.());
    expect(result.current.dialog).toBeTruthy();
  });
});

describe('RS1 gaps (b): the Operator completes without person pickers', () => {
  test('«Tamamla» of a crew line: the operator wage note, no «Tapşırıq verən» / «Ödəyən», no add row in any picker', async () => {
    const { user, host } = await openComplete('operator@shoomla.az');
    const dialog = within(host);
    expect(dialog.getByText(t('fieldWork.complete.operatorWage'))).toBeTruthy();
    expect(
      dialog.queryByRole('combobox', { name: startsWith(t('fieldWork.complete.assignedBy')) }),
    ).toBeNull();
    expect(
      dialog.queryByRole('combobox', { name: startsWith(t('fieldWork.complete.paidBy')) }),
    ).toBeNull();
    // Every search picker the dialog does have: opened, none carries the worker form row.
    const pickers = dialog.queryAllByRole('combobox').filter((box) => box.tagName === 'INPUT');
    for (const box of pickers) {
      await user.click(box);
      expect(within(box.parentElement!).queryByRole('button', { name: ADD_FULL })).toBeNull();
      await user.keyboard('{Escape}');
    }
    expect(dialog.queryByRole('button', { name: ADD_FULL })).toBeNull();
    // The Sahib sees both pickers on the same line (the contrast that makes the absence mean the role).
  }, 20_000);
});

describe('RS1 gaps (c): a leaver in the salary month (AN-252)', () => {
  // openapi `SalaryListItemResponseDTO` page (BW8j7): the name and surname apart, one row per employee.
  const names = (data: unknown) =>
    (data as { name: string; surname: string | null }[]).map((row) =>
      [row.name, row.surname].filter(Boolean).join(' '),
    );

  test('GET /v1/finance/salaries: Nərmin Testova (left 2026-10-17) is in 2026-10, not in 2026-11', async () => {
    const october = await send(
      'sahib@shoomla.az',
      'GET',
      '/finance/salaries?farmId=f2&month=2026-10',
    );
    const november = await send(
      'sahib@shoomla.az',
      'GET',
      '/finance/salaries?farmId=f2&month=2026-11',
    );
    expect([october.status, november.status]).toEqual([200, 200]);
    expect(names(october.data)).toContain('Nərmin Testova');
    expect(names(november.data)).not.toContain('Nərmin Testova');
    expect((october.data as unknown[]).length).toBe((november.data as unknown[]).length + 1);
  });

  test('«Maaş hesabla» on Şamaxı Bağı: the leaver is listed for October, gone for November', async () => {
    const { user } = openApp(`${MODULE_PATHS.finance}?tab=opex`, 'sahib@shoomla.az', 'f2');
    await user.click(await screen.findByRole('button', { name: /Maaş hesabla/ }));
    const dialog = await screen.findByRole('dialog', { name: /maaşları$/ });
    const month = within(dialog).getByLabelText(t('finance.salary.month'));
    fireEvent.change(month, { target: { value: '2026-10' } });
    expect(await within(dialog).findByText('Nərmin Testova')).toBeTruthy();
    expect(within(dialog).getByText('Vasif Məmmədov')).toBeTruthy();
    fireEvent.change(month, { target: { value: '2026-11' } });
    await waitFor(() => expect(within(dialog).queryByText('Nərmin Testova')).toBeNull());
    // The list itself is there: the active monthly staff stay.
    expect(await within(dialog).findByText('Vasif Məmmədov')).toBeTruthy();
  }, 20_000);
});
