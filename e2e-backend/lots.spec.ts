import { expect, test } from '@playwright/test';
import {
  az,
  day,
  fieldWork,
  FRUIT,
  money,
  newFarm,
  orchard,
  put,
  shows,
  signIn,
  signInApi,
  starts,
  sum,
  TAG,
  type Ui,
} from './helpers';

// Chain 6, one sort in two lots and one load out of both, by hand, in qəpik (BE = the backend repo):
//   harvest: 3 people × 25 = 7 500 on 750 + 250 kq = 7,5 q a kilo of either sort
//   own lot: 400 kq of A; bought lot: 200 kq of A × 0,50 = 10 000 on credit, no cost of the season until it is sold
//   one sale of 400 kq × 1,50 = 60 000 in cash: 250 kq out of the own lot, 150 kq out of the bought one
//     its card: 250 × 7,5 = 1 875, 150 × 50 = 7 500, the whole 9 375, net 50 625 = 84,375 % → 84,4 %
//     (BE test/scenarios/purchase-to-season.spec.ts, the LOT lines and marginBp)
//   20 kq go bad, valued 10 ₼: a record of the Ziyan journal alone — it names no lot (BE create-damage-entry-request.dto.ts)
//   the own lot is closed with 150 kq left: a loss of 150 × 7,5 = 1 125 (BE storage-lot.controller.ts, close)
//   then all of it back: the lot reopened, the records voided; only the harvest and its wage stay
const TON = 1_000_000;

