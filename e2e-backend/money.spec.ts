import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  az,
  day,
  farmNamed,
  money,
  newFarm,
  plain,
  put,
  shows,
  shownDay,
  signIn,
  signInApi,
  starts,
  sum,
  TAG,
} from './helpers';

// Chain 2, the money of a new orchard, by hand, in qəpik. What each record moves: the backend's own scenarios,
// test/scenarios/income-links-dates.spec.ts (expense, payment, voids, a count short) and inter-farm.spec.ts (a transfer).
//   the box opens with 100 000; an old debt to the supplier 1 500 (no cash, no expense)
//   expenses: 1 234 in cash, 5 000 on credit, 700 as an old record (counted in the year, moves no money)
//   of the 6 500 owed 2 000 is paid, then the rest 4 500; the second payment is voided; the cash expense is voided
//   capital 8 000 in cash; the box is counted 200 short; 500 goes to the second orchard as a debt
//   the end: cash 100 000 − 2 000 − 8 000 − 200 − 500 = 89 300, owed 4 500, the year's expense 5 000 + 700 = 5 700
const SECOND = 'Demo Bağı 2';

test('money: opening, expenses, payments, voids, capital, count, transfer, one figure everywhere', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const other = await farmNamed(api, SECOND);
  const farm = await newFarm(api, `BS5 Pul ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = (path: string, body: object) =>
    api.create<{ id: string }>(path, { farmId: farm.id, ...body });
  let transferId = '';

  try {
    const S = `BS5 Satıcı ${TAG}`;
    const supplier = await make('/parties', { name: S, type: 'SUPPLIER' });
    const boss = `BS5 Usta ${TAG}`;
    const chief = await make('/employees', { name: boss, gender: 'MALE', salary: 50_000 });
    const spend = `BS5 Xərc ${TAG}`;
    await make('/fin-categories', { name: spend, type: 'EXPENSE' });
    const invest = `BS5 Qoyuluş ${TAG}`;
    await make('/fin-categories', { name: invest, type: 'CAPEX' });
    // Money leaves the box by the signed-in user's own hand.
    const hand = (
      await api.get<{ id: string; name: string }[]>(`/users/cash-persons?${F}&direction=OUT`)
    )[0];
    if (!hand) throw new Error('nobody may pay from the box');
    const payer = hand.name;

    interface Event {
      id: string;
      docNo: string;
      amount: number;
      status: string;
    }
    interface Summary {
      cash: number;
      payable: { parties: number; interFarm: number };
      receivable: { parties: number; interFarm: number };
      income: number;
      expense: number;
      profit: number;
      capexAllYears: number;
      lossYear: { count: number };
    }
    const cashOf = async (id: string) =>
      (await api.get<{ farmId: string; balance: number }[]>('/accounts/cash')).find(
        (row) => row.farmId === id,
      )?.balance ?? 0;
    interface Pair {
      debtorFarmId: string;
      creditorFarmId: string;
      amount: number;
    }
    /** What the second orchard owes this one, as the given orchard's page tells it. */
    const owedBySecond = async (id: string) => {
      const { receivable, payable } = await api.get<{ receivable: Pair[]; payable: Pair[] }>(
        `/inter-farm?farmId=${id}`,
      );
      return sum(
        [...receivable, ...payable].filter(
          (row) => row.debtorFarmId === other.id && row.creditorFarmId === farm.id,
        ),
        (row) => row.amount,
      );
    };
    /** Each figure from its own page and from the dashboard: the two must agree. */
    const figures = async () => {
      const board = await api.get<Summary>(`/dashboard/summary?${F}`);
      const party = await api.get<{ balance: number }>(`/balances/${supplier.id}?${F}`);
      const spent = await api.get<{ total: number }>(
        `/finance/summary?${F}&kind=EXPENSE&year=${day().slice(0, 4)}`,
      );
      const capital = (await api.list<Event>(`/finance/events?${F}&kind=CAPEX`)).filter(
        (row) => row.status !== 'VOID',
      );
      const book = (
        await api.list<{ status: string; direction: string; amount: number }>(
          `/accounts/cashbook?${F}`,
        )
      ).filter((row) => row.status === 'CONFIRMED');
      return {
        cash: [
          await cashOf(farm.id),
          board.cash,
          sum(book, (row) => (row.direction === 'IN' ? row.amount : -row.amount)),
        ],
        // The board sums the balances by sign: an advance stands on its other side.
        owed: [party.balance, board.payable.parties - board.receivable.parties],
        expense: [spent.total, board.expense, 0 - board.profit],
        capital: [sum(capital, (row) => row.amount), board.capexAllYears],
        second: [
          await owedBySecond(farm.id),
          await owedBySecond(other.id),
          board.receivable.interFarm,
        ],
      };
    };
    let now = { cash: 0, owed: 0, expense: 0, capital: 0, second: 0 };
    const moved = async (name: string, change: Partial<typeof now> = {}) => {
      const next = { ...now };
      for (const [key, by] of Object.entries(change)) next[key as keyof typeof now] += by;
      now = next;
      const three = (value: number) => [value, value, value];
      expect.soft(await figures(), name).toEqual({
        cash: three(now.cash),
        owed: [now.owed, now.owed],
        expense: three(now.expense),
        capital: [now.capital, now.capital],
        second: three(now.second),
      });
    };
    await moved('a new orchard is empty');

    const ui = await signIn(browser, 'sahib', farm.id);
    const { page, dialog } = ui;
    const fi = az.finance;
    const ex = fi.expenseForm;
    const co = fi.cashOp;
    const openForm = async (tab: 'opex' | 'capex' | 'cash') => {
      await ui.open(`/finance?tab=${tab}`);
      await page.getByRole('button', { name: fi.tabs[tab].action, exact: true }).click();
      await dialog.waitFor();
    };
    const type = (label: string, text: string) =>
      dialog
        .getByRole('textbox', { name: starts(label) })
        .first()
        .fill(text);
    const operation = async (op: string, amount: string, more: () => Promise<void>) => {
      await openForm('cash');
      await dialog.getByRole('combobox', { name: starts(co.kind) }).selectOption(op);
      await type(fi.payment.amount, amount);
      await more();
      await ui.save(co.save);
    };
    const events = () => api.list<Event>(`/finance/events?${F}&kind=EXPENSE`);
    const payments = async () =>
      (
        await api.list<{ id: string; docNo: string; amount: number; status: string }>(
          `/payments?${F}`,
        )
      ).filter((row) => row.status === 'CONFIRMED');

    await test.step('the box opens once', async () => {
      await operation('OPENING', '1000', async () => {
        const box = dialog.getByRole('combobox', { name: starts(fi.payment.receivedBy) });
        if ((await box.count()) && (await box.inputValue()) === '')
          await ui.pick(fi.payment.receivedBy, payer);
      });
      await moved('1 000 ₼', { cash: 100_000 });
      await openForm('cash');
      await expect
        .soft(
          dialog
            .getByRole('combobox', { name: starts(co.kind) })
            .locator('option', { hasText: co.ops.OPENING.label }),
        )
        .toHaveCount(0);
    });

    await test.step('what was owed before the system', async () => {
      const o = fi.opening;
      await ui.open('/finance?tab=cash&section=payable');
      await page.getByRole('button', { name: o.button }).first().click();
      await ui.press(o.out);
      await dialog.getByLabel(starts(o.partyOut)).last().selectOption({ label: S });
      await ui.field(o.amount).fill('15');
      await ui.press(o.save);
      await expect(page.getByText(o.saved)).toBeVisible();
      await moved('a debt, no cash, no expense', { owed: 1_500 });
    });

    const expense = async (amount: string, pay: 'PAID' | 'OWED' | 'RETRO') => {
      await openForm('opex');
      await ui.pick(ex.category, spend);
      await ui.pick(ex.party, S);
      await type(ex.amount, amount);
      await ui.button(ex.pay[pay]).click();
      if (pay !== 'RETRO') await ui.pick(co.assignedBy, boss);
      if (pay === 'PAID') await ui.pick(fi.payment.paidBy, payer);
      await ui.save(ex.save);
    };
    await test.step('three expenses: in cash, on credit, an old record', async () => {
      await expense('12,34', 'PAID');
      await moved('in cash', { cash: -1_234, expense: 1_234 });
      await expense('50', 'OWED');
      await moved('on credit', { owed: 5_000, expense: 5_000 });
      await expense('7', 'RETRO');
      await moved('the old record moves no money', { expense: 700 });
    });

    /** «Ödə» on the supplier; no amount is the whole debt, as the form fills it. */
    const pay = async (offered: string, amount?: string) => {
      await ui.open('/finance?tab=cash&section=payable');
      await page
        .getByRole('button', { name: put(fi.payment.titleOut, { party: S }) })
        .first()
        .click();
      await expect(ui.field(fi.payment.amount)).toHaveValue(offered);
      if (amount) await ui.field(fi.payment.amount).fill(amount);
      await ui.pick(fi.payment.assignedBy, boss);
      const box = dialog.getByRole('combobox', { name: starts(fi.payment.paidBy) });
      if ((await box.inputValue()) === '') await ui.pick(fi.payment.paidBy, payer);
      await ui.save(fi.payment.save);
    };
    await test.step('a part is paid, then the rest', async () => {
      await pay('65', '20');
      await moved('20 ₼', { cash: -2_000, owed: -2_000 });
      await pay('45');
      await moved('the rest', { cash: -4_500, owed: -4_500 });
      await ui.open('/finance?tab=cash&section=payable');
      await expect
        .soft(page.getByRole('button', { name: put(fi.payment.titleOut, { party: S }) }))
        .toHaveCount(0);
    });

    await test.step('the second payment is voided: its debt is open again', async () => {
      const rest = (await payments()).find((row) => row.amount === 4_500);
      if (!rest) throw new Error('no second payment');
      await ui.open('/finance?tab=cash');
      await page
        .getByRole('button', { name: put(fi.voidPayment.button, { docNo: rest.docNo }) })
        .first()
        .click();
      await dialog.getByRole('textbox').fill(`BS5 səhv ${TAG}`);
      await ui.save(fi.voidPayment.confirm);
      await moved('voided', { cash: 4_500, owed: 4_500 });
    });

    await test.step('expenses are voided: the cash one gives its money back, a partly paid one leaves an advance', async () => {
      const rows = await events();
      const cash = rows.find((row) => row.amount === 1_234);
      const credit = rows.find((row) => row.amount === 5_000);
      if (!cash || !credit) throw new Error('no expense');
      const openVoid = async (docNo: string) => {
        await ui.open('/finance?tab=opex');
        await page.getByLabel(fi.expenses.searchLabel).fill(docNo);
        await page
          .getByRole('button', { name: put(fi.expenses.voidOf, { docNo }) })
          .first()
          .click();
      };
      const confirm = async (docNo: string) => {
        await openVoid(docNo);
        await dialog.getByRole('textbox').fill(`BS5 səhv ${TAG}`);
        await ui.save(fi.voidPayment.confirm);
      };
      await confirm(cash.docNo);
      await moved('the cash expense is void', { cash: 1_234, expense: -1_234 });
      // 2 000 paid: 1 500 on the old debt (the oldest first), 500 on this one. The payment names no record, so the debt may
      // go and its share becomes the supplier's advance (BE named-debt.helper.ts:8-10): 4 500 − 5 000 = −500.
      await confirm(credit.docNo);
      await moved('the supplier holds an advance', { owed: -5_000, expense: -5_000 });
      await expense('50', 'OWED');
      await moved('the next debt takes the advance', { owed: 5_000, expense: 5_000 });

      // A payment that names the debt holds it, until it is voided itself (BE named-debt.helper.ts:21-31).
      const named = (await events()).find((row) => row.amount === 5_000 && row.status !== 'VOID');
      if (!named) throw new Error('no second expense');
      const { id } = await make('/payments', {
        ...{ direction: 'OUT', partyId: supplier.id, amount: 100, businessDate: day() },
        ...{ assignedById: chief.id, paidById: hand.id, targets: [{ eventId: named.id }] },
      });
      await moved('1 ₼ by name', { cash: -100, owed: -100 });
      const by = (await payments()).find((row) => row.id === id);
      await openVoid(named.docNo);
      await dialog.getByRole('textbox').fill(`BS5 səhv ${TAG}`);
      ui.allow(['423 cancel']);
      await ui.press(fi.voidPayment.confirm);
      await expect
        .soft(page.getByText(put(fi.voidExpense.paidBlock, { docNo: by?.docNo ?? '?' })))
        .toBeVisible();
      await expect.soft(ui.button(fi.voidPayment.confirm)).toBeDisabled();
      ui.allow([]);
      await moved('refused, nothing moved');
      await api.send('POST', `/payments/${id}/cancel`, {
        farmId: farm.id,
        reason: 'BS5 geri',
      });
      await moved('the payment by name is void', { cash: 100, owed: 100 });
    });

    await test.step('capital in cash', async () => {
      await openForm('capex');
      await ui.pick(ex.category, invest);
      await type(ex.amount, '80');
      await ui.pick(co.assignedBy, boss);
      await ui.pick(fi.payment.paidBy, payer);
      await ui.save(fi.capexForm.save);
      await moved('no expense of the year', { cash: -8_000, capital: 8_000 });
    });

    await test.step('the box is counted 2 ₼ short', async () => {
      await ui.open('/finance?tab=cash');
      await page.getByRole('button', { name: fi.cash.count }).first().click();
      await dialog.locator('#count-amount').fill(String((now.cash - 200) / 100).replace('.', ','));
      await dialog.locator('#count-reason').fill(`BS5 əskik ${TAG}`);
      await ui.save(fi.count.confirm);
      await moved('the box holds what was counted', { cash: -200 });
      const box = (
        await api.get<{ farmId: string; lastCount: { difference: number } | null }[]>(
          '/accounts/cash',
        )
      ).find((row) => row.farmId === farm.id);
      expect.soft(box?.lastCount).toEqual({ businessDate: day(), difference: -200 });
    });

    await test.step('5 ₼ to the second orchard, and its other side', async () => {
      const there = await cashOf(other.id);
      await operation('TRANSFER', '5', async () => {
        await ui.button(co.send).click();
        await dialog.getByRole('combobox', { name: starts(co.otherFarm) }).selectOption(other.id);
        await ui.pick(co.assignedBy, boss);
        await ui.pick(fi.payment.paidBy, payer);
      });
      transferId =
        (await api.list<{ id: string }>(`/cash-operations?${F}&op=TRANSFER&status=CONFIRMED`))[0]
          ?.id ?? '';
      await moved('sent as a debt', { cash: -500, second: 500 });
      expect.soft((await cashOf(other.id)) - there).toBe(500);
      const seen = await signIn(browser, 'sahib', other.id);
      await seen.open('/finance?tab=cash&section=inter-payable');
      await seen.page
        .getByRole('button', { name: starts(fi.balances.payableInterFarm) })
        .first()
        .click();
      await shows(seen, seen.page.locator('main'), [farm.name, money(500)]);
      await seen.page.context().close();
    });

    await test.step('the dashboard, the Finance tabs and the file say the same', async () => {
      expect
        .soft(now)
        .toEqual({ cash: 89_300, owed: 4_500, expense: 5_700, capital: 8_000, second: 500 });
      const main = page.locator('main');
      const b = az.dashboard;
      await ui.open('/');
      // «Olacaq pul» = cash + what is owed to it − what it owes (dashboard-summary-response.dto.ts `expected`).
      const expected = 89_300 + 500 - 4_500;
      await shows(ui, main, [
        `${b.hero.cash} ${money(89_300)}`,
        money(expected),
        money(-5_700).replace('-', ''),
        money(8_000),
        money(4_500),
      ]);
      await ui.open('/finance?tab=opex');
      await shows(ui, main, [fi.expenses.total, money(5_700)]);
      await ui.open('/finance?tab=capex');
      await shows(ui, main, [fi.capex.recorded, money(8_000)]);
      await ui.open('/finance?tab=cash&section=payable');
      await shows(ui, main, [money(89_300), money(4_500), money(500)]);

      await page.getByRole('button', { name: az.finance.export, exact: true }).first().click();
      await dialog.waitFor();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        ui.press(az.exports.download),
      ]);
      const cells = readFileSync(await download.path(), 'utf8')
        .replace(/^\ufeff/, '')
        .trim()
        .split(/\r?\n/)
        .slice(1)
        .map((line) => [...line.matchAll(/"((?:[^"]|"")*)"/g)].map((cell) => cell[1] ?? ''));
      // Kind, amount and status are columns 2, 7 and 9; a voided record stays, marked «ləğv» (BE finance-sheet.helper.ts:35, :44).
      const inFile = (word: string) =>
        sum(
          cells.filter((row) => row[1]?.startsWith(word) && row[8] === 'aktiv'),
          (row) =>
            Math.round(
              Number(
                plain(row[6] ?? '')
                  .replace(/[^\d,.-]/g, '')
                  .replace(',', '.'),
              ) * 100,
            ),
        );
      expect
        .soft({ expense: inFile('Məsrəf'), capital: inFile('Sərmayə') })
        .toEqual({ expense: 5_700, capital: 8_000 });
      expect.soft(cells.filter((row) => row[1] === 'Məsrəf' && row[8] === 'ləğv')).toHaveLength(2);
      expect.soft(cells.every((row) => row[2] === shownDay(day()))).toBe(true);
    });
    expect(ui.problems).toEqual([]);
  } finally {
    // The second orchard stands where it stood.
    if (transferId)
      await api.send('POST', `/cash-operations/${transferId}/cancel`, {
        farmId: farm.id,
        reason: 'BS5 geri',
      });
    await farm.archive();
  }
});
