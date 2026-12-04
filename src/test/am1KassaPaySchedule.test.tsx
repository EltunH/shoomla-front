import {
  cleanup,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { todayIso } from '@/features/plantings';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { ok } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// AM1 (audit F-3, F-4; inventory docs/inventory/drafts/am1-kassa-pay-schedule.md, owner Q707 a): the salary months of
// the «Verəcəyik — bu gün» employee row, the crew row's schedule label and the «Verəcək — kənar» pay schedule chip.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const TITLE =
  'Ödəniş qrafiki (S2d) — klik dövrü dəyişir: həftəlik → 2 həftəlik → aylıq. Gün Tənzimləmələrdən.';

async function openCash(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}

const todayCard = async () =>
  within((await screen.findByRole('heading', { name: 'Verəcəyik — bu gün' })).closest('section')!);

async function openPayables(user: Awaited<ReturnType<typeof openCash>>['user']) {
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  return within(
    (await screen.findByRole('heading', { name: /^Verəcək — kənar tərəflər/ })).closest('section')!,
  );
}

type Scope = BoundFunctions<typeof queries>;

const rowOf = (scope: Scope, name: string) =>
  within(scope.getByText(name).closest('[data-row]') as HTMLElement);

const monthEnd = (iso: string) => {
  const [year, month] = iso.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};

/** An owed `MW-` salary of a month (the mock keys the month on the note) or another owed record of the employee. */
function owed(id: string, docNo: string, note: string, businessDate: string) {
  return {
    id,
    farmId: 'f1',
    docNo,
    kind: 'EXPENSE' as const,
    categoryId: 'fc-f1-labour',
    partyId: 'emp-f1-1',
    amount: 80_000,
    payment: 'OWED' as const,
    businessDate,
    machineId: null,
    lines: null,
    note,
    lateReason: null,
    objectGroup: null,
    isExport: false,
    dest: null,
    phiReason: null,
    shipReminderDays: null,
    shipmentIds: null,
    lotIds: null,
    purchaseLotId: null,
    product: null,
    quantityGram: null,
    dueDate: null,
    assignedById: null,
    paidById: null,
    status: 'CONFIRMED' as const,
    voidReason: null,
    createdAt: `${businessDate}T09:00:00.000Z`,
    createdById: null,
  };
}

function seedEmployeeDebts(records: ReturnType<typeof owed>[]) {
  if (!db.parties.some((party) => party.id === 'emp-f1-1')) {
    db.parties = [
      ...db.parties,
      {
        id: 'emp-f1-1',
        farmId: 'f1',
        type: 'EMPLOYEE' as (typeof db.parties)[number]['type'],
        name: 'Elşən Quliyev',
        legalForm: null,
        category: null,
        phone: null,
        address: null,
        taxId: null,
        note: null,
        active: true,
        balance: null,
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
      },
    ];
  }
  db.financeEvents = [...records, ...db.financeEvents] as typeof db.financeEvents;
}

const employeeSub = async (card: Scope) =>
  (await card.findByText('Elşən Quliyev')).closest('div')!.parentElement!.textContent;

describe('T1 B1-1 .. B1-4: the employee due row names the unpaid months, + k qeyd, or the record count', () => {
  test('B1-1: two unpaid months «2 ay maaş (Avq, Sen)»', async () => {
    seedEmployeeDebts([
      owed('ev-am1-08', 'MW-801', '2026-08 aylıq maaşı', '2026-08-31'),
      owed('ev-am1-09', 'MW-802', '2026-09 aylıq maaşı', '2026-09-30'),
    ]);
    await openCash();
    const card = await todayCard();
    await waitFor(async () => expect(await employeeSub(card)).toContain('2 ay maaş (Avq, Sen)'));
  });

  test('B1-2, B1-3: one month and two other open records «1 ay maaş (Sen) + 2 qeyd»', async () => {
    seedEmployeeDebts([
      owed('ev-am1-09', 'MW-802', '2026-09 aylıq maaşı', '2026-09-30'),
      owed('ev-am1-x1', 'XR-901', 'avans qaytarılmalı', '2026-09-10'),
      owed('ev-am1-x2', 'XR-902', 'alət', '2026-09-12'),
    ]);
    await openCash();
    const card = await todayCard();
    await waitFor(async () =>
      expect(await employeeSub(card)).toContain('1 ay maaş (Sen) + 2 qeyd'),
    );
  });

  test('B1-4: no months, only other records «{n} qeyd»', async () => {
    seedEmployeeDebts([
      owed('ev-am1-x1', 'XR-901', 'avans qaytarılmalı', '2026-09-10'),
      owed('ev-am1-x2', 'XR-902', 'alət', '2026-09-12'),
    ]);
    await openCash();
    const card = await todayCard();
    await waitFor(async () => expect(await employeeSub(card)).toContain('2 qeyd'));
    expect(await employeeSub(card)).not.toContain('ay maaş');
  });
});

describe('T2 B1-5 .. B1-7: the crew row ends with the schedule label of each mode', () => {
  test('general weekly on Friday, every 10 days from 01.11.2026, weekdays Monday and Thursday', async () => {
    const group = { count: 1, open: 10_000, oldestDueOn: todayIso(), overdueDays: 0, today: true };
    server.use(
      http.get(`${v1}/finance/payroll-today`, () =>
        ok({
          wages: [
            {
              farmId: 'f1',
              scheduleCategoryId: null,
              schedule: { period: 'WEEKLY', weekday: 5 },
              ...group,
            },
            {
              farmId: 'f1',
              scheduleCategoryId: 'wc-f1-goyler',
              schedule: { everyDays: 10, startOn: '2026-11-01' },
              ...group,
            },
            {
              farmId: 'f1',
              scheduleCategoryId: 'wc-f1-qonaqkend',
              schedule: { weekdays: [1, 4] },
              ...group,
            },
          ],
          wagesMore: false,
          employees: [],
          employeesMore: false,
          totals: { wages: 30_000, wageCount: 3, employees: 0, employeeCount: 0 },
        }),
      ),
    );
    await openCash();
    const card = await todayCard();
    expect(await card.findByText('1 qeyd · qrafik: həftəlik · C.')).toBeVisible();
    expect(card.getByText('1 qeyd · qrafik: hər 10 gündən bir · 01.11.2026-dən')).toBeVisible();
    expect(card.getByText('1 qeyd · qrafik: həftə: B.e, C.a')).toBeVisible();
  });
});

describe('T3 B1-8 .. B1-10, B1-13: the chip cycles the period, one write per click, toast, refetch', () => {
  test('B1-8: weekly → 2 weekly → monthly → weekly, a PUT per click, toast, the audit row', async () => {
    const puts = recordRequests('PUT', '/pay-period');
    const { user } = await openCash();
    const list = await openPayables(user);
    await list.findByText('Həmyəlidən gələnlər');
    const chip = () => rowOf(list, 'Həmyəlidən gələnlər').getByRole('button', { name: TITLE });
    expect(chip()).toHaveAttribute('title', TITLE);
    expect(chip().textContent).toMatch(/^həftəlik · C\. · növbəti \d{2}\.\d{2}\.\d{4}$/);

    await user.click(chip());
    expect(await screen.findByText('Həmyəlidən gələnlər — qrafik: 2 həftəlik')).toBeVisible();
    await waitFor(() => expect(chip().textContent).toMatch(/^2 həftəlik · C\. · növbəti /));
    expect(puts).toHaveLength(1);
    expect(WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-hemyeli')?.payPeriod).toBe(
      'BIWEEKLY',
    );
    expect(
      db.auditLog.some(
        (row) =>
          row.operation === 'worker_category_updated' &&
          row.sourceEntityId === 'wc-f1-hemyeli' &&
          row.diff.some((change) => change.field === 'period' && change.new === 'BIWEEKLY'),
      ),
    ).toBe(true);

    await user.click(chip());
    expect(await screen.findByText('Həmyəlidən gələnlər — qrafik: aylıq (ay sonu)')).toBeVisible();
    // B1-13: the due day follows the period (the month's end).
    await waitFor(() =>
      expect(chip()).toHaveTextContent(
        `aylıq · ay sonu · növbəti ${formatDate(monthEnd(todayIso()))}`,
      ),
    );

    await user.click(chip());
    expect(await screen.findByText('Həmyəlidən gələnlər — qrafik: həftəlik')).toBeVisible();
    await waitFor(() => expect(chip().textContent).toMatch(/^həftəlik · C\. · növbəti /));
    // Equal to the general schedule: the override is removed (P:9241).
    expect(WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-hemyeli')?.payPeriod).toBeNull();
    expect(puts).toHaveLength(3);
  });

  test('B1-9, B1-13: a double click writes once; the chip is a native button', async () => {
    const puts = recordRequests('PUT', '/pay-period');
    const { user } = await openCash();
    const list = await openPayables(user);
    await list.findByText('Həmyəlidən gələnlər');
    const chip = rowOf(list, 'Həmyəlidən gələnlər').getByRole('button', { name: TITLE });
    expect(chip.tagName).toBe('BUTTON');
    await slowDoubleClick(chip);
    expect(await screen.findByText('Həmyəlidən gələnlər — qrafik: 2 həftəlik')).toBeVisible();
    expect(puts).toHaveLength(1);
  });

  test('B1-10: a crew whose category has its own schedule shows that label; the click stores the period', async () => {
    const puts = recordRequests('PUT', '/pay-period');
    server.use(
      http.get(`${v1}/balances/wages/categories`, () =>
        ok([
          {
            categoryId: 'wc-f1-qonaqkend',
            name: 'Qonaqkənddən',
            balance: 50_000,
            overdueDays: null,
            lastMovementDate: '2026-11-20',
            schedule: { weekdays: [1, 5], nextDue: '2026-12-07' },
            payPeriod: 'WEEKLY',
            openCount: 2,
            farmId: 'f1',
          },
        ]),
      ),
    );
    const { user } = await openCash();
    const list = await openPayables(user);
    await list.findByText('Qonaqkənddən');
    const chip = rowOf(list, 'Qonaqkənddən').getByRole('button', { name: TITLE });
    expect(chip).toHaveTextContent('həftə: B.e, C. · növbəti 07.12.2026');
    await user.click(chip);
    expect(await screen.findByText('Qonaqkənddən — qrafik: 2 həftəlik')).toBeVisible();
    expect(puts).toHaveLength(1);
    expect(WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-qonaqkend')?.payPeriod).toBe(
      'BIWEEKLY',
    );
  });
});

describe('T4 B1-11, B1-12: read-only roles and «Bütün bağlar» get text, failures keep the label', () => {
  test('B1-11: Mühasib and Menecer see the label as text, no button', async () => {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az']) {
      cleanup();
      const { user } = await openCash(email);
      const list = await openPayables(user);
      await list.findByText('Həmyəlidən gələnlər');
      const row = rowOf(list, 'Həmyəlidən gələnlər');
      expect(row.getByText(/^həftəlik · C\. · növbəti /)).toBeVisible();
      expect(row.queryByRole('button', { name: TITLE })).toBeNull();
    }
  });

  test('B1-11: under «Bütün bağlar» the Sahib sees text, no button', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    const list = await openPayables(user);
    const names = await list.findAllByText('Həmyəlidən gələnlər');
    const row = within(names[0]!.closest('[data-row]') as HTMLElement);
    expect(row.getByText(/^həftəlik · C\. · növbəti /)).toBeVisible();
    expect(list.queryByRole('button', { name: TITLE })).toBeNull();
  });

  test('B1-12: a 403 and a 500 toast the error and keep the label', async () => {
    let status = 403;
    server.use(
      http.put(`${v1}/worker-categories/:id/pay-period`, () =>
        HttpResponse.json(
          status === 403
            ? { error: { code: 'FORBIDDEN_SCOPE', message: 'No' } }
            : { error: { code: 'INTERNAL', message: 'Boom' } },
          { status },
        ),
      ),
    );
    const { user } = await openCash();
    const list = await openPayables(user);
    await list.findByText('Həmyəlidən gələnlər');
    const chip = () => rowOf(list, 'Həmyəlidən gələnlər').getByRole('button', { name: TITLE });
    await user.click(chip());
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeVisible();
    expect(chip().textContent).toMatch(/^həftəlik · C\. /);
    await waitFor(() => expect(chip()).toBeEnabled());
    status = 500;
    await user.click(chip());
    expect(await screen.findByText(t('common.errors.generic'))).toBeVisible();
    expect(chip().textContent).toMatch(/^həftəlik · C\. /);
  });
});
