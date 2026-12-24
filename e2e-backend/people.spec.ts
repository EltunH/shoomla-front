import { expect, test } from '@playwright/test';
import {
  az,
  day,
  money,
  newFarm,
  put,
  shows,
  shownDay,
  signIn,
  signInApi,
  starts,
  sum,
  TAG,
} from './helpers';

// Chain 3, the people of an orchard for one day and one month, by hand, in qəpik (BE = the backend repo):
//   the day: the monthly worker, 4 heads of crew 1 and 2 of crew 2 came
//   job 1, day wages: 2 × 3 000 of crew 1 + 1 × 4 000 of crew 2 = 10 000, ONE wage with two shares, 6 000 and 4 000
//     (BE test/finance/wage-shares.spec.ts «a completed row of two crews owes each its share»)
//   job 2, piece work: 10 rows × 1,01 = 1 010 by 2 : 1 heads = 673,33 / 336,67 → 673 / 337, the odd qəpik to the larger
//     rest (the same file, «a piece-paid row ... two share it by headcount»)
//   crew 1 has 6 673, crew 2 has 4 337; 2 000 paid to crew 1 closes its own oldest share alone: 4 000 of 6 000 is left
//   salary 50 000: 10 000 was an advance, 20 000 is paid with it, 20 000 is left, then paid
//   corrected: the three payments, then the salary are voided; 45 000 is booked as a debt
//   the end: expense 10 000 + 1 010 + 45 000 = 56 010, owed 9 010 in wages + 45 000; cash 1 000 000 − 2 000 = 998 000
test('people: attendance, day and piece wages of two crews, the month’s salary', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const farm = await newFarm(api, `BS5 İnsanlar ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = (path: string, body: object) =>
    api.create<{ id: string }>(path, { farmId: farm.id, ...body });

  try {
    const apple = (await api.list<{ id: string; systemKey: string | null }>(`/products?${F}`)).find(
      (row) => row.systemKey === 'APPLE',
    );
    await make('/parcels', {
      ...{ productId: apple?.id, rowSpacingCm: 400, treeSpacingCm: 200 },
      rowGroups: [{ rowCount: 10, lengthCm: 10_000 }],
      startPoint: 'qapı',
    });
    const crewOf = async (name: string, rate: number) => ({
      name,
      ...(await make('/worker-categories', {
        ...{ name, payType: 'DAILY', rate },
        paySchedule: { everyDays: 7, startOn: day() },
      })),
    });
    const crew1 = await crewOf(`BS5 Budaçı ${TAG}`, 3_000);
    const crew2 = await crewOf(`BS5 Fəhlə ${TAG}`, 4_000);
    const ali = `BS5 Əli ${TAG}`;
    const { id: aliId } = await make('/employees', { name: ali, gender: 'MALE', salary: 50_000 });
    await make('/cash-operations', { op: 'OPENING', amount: 1_000_000, businessDate: day() });
    const [payer] = await api.get<{ id: string; name: string }[]>(
      `/users/cash-persons?${F}&direction=OUT`,
    );
    if (!payer) throw new Error('nobody may pay from the box');

    const wagesOf = (categoryId: string) =>
      api.list<{ eventId: string; docNo: string; amount: number; open: number }>(
        `/balances/wages?${F}&categoryId=${categoryId}`,
      );
    /** Each figure from its own page and from the dashboard. A person's balance below zero is an advance. */
    const figures = async () => {
      const board = await api.get<{
        cash: number;
        expense: number;
        payable: { wages: number; employees: number };
        receivable: { employeeAdvances: number };
      }>(`/dashboard/summary?${F}`);
      const cash = (await api.get<{ farmId: string; balance: number }[]>('/accounts/cash')).find(
        (row) => row.farmId === farm.id,
      )?.balance;
      const crews = await api.get<{ categoryId: string; balance: number }[]>(
        `/balances/wages/categories?${F}`,
      );
      const of = (id: string) => crews.find((row) => row.categoryId === id)?.balance ?? 0;
      const person = await api.get<{ balance: number }>(`/balances/employees/${aliId}?${F}`);
      const spent = await api.get<{ total: number }>(
        `/finance/summary?${F}&kind=EXPENSE&year=${day().slice(0, 4)}`,
      );
      return {
        cash: [cash, board.cash],
        crews: [of(crew1.id), of(crew2.id), board.payable.wages],
        person: [person.balance, board.payable.employees - board.receivable.employeeAdvances],
        expense: [spent.total, board.expense],
      };
    };
    let now = { cash: 1_000_000, crew1: 0, crew2: 0, person: 0, expense: 0 };
    const moved = async (name: string, change: Partial<typeof now> = {}) => {
      const next = { ...now };
      for (const [key, by] of Object.entries(change)) next[key as keyof typeof now] += by;
      now = next;
      expect.soft(await figures(), name).toEqual({
        cash: [now.cash, now.cash],
        crews: [now.crew1, now.crew2, now.crew1 + now.crew2],
        person: [now.person, now.person],
        expense: [now.expense, now.expense],
      });
    };
    await moved('only the opening');

    const ui = await signIn(browser, 'sahib', farm.id);
    const { page, dialog } = ui;
    const main = page.locator('main');
    const f = az.fieldWork;
    const at = f.attendance;
    const fi = az.finance;
    const sal = fi.salary;
    const openAttendance = async () => {
      await ui.open('/field-work');
      await page.getByRole('button', { name: f.tabs.attendance, exact: true }).click();
      await page.getByText(at.todayTitle).waitFor();
    };

    await test.step('who came today', async () => {
      await openAttendance();
      await page.getByRole('button', { name: at.write, exact: true }).click();
      await dialog.getByLabel(at.day, { exact: true }).fill(day());
      await ui.press(az.common.actions.clear);
      await dialog.getByLabel(at.staffSearch).fill(ali);
      await dialog.getByLabel(at.staffSearch).press('Enter');
      await dialog
        .getByRole('button', { name: az.common.actions.close, exact: true })
        .last()
        .click();
      while (await dialog.getByRole('button', { name: at.removeCrew }).count())
        await dialog.getByRole('button', { name: at.removeCrew }).first().click();
      for (const [crew, count] of [
        [crew1, '4'],
        [crew2, '2'],
      ] as const) {
        await ui.press(at.addCrew);
        await dialog.getByRole('combobox').last().selectOption(crew.id);
        await dialog.getByLabel(at.count, { exact: true }).last().fill(count);
      }
      await ui.save(at.save);
      const [record] = await api.get<
        { staffIds: string[]; crews: { categoryId: string; count: number }[] }[]
      >(`/attendance-days?${F}&from=${day()}&to=${day()}`);
      expect.soft(record?.staffIds).toEqual([aliId]);
      expect
        .soft(Object.fromEntries((record?.crews ?? []).map((row) => [row.categoryId, row.count])))
        .toEqual({ [crew1.id]: 4, [crew2.id]: 2 });
      await moved('attendance alone owes nothing');
    });

    /** «Budama» of the whole kvartal by 2 heads of crew 1 and 1 of crew 2, planned and completed. */
    const job = async (rate?: string) => {
      const list = () => api.list<{ id: string; docNo: string }>(`/work-entries?${F}`);
      const before = (await list()).map((row) => row.id);
      await ui.open('/field-work');
      await page.getByRole('button', { name: f.add }).first().click();
      await ui.pick(f.plan.category, crew1.name);
      await ui.field(f.plan.headcount).fill('2');
      await ui.press(f.plan.addWorker);
      await ui.pick(f.plan.category, crew2.name);
      await ui.field(f.plan.headcount).fill('1');
      await ui.pick(put(f.plan.parcel, { term: 'kvartal' }), 'Alma');
      await ui.pick(f.plan.task, 'Budama');
      if (rate) {
        await ui.press(f.plan.payPiece);
        await ui.field(put(f.plan.pieceRate, { task: 'Budama' })).fill(rate);
      }
      await ui.save(az.common.actions.save);
      const entry = (await list()).find((row) => !before.includes(row.id));
      if (!entry) throw new Error('no job');
      await moved('a plan costs nothing');
      const c = f.complete;
      await ui.open('/field-work');
      await page
        .locator('tr', { hasText: entry.docNo })
        .getByRole('button', { name: f.journal.complete })
        .click();
      await dialog.getByText(c.factNote).waitFor();
      await ui.field(c.actual).fill('10');
      await ui.button(c.payable).click();
      await ui.pick(c.assignedBy, ali);
      await ui.save(c.submit);
      return entry;
    };
    const openPayable = () => ui.open('/finance?tab=cash&section=payable');

    await test.step('one day wage shared by two brigades', async () => {
      const entry = await job();
      await moved('each brigade its share', { crew1: 6_000, crew2: 4_000, expense: 10_000 });
      for (const [crew, share] of [
        [crew1, 6_000],
        [crew2, 4_000],
      ] as const)
        expect
          .soft((await wagesOf(crew.id)).map((row) => [row.docNo, row.open]))
          .toEqual([[entry.docNo, share]]);
      await openPayable();
      await shows(ui, main, [crew1.name, money(6_000), crew2.name, money(4_000)]);
    });

    await test.step('piece work of the same two brigades', async () => {
      const entry = await job('1,01');
      await moved('by heads, to the qəpik', { crew1: 673, crew2: 337, expense: 1_010 });
      await openPayable();
      await shows(ui, main, [money(6_673), money(4_337)]);
      await ui.open('/field-work');
      await shows(ui, page.locator('tr', { hasText: entry.docNo }), [money(1_010)]);
    });

    await test.step('the month sheet: days by person, heads and pay by category', async () => {
      const sheet = await api.get<{
        staff: { employeeId: string; cameDays: number }[];
        dayWage: { categoryId: string; headDays: number; earned: number }[];
      }>(`/work-entries/attendance?${F}&month=${day().slice(0, 7)}`);
      expect.soft(sheet.staff.map((row) => [row.employeeId, row.cameDays])).toEqual([[aliId, 1]]);
      const byCrew = (id: string) => {
        const rows = sheet.dayWage.filter((row) => row.categoryId === id);
        return [sum(rows, (row) => row.headDays), sum(rows, (row) => row.earned)];
      };
      // A piece-paid day counts its heads and earns no day wage: the owner's decision W8-30 a (vault 3.06-field-work.md:85,
      // CAVAB-GOZLEYIR.md:83), pinned by BE test/field-work/work-entries-piece.spec.ts:839. So 2 + 2 and 1 + 1 heads, and
      // the day wages alone; the piece pay stands in the job and in the debts above.
      expect.soft([byCrew(crew1.id), byCrew(crew2.id)]).toEqual([
        [4, 6_000],
        [2, 4_000],
      ]);
      await openAttendance();
      const section = (title: string) =>
        page.locator('section', { has: page.getByRole('heading', { name: title }) }).last();
      await shows(ui, section(at.staffTitle), [ali, '1 gün gəlib']);
      await shows(ui, section(at.crewTitle), [
        crew1.name,
        '4 adam-gün',
        money(6_000),
        crew2.name,
        '2 adam-gün',
        money(4_000),
      ]);
      await shows(ui, section(at.dayTitle), [shownDay(day()), `${crew1.name} — kişi × 4`]);
    });

    await test.step('a part paid to one brigade leaves the other’s share alone', async () => {
      const pay = fi.payment;
      await openPayable();
      await page
        .getByRole('button', { name: put(pay.titleOut, { party: crew1.name }) })
        .first()
        .click();
      await expect(dialog.locator('li')).toHaveCount(2);
      await ui.field(pay.amount).fill('20');
      await ui.pick(pay.assignedBy, ali);
      if ((await dialog.getByRole('combobox', { name: starts(pay.paidBy) }).inputValue()) === '')
        await ui.pick(pay.paidBy, payer.name);
      await ui.save(pay.save);
      await moved('20 ₼ to brigade 1', { cash: -2_000, crew1: -2_000 });
      expect
        .soft((await wagesOf(crew1.id)).map((row) => row.open).toSorted((a, b) => a - b))
        .toEqual([673, 4_000]);
      expect
        .soft((await wagesOf(crew2.id)).map((row) => row.open).toSorted((a, b) => a - b))
        .toEqual([337, 4_000]);
      await openPayable();
      await shows(ui, main, [money(4_673), money(4_337)]);
    });

    // ---- the salary
    const month = day().slice(0, 7);
    const salary = async () => {
      const row = (
        await api.list<{
          employeeId: string;
          booked: {
            eventId: string;
            docNo: string;
            amount: number;
            state: string;
            remaining: number;
          } | null;
        }>(`/finance/salaries?${F}&month=${month}`)
      ).find((one) => one.employeeId === aliId);
      return row?.booked;
    };
    const mine = dialog.locator('div.border-b').filter({ hasText: ali }).first();
    const openSalary = async () => {
      await ui.open('/finance?tab=opex');
      await page.getByRole('button', { name: fi.expenses.calculateSalary }).click();
      await dialog.getByText(ali, { exact: true }).waitFor();
    };
    const fillSalary = async () => {
      await openSalary();
      // Asked before the month's last day.
      const early = dialog.getByRole('textbox', { name: sal.earlyReason });
      if (await early.count()) await early.fill(`BS5 tez hesablanır ${TAG}`);
      await ui.pick(sal.assignedBy, ali);
    };
    const pickPayer = async (label: string) => {
      const box = dialog.getByRole('combobox', { name: starts(label) });
      if ((await box.count()) && (await box.inputValue()) === '') await ui.pick(label, payer.name);
    };

    await test.step('an advance, then the salary with a part of it paid', async () => {
      // No form of the app gives a person money ahead: the advance comes through the API, the salary uses it.
      await make('/payments/employees', {
        ...{ employeeId: aliId, businessDate: day(), amount: 10_000 },
        ...{ assignedById: aliId, paidById: payer.id },
      });
      await moved('the advance', { cash: -10_000, person: -10_000 });
      await fillSalary();
      await shows(ui, dialog, [put(sal.advance, { amount: '100 ₼', kassa: '400 ₼' })]);
      await mine.getByRole('button', { name: sal.partOpen }).click();
      await mine.getByRole('textbox', { name: sal.paidNow }).fill('200');
      await pickPayer(sal.executedBy);
      await shows(ui, dialog, [put(sal.partDebt, { amount: '200 ₼' })]);
      await ui.save(sal.confirm);
      await moved('500 ₼ booked: 100 ahead, 200 now', {
        cash: -20_000,
        person: 30_000,
        expense: 50_000,
      });
      expect
        .soft(await salary())
        .toMatchObject({ amount: 50_000, state: 'PARTIAL', remaining: 20_000 });
    });

    await test.step('the rest is paid; the month is booked once', async () => {
      await openSalary();
      await mine.getByRole('button', { name: put(sal.payRemaining, { amount: '200 ₼' }) }).click();
      await page
        .getByRole('dialog', { name: starts(put(fi.payment.titleOut, { party: ali })) })
        .waitFor();
      await ui.pick(fi.payment.assignedBy, ali);
      await pickPayer(fi.payment.paidBy);
      await ui.save(fi.payment.save);
      await moved('200 ₼', { cash: -20_000, person: -20_000 });
      expect.soft(await salary()).toMatchObject({ state: 'SETTLED', remaining: 0 });
      expect
        .soft(
          await api.why('/finance/salaries/calculate', {
            ...{ clientUuid: crypto.randomUUID(), farmId: farm.id, month, assignedById: aliId },
            ...{ earlyReason: 'BS5 təkrar', rows: [{ employeeId: aliId }] },
          }),
        )
        .toEqual([409, 'DUPLICATE']);
    });

    await test.step('corrected: the payments and the salary are voided, another amount is booked', async () => {
      const first = await salary();
      if (!first) throw new Error('no salary');
      const reason = `BS5 səhv ${TAG}`;
      const openVoid = async () => {
        await ui.open('/finance?tab=opex');
        await page.getByLabel(fi.expenses.searchLabel).fill(first.docNo);
        await page
          .getByRole('button', { name: put(fi.expenses.voidOf, { docNo: first.docNo }) })
          .first()
          .click();
      };
      const paid = (
        await api.list<{
          docNo: string;
          amount: number;
          status: string;
          employeeId: string | null;
        }>(`/payments?${F}`)
      ).filter((row) => row.status === 'CONFIRMED' && row.employeeId === aliId);
      expect.soft(sum(paid, (row) => row.amount)).toBe(50_000);
      // The payment written with the salary names it, and holds it (BE payment-writer.service.ts:127, named-debt.helper.ts:21-31).
      await openVoid();
      await dialog.getByRole('textbox').fill(reason);
      ui.allow(['423 cancel']);
      await ui.press(fi.voidPayment.confirm);
      await expect
        .soft(
          page.getByText(
            new RegExp(paid.map(({ docNo }) => put(fi.voidExpense.paidBlock, { docNo })).join('|')),
          ),
        )
        .toBeVisible();
      ui.allow([]);
      await moved('refused, nothing moved');
      for (const { docNo } of paid) {
        await ui.open('/finance?tab=cash');
        await page
          .getByRole('button', { name: put(fi.voidPayment.button, { docNo }) })
          .first()
          .click();
        await dialog.getByRole('textbox').fill(reason);
        await ui.save(fi.voidPayment.confirm);
      }
      await moved('the money is back', { cash: 50_000, person: 50_000 });
      await openVoid();
      await dialog.getByRole('textbox').fill(reason);
      await ui.save(fi.voidPayment.confirm);
      await moved('no salary', { person: -50_000, expense: -50_000 });

      await fillSalary();
      await mine.getByRole('textbox', { name: put(sal.amount, { name: ali }) }).fill('450');
      await expect.soft(ui.button(sal.confirm), 'another amount needs its reason').toBeDisabled();
      await dialog.getByRole('textbox', { name: starts(sal.reason) }).fill('BS5 yarım ay');
      await mine.getByRole('button', { name: sal.owed }).click();
      await ui.save(sal.confirm);
      await moved('450 ₼ owed', { person: 45_000, expense: 45_000 });
      expect.soft(await salary()).toMatchObject({ amount: 45_000, state: 'OWED' });
    });

    await test.step('the screens say the same at the end', async () => {
      expect
        .soft(now)
        .toEqual({ cash: 998_000, crew1: 4_673, crew2: 4_337, person: 45_000, expense: 56_010 });
      await openPayable();
      await shows(ui, main, [money(998_000), money(4_673), money(4_337), money(45_000)]);
      await ui.open('/finance?tab=opex');
      await shows(ui, main, [money(56_010)]);
    });
    expect(ui.problems).toEqual([]);
  } finally {
    await farm.archive();
  }
});