test('lots: an own and a bought one, a load out of both, a loss, the voids', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const farm = await newFarm(api, `BS5 Lot ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = <T = { id: string }>(path: string, body: object) =>
    api.create<T>(path, { farmId: farm.id, ...body });

  try {
    const { a, b, crew, boss, season } = await orchard(api, farm.id);
    const seller = `BS5 Qonşu ${TAG}`;
    const sellerId = (await make('/parties', { name: seller, type: 'SUPPLIER' })).id;
    const customer = `BS5 Alıcı ${TAG}`;
    const customerId = (await make('/parties', { name: customer, type: 'CUSTOMER' })).id;
    const receiver = (await api.get<{ name: string }[]>(`/users/cash-persons?${F}&direction=IN`))[0]
      ?.name;
    if (!receiver) throw new Error('nobody may take cash in');

    interface Lot {
      id: string;
      docNo: string;
      isPurchase: boolean;
      status: string;
      quantityGram: number;
      soldGram: number;
      remainingGram: number;
      costPerKgE4: number | null;
    }
    // The page reads two lists: the own lots and the bought ones.
    const lots = async () => [
      ...(await api.get<{ rows: Lot[] }>(`/finance/storage-lots?${F}`)).rows,
      ...(await api.list<Lot & { source: string }>(`/finance/lots?${F}`))
        .filter((row) => row.source === 'PURCHASE')
        .map((row) => ({ ...row, isPurchase: true })),
    ];
    const figures = async () => {
      const cash = await api.get<{ farmId: string; balance: number }[]>('/accounts/cash');
      const parties = await api.list<{ partyId: string; balance: number }>(`/balances?${F}`);
      const board = await api.get<{ income: number; lossYear: { count: number; value: number } }>(
        `/dashboard/summary?${F}`,
      );
      const live = (await lots()).filter((row) => row.status !== 'VOID');
      const left = (isPurchase: boolean) =>
        sum(
          live.filter((row) => row.isPurchase === isPurchase),
          (row) => row.remainingGram / 1_000,
        );
      const of = (id: string) => parties.find((row) => row.partyId === id)?.balance ?? 0;
      return {
        ...{ cash: cash.find((row) => row.farmId === farm.id)?.balance, seller: of(sellerId) },
        ...{ customer: of(customerId), own: left(false), bought: left(true) },
        ...{ income: board.income, losses: board.lossYear.count, lost: board.lossYear.value },
      };
    };
    let now = {
      ...{ cash: 0, seller: 0, customer: 0, own: 0, bought: 0 },
      ...{ income: 0, losses: 0, lost: 0 },
    };
    const moved = async (name: string, change: Partial<typeof now> = {}) => {
      const next = { ...now };
      for (const [key, by] of Object.entries(change)) next[key as keyof typeof now] += by;
      now = next;
      expect.soft(await figures(), name).toEqual(now);
    };
    const maya = async () => {
      const { fruit } = await api.get<{
        fruit: { harvestGram: number; totalAmount: number; costPerKgE4: number };
      }>(`/finance/maya?${F}&seasonId=${season.id}`);
      return [fruit.harvestGram, fruit.totalAmount, fruit.costPerKgE4];
    };
    await moved('a new orchard is empty');

    await test.step('the Menecer writes the harvest', async () => {
      const M = await signIn(browser, 'menecer', farm.id);
      const work = fieldWork(M, api, farm.id, crew);
      const job = await work.plan(az.registry.system.tasks.HARVEST, '3');
      await work.openComplete(job.docNo);
      await work.harvest([
        [a.name, '750'],
        [b.name, '250'],
      ]);
      await work.owed(boss);
      await M.save(az.fieldWork.complete.submit);
      expect.soft(await maya()).toEqual([TON, 7_500, 750]);
      expect.soft(M.problems).toEqual([]);
      await M.page.context().close();
    });

    // The Mühasib keeps the lots and the sales; a Menecer may not write them (BE roles: finance records).
    const ui = await signIn(browser, 'muhasib', farm.id);
    const { page, dialog } = ui;
    const fi = az.finance;
    const l = fi.lotForm;
    const newLot = async (kg: string, more: () => Promise<void>) => {
      await ui.open('/finance?tab=storage-lots');
      await page.getByRole('button', { name: fi.tabs['storage-lots'].action, exact: true }).click();
      await dialog.waitFor();
      await more();
      await page.waitForTimeout(700);
      await ui.button(l.save).click();
      // The new lot opens its own card.
      await page.getByRole('dialog', { name: /^LT-\d+/ }).waitFor();
      await shows(ui, dialog, [`${kg} kq`]);
      await page.keyboard.press('Escape');
    };
    const line = async (kg: string) => {
      await ui.field(l.product).selectOption({ label: FRUIT });
      await ui.pick(put(l.lineVariety, { n: 1 }), a.name);
      await ui.field(put(l.lineKg, { n: 1 })).fill(kg);
    };

    await test.step('400 kq of the harvest into a lot of its own', async () => {
      await newLot('400', async () => {
        await line('400');
        await ui.button(l.placeExternal).click();
        await ui.field(l.externalParty).fill(`BS5 Soyuducu ${TAG}`);
      });
      await moved('put aside, no money', { own: 400 });
    });

    await test.step('200 kq of the same sort bought on credit', async () => {
      await newLot('200', async () => {
        await ui.button(l.sourcePurchase).click();
        await line('200');
        await ui.field(put(l.linePrice, { n: 1 })).fill('0,5');
        await ui.pick(l.seller, seller);
        await ui.field(l.payment).selectOption({ label: l.payCredit });
        await ui.field(l.dueDate).fill(day(10));
        await ui.pick(l.assignedBy, boss);
      });
      await moved('a debt', { seller: 10_000, bought: 200 });
      expect.soft(await maya(), 'no cost of the season').toEqual([TON, 7_500, 750]);
    });
    const [own, bought] = [false, true].map((x) => async () => {
      const row = (await lots()).find((lot) => lot.isPurchase === x);
      if (!row) throw new Error('no lot');
      return row;
    }) as [() => Promise<Lot>, () => Promise<Lot>];

    const s = fi.incomeForm;
    await test.step('one load of 400 kq out of both lots', async () => {
      await ui.open('/finance?tab=income');
      await page.getByRole('button', { name: fi.tabs.income.action, exact: true }).click();
      await ui.pick(s.product, a.name);
      const type = (label: string, text: string) =>
        dialog.getByRole('textbox', { name: starts(label.split(' ')[0] ?? '') }).fill(text);
      await type(s.quantity, '400');
      await type(s.price, '1,5');
      await ui.pick(s.customer, customer);
      // Grown here and bought too: where the fruit comes from must be said.
      await dialog.getByRole('button', { name: s.lots.sourceLot, exact: true }).click();
      for (const [n, lot, kg] of [
        [1, await own(), '250'],
        [2, await bought(), '150'],
      ] as const) {
        const pick = dialog.getByRole('combobox', { name: put(s.lots.lineLot, { n }) });
        if ((await pick.count()) === 0) await ui.button(s.lots.add).click();
        await pick.selectOption(lot.id);
        await dialog.getByRole('textbox', { name: put(s.lots.lineQty, { n }) }).fill(kg);
      }
      await ui.pick(s.receivedBy, receiver);
      await ui.save(s.save);
      await moved('sold in cash', { cash: 60_000, income: 60_000, own: -250, bought: -150 });
    });
    const [sale] = await api.list<{ id: string; docNo: string }>(
      `/finance/events?${F}&kind=INCOME`,
    );
    if (!sale) throw new Error('no sale');

    await test.step('the load’s card: a line of each lot', async () => {
      const card = await api.get<{
        fullCost: number;
        net: number;
        marginBp: number;
        lines: { kind: string; lotDocNo?: string; quantityGram?: number; amount: number }[];
      }>(`/finance/sales/${sale.id}/card?${F}`);
      expect.soft([card.fullCost, card.net, card.marginBp]).toEqual([9_375, 50_625, 8_440]);
      expect
        .soft(
          card.lines
            .map((row) => [row.kind, row.lotDocNo, row.quantityGram, row.amount])
            .sort((x, z) => Number(x[3]) - Number(z[3])),
        )
        .toEqual([
          ['LOT', (await own()).docNo, 250_000, 1_875],
          ['LOT', (await bought()).docNo, 150_000, 7_500],
        ]);
      await ui.open('/finance?tab=shipments');
      await page
        .getByRole('button', { name: put(fi.shipments.openOf, { docNo: sale.docNo }) })
        .first()
        .click();
      await shows(ui, dialog, [
        put(fi.shipments.card.lotName, { docNo: (await own()).docNo }),
        put(fi.shipments.card.lotName, { docNo: (await bought()).docNo }),
        ...[1_875, 7_500, 9_375, 60_000, 50_625].map(money),
      ]);
      await page.keyboard.press('Escape');
    });

    const voidRow = async (tab: 'income' | 'opex', docNo: string) => {
      await ui.open(`/finance?tab=${tab}`);
      if (tab === 'opex') await page.getByLabel(fi.expenses.searchLabel).fill(docNo);
      await page
        .getByRole('button', { name: put(fi.expenses.voidOf, { docNo }) })
        .first()
        .click();
      await dialog.getByRole('textbox').fill(`BS5 səhv ${TAG}`);
    };
    const debtOf = async () => {
      const row = (
        await api.list<{ docNo: string; sourceModule: string | null }>(
          `/finance/events?${F}&kind=EXPENSE`,
        )
      ).find((event) => event.sourceModule === 'lot');
      if (!row) throw new Error('the bought lot wrote no expense');
      return row.docNo;
    };
    await test.step('a bought lot that is sold in part is not voided', async () => {
      await voidRow('opex', await debtOf());
      ui.allow(['423 cancel']);
      await ui.press(fi.voidPayment.confirm);
      await expect.soft(page.getByText(fi.voidExpense.lotSold)).toBeVisible();
      ui.allow([]);
      await moved('refused, nothing moved');
    });

    const w = fi.writeOffForm;
    await test.step('20 kq go bad: a line of the journal, no lot holds less', async () => {
      await ui.open('/finance?tab=write-offs');
      await page
        .getByRole('button', { name: fi.tabs['write-offs'].action, exact: true })
        .first()
        .click();
      await ui.field(w.category).selectOption('PRODUCT');
      await ui.field(w.description).fill(`BS5 çürük alma ${TAG}`);
      await ui.field(w.quantity).fill('20');
      await ui.field(w.unit).selectOption({ label: 'kq' });
      await ui.field(w.value).fill('10');
      await expect.soft(ui.button(w.save), 'a loss waits for its reason').toBeDisabled();
      await ui.field(w.reason).fill(`BS5 soyuducu ${TAG}`);
      await ui.save(w.save);
      await moved('a loss, no money', { losses: 1, lost: 1_000 });
    });

    // ---- the Sahib closes the lot; no other role may
    const owner = await signIn(browser, 'sahib', farm.id);
    const c = fi.lots;
    const openLot = async (on: Ui) => {
      await on.open('/finance?tab=storage-lots');
      const { docNo } = await own();
      const status = on.page.getByRole('button', { name: c.all, exact: true });
      if (await status.count()) await status.first().click();
      await on.page
        .getByRole('button', { name: put(c.openOf, { docNo }) })
        .first()
        .click();
      await on.dialog.getByText(c.costTitle).waitFor();
    };
    await test.step('the own lot is closed: its 150 kq are lost', async () => {
      await openLot(ui);
      await expect.soft(ui.button(c.close), 'not for the Mühasib').toHaveCount(0);
      await openLot(owner);
      await owner.button(c.close).click();
      await shows(owner, owner.dialog, ['150 kq']);
      await owner.press(c.close);
      const { docNo } = await own();
      await expect(owner.page.getByText(put(c.closedLeft, { docNo }))).toBeVisible();
      expect.soft(await own()).toMatchObject({ status: 'CLOSED', soldGram: 250_000 });
      const [rest] = await api.list<{ quantityMilli: number; value: number; source: string }>(
        `/finance/damage-journal?${F}`,
      );
      expect.soft(rest).toMatchObject({ quantityMilli: 150_000, value: 1_125, source: 'MANUAL' });
      const { lossYear } = await api.get<{ lossYear: { count: number; value: number } }>(
        `/dashboard/summary?${F}`,
      );
      expect.soft([lossYear.count, lossYear.value]).toEqual([2, 2_125]);
    });

    await test.step('the stock of the lots as their page shows it', async () => {
      await ui.open('/finance?tab=storage-lots');
      const main = page.locator('main');
      const status = page.getByRole('button', { name: c.all, exact: true });
      if (await status.count()) await status.first().click();
      await shows(ui, main, [
        put(c.count, { count: 2, open: 1 }),
        (await own()).docNo,
        (await bought()).docNo,
        ...['400 kq', '200 kq', '50 kq'],
      ]);
      await ui.open('/finance?tab=write-offs');
      await shows(ui, main, [`BS5 çürük alma ${TAG}`, '150 kq', money(2_125)]);
    });

    // ---- and all of it back
    await test.step('reopened with its rest, the loss is gone', async () => {
      await openLot(owner);
      await owner.button(c.reopen).click();
      await owner.dialog.getByRole('textbox').fill(`BS5 gec faktura ${TAG}`);
      await owner.press(c.reopenConfirm);
      await expect(
        owner.page.getByText(put(c.reopened, { docNo: (await own()).docNo })),
      ).toBeVisible();
      await moved('as before the close');
      expect.soft(owner.problems).toEqual([]);
    });

    await test.step('the sale is voided: money out, both lots full', async () => {
      await voidRow('income', sale.docNo);
      await ui.save(fi.voidPayment.confirm);
      await moved('the load is back', { cash: -60_000, income: -60_000, own: 250, bought: 150 });
    });

    await test.step('the bought lot is voided with its debt, the bad fruit with its line', async () => {
      await voidRow('opex', await debtOf());
      await ui.save(fi.voidPayment.confirm);
      await moved('no debt, no lot', { seller: -10_000, bought: -200 });
      await ui.open('/finance?tab=write-offs');
      await page
        .getByRole('button', {
          name: put(fi.writeOffs.deleteOf, { object: `BS5 çürük alma ${TAG}` }),
        })
        .first()
        .click();
      await dialog.getByRole('textbox').fill(`BS5 səhv ${TAG}`);
      await ui.save(fi.writeOffs.delete);
      await moved('no loss', { losses: -1, lost: -1_000 });
    });

    await test.step('only the harvest and its own lot are left', async () => {
      expect.soft(now).toEqual({
        ...{ cash: 0, seller: 0, customer: 0, own: 400, bought: 0 },
        ...{ income: 0, losses: 0, lost: 0 },
      });
      expect.soft(await maya()).toEqual([TON, 7_500, 750]);
      await openLot(ui);
      await shows(ui, dialog, ['400 kq', money(3_000)]);
    });
    expect(ui.problems).toEqual([]);
  } finally {
    await farm.archive();
  }
});
