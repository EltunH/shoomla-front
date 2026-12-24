import { expect, test } from '@playwright/test';
import {
  az,
  day,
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

// Chain 1, a season from the bare kvartal to its close and back. Worked out by hand, in qəpik (BE = the backend's src):
//   material: 20 kq × 3,50 = 7 000 on credit; 12 kq of it used on sort A: 12 × 350 = 4 200, 8 kq = 2 800 are left
//   feeding of sort A: 2 people × 25 = 5 000 (BE field-work/utils/work-plan-figures.helper.ts planCrew: headcount × rate)
//     tractor 6,5 h, its driver 8 ₼ an hour = 5 200 (WorkCompletionFiguresService, the hourly driver)
//   harvest: 3 people × 25 = 7 500; sort A 750 kq, sort B 250 kq
//   maya: a record of one sort is that sort's; one of the whole kvartal goes by the weight picked (BE test/golden/
//     maya-varieties-golden.spec.ts: «E K1 no variety: the parcel's pool, by weight 3 : 1»)
//     A = 4 200 + 5 000 + 5 200 + 7 500 × 3/4 = 20 025 on 750 kq = 26,7 q = 0,2670 ₼
//     B = 7 500 × 1/4 = 1 875 on 250 kq = 7,5 q = 0,0750 ₼; the fruit 21 900 on 1 000 kq = 0,2190 ₼
//   lot of 400 kq of A; 300 kq of it sold at 1,50 = 45 000, 10 000 at once, 35 000 later
//     the load's cost 300 × 26,7 = 8 010, net 36 990 = 82,2 % (test/scenarios/purchase-to-season.spec.ts: LOT line, marginBp)
const A = `BS5 Alma ${TAG}`;
const B = `BS5 Qış ${TAG}`;
/** The system's apple as the screen names it (the API keeps «Apple»). */
const FRUIT = 'Alma';

interface Cell {
  varietyId: string;
  directAmount: number;
  sharedAmount: number;
  totalAmount: number;
  costPerKgE4: number;
}

test('season: kvartal to sale, cost price, close and reopen', async ({ browser }) => {
  const api = await signInApi('sahib');
  const farm = await newFarm(api, `BS5 Mövsüm ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = <T = { id: string }>(path: string, body: object) =>
    api.create<T>(path, { farmId: farm.id, ...body });

  try {
    // ---- the registry of the chain: written past the screens, they have their own runs (live-a2, live-a3)
    const product = (
      await api.list<{ id: string; systemKey: string | null }>(`/products?${F}`)
    ).find((row) => row.systemKey === 'APPLE');
    if (!product) throw new Error('no apple in the new orchard');
    const sortA = await make('/varieties', { name: A, productId: product.id });
    const sortB = await make('/varieties', { name: B, productId: product.id });
    const units = await api.get<{ id: string; shortName: string }[]>('/units?limit=100');
    const kg = units.find((row) => ['kg', 'kq'].includes(row.shortName));
    const material = { name: `BS5 Gübrə ${TAG}` };
    await make('/materials/catalog', { ...material, unitId: kg?.id });
    const supplier = {
      name: `BS5 Satıcı ${TAG}`,
      ...(await make('/parties', { name: `BS5 Satıcı ${TAG}`, type: 'SUPPLIER' })),
    };
    const customer = {
      name: `BS5 Alıcı ${TAG}`,
      ...(await make('/parties', { name: `BS5 Alıcı ${TAG}`, type: 'CUSTOMER' })),
    };
    const crew = { name: `BS5 Fəhlə ${TAG}` };
    await make('/worker-categories', {
      ...{ name: crew.name, payType: 'DAILY', rate: 2_500 },
      paySchedule: { everyDays: 7, startOn: day() },
    });
    const boss = { name: `BS5 Usta ${TAG}` };
    await make('/employees', { ...boss, gender: 'MALE', salary: 50_000 });
    const driver = { name: `BS5 Sürücü ${TAG}` };
    const { id: driverId } = await make('/employees', {
      ...{ ...driver, gender: 'MALE', isDriver: true, payMode: 'HOURLY', hourRate: 800 },
    });
    const type = await make('/machine-types', {
      machineClass: 'SELF_PROPELLED',
      name: `BS5 Traktor ${TAG}`,
    });
    const machine = await make('/machines', {
      ...{ name: `BS5 Belarus ${TAG}`, machineClass: 'SELF_PROPELLED', typeId: type.id, driverId },
      buyPrice: 1_000_000,
    });

    // ---- what the chain moves, read from the API
    const receiver = (await api.get<{ name: string }[]>(`/users/cash-persons?${F}&direction=IN`))[0]
      ?.name;
    if (!receiver) throw new Error('nobody may take cash in');
    const figures = async () => {
      const cash = await api.get<{ farmId: string; balance: number }[]>('/accounts/cash');
      const parties = await api.list<{ partyId: string; balance: number }>(`/balances?${F}`);
      const of = (id: string) => parties.find((row) => row.partyId === id)?.balance ?? 0;
      const stock = await api.list<{ inStockMilli: number; valueInStock: number }>(
        `/materials/stock?${F}`,
      );
      return {
        cash: cash.find((row) => row.farmId === farm.id)?.balance,
        supplier: of(supplier.id),
        customer: of(customer.id),
        wages: sum(await api.list<{ open: number }>(`/balances/wages?${F}`), (row) => row.open),
        driver: sum(
          await api.list<{ balance: number }>(`/balances/employees?${F}`),
          (row) => row.balance,
        ),
        stockMilli: sum(stock, (row) => row.inStockMilli),
        stockValue: sum(stock, (row) => row.valueInStock),
      };
    };
    let now = {
      cash: 0,
      supplier: 0,
      customer: 0,
      wages: 0,
      driver: 0,
      stockMilli: 0,
      stockValue: 0,
    };
    /** The step changed these figures by this much, and no other. */
    const moved = async (name: string, change: Partial<typeof now> = {}) => {
      const next = { ...now };
      for (const [key, by] of Object.entries(change)) next[key as keyof typeof now] += by;
      now = next;
      expect.soft(await figures(), name).toEqual(now);
    };
    const entries = () =>
      api.list<{ id: string; docNo: string; status: string }>(`/work-entries?${F}`);
    await moved('a new orchard is empty');

    const ui = await signIn(browser, 'sahib', farm.id);
    const { page, dialog } = ui;

    await test.step('a kvartal of 10 rows × 100 m', async () => {
      await ui.open('/orchards');
      await page
        .getByRole('button', { name: put(az.land.add, { term: 'Kvartal' }) })
        .first()
        .click();
      const w = az.land.wizard;
      await ui.pick(w.product, FRUIT);
      await ui.field(w.rowSpacing).fill('4');
      await ui.field(w.treeSpacing).fill('2');
      await ui.press(w.next);
      await ui.field(w.rowCount).fill('10');
      await ui.field(w.length).fill('100');
      for (let i = 0; i < 2; i += 1) await ui.press(w.next);
      await ui.save(put(w.create, { Term: 'Kvartal' }));
    });
    expect(await api.list(`/parcels?${F}`)).toHaveLength(1);

    await test.step('two sorts are planted', async () => {
      const d = az.plantings.drawer;
      for (const [sort, from, to] of [
        [A, '1', '6'],
        [B, '7', '10'],
      ] as const) {
        await ui.open('/plantings');
        await page.getByRole('button', { name: az.plantings.add }).first().click();
        await dialog.getByRole('combobox', { name: starts('Kvartal') }).click();
        await dialog.getByRole('option').filter({ hasText: FRUIT }).first().click();
        await ui.pick(d.variety, sort);
        await ui.field(d.fromRow).fill(from);
        await ui.field(d.toRow).fill(to);
        await ui.field(d.plantDate).fill('2020-03-01');
        await ui.field(d.treeAge).fill('2');
        await ui.save(d.create);
      }
      const rows = await api.list<{
        varietyId: string;
        rowRanges: { fromRow: number; toRow: number }[];
      }>(`/plantings?${F}`);
      expect
        .soft(
          rows.map((row) => [row.varietyId, row.rowRanges.map((x) => [x.fromRow, x.toRow])]).sort(),
        )
        .toEqual(
          [
            [sortA.id, [[1, 6]]],
            [sortB.id, [[7, 10]]],
          ].sort(),
        );
    });
    const seasons = () =>
      api.list<{ id: string; status: string; endOn: string | null }>(
        `/seasons?${F}&productId=${product.id}`,
      );
    const [season] = await seasons();
    if (!season) throw new Error('the planting opened no season');

    await test.step('material is bought on credit', async () => {
      const p = az.materials.purchaseForm;
      await ui.open('/materials');
      await page.getByRole('button', { name: az.materials.purchase, exact: true }).click();
      await ui.field(p.pay).selectOption('CREDIT');
      await ui.pick(p.material, material.name);
      await ui.field(p.quantity).fill('20');
      await ui.field(p.price).fill('3,5');
      await ui.pick(p.supplier, supplier.name);
      await ui.field(p.dueDate).fill(day(10));
      await ui.pick(p.assignedBy, boss.name);
      await ui.save(az.common.actions.save);
      await moved('bought', { supplier: 7_000, stockMilli: 20_000, stockValue: 7_000 });
    });

    const f = az.fieldWork;
    /** «Yeni əməliyyat» on the kvartal; the new job. */
    const plan = async (
      task: string,
      heads: string,
      more: () => Promise<void> = async () => {},
    ) => {
      const before = (await entries()).map((row) => row.id);
      await ui.open('/field-work');
      await page.getByRole('button', { name: f.add }).first().click();
      await ui.pick(f.plan.category, crew.name);
      await ui.field(f.plan.headcount).fill(heads);
      await ui.pick(put(f.plan.parcel, { term: 'kvartal' }), FRUIT);
      await ui.pick(f.plan.task, task);
      await more();
      await ui.save(az.common.actions.save);
      const job = (await entries()).find((row) => !before.includes(row.id));
      if (!job) throw new Error(`${task}: no job`);
      return job;
    };
    const openComplete = async (docNo: string) => {
      await ui.open('/field-work');
      await page
        .locator('tr', { hasText: docNo })
        .getByRole('button', { name: f.journal.complete })
        .click();
      await dialog.getByText(f.complete.factNote).waitFor();
    };

    await test.step('feeding of sort A: planned, then completed', async () => {
      const job = await plan('Gübrələmə', '2', async () => {
        await dialog
          .getByRole('button', { name: starts(put(f.plan.varieties, { list: '' }).trim()) })
          .click();
        await dialog.getByRole('button', { name: A }).click();
        await ui.field(f.machine.machine).selectOption(machine.id);
        await expect(ui.field(f.machine.driver)).toHaveValue(driverId);
      });
      await moved('a plan costs nothing');
      const c = f.complete;
      await openComplete(job.docNo);
      await ui.field(c.actual).fill('6');
      if ((await dialog.getByRole('combobox', { name: starts(c.materialPick) }).count()) === 0)
        await ui.button(c.addMaterial).click();
      await ui.pick(c.materialPick, material.name);
      await ui.field(c.quantity).fill('12');
      await ui.field(put(f.machine.hours, { machine: `BS5 Belarus ${TAG}` })).fill('6,5');
      await ui.button(c.payable).click();
      await ui.pick(c.assignedBy, boss.name);
      await ui.save(c.submit);
      await moved('stock, wages and the driver', {
        stockMilli: -12_000,
        stockValue: -4_200,
        wages: 5_000,
        driver: 5_200,
      });
      await shows(ui, page.locator('tr', { hasText: job.docNo }), [money(5_000)]);
    });

    await test.step('harvest: 750 kq of A, 250 kq of B', async () => {
      const job = await plan('Məhsul yığımı', '3');
      const c = f.complete;
      await openComplete(job.docNo);
      await ui.pick(c.variety, A);
      await ui.field(c.kg).fill('750');
      await ui.button(c.addVariety).click();
      await ui.pick(c.variety, B);
      await ui.field(c.kg).fill('250');
      await ui.button(c.payable).click();
      await ui.pick(c.assignedBy, boss.name);
      await ui.save(c.submit);
      await moved('the pickers’ wage', { wages: 7_500 });
      const fact = await api.get<{ harvest: { varietyId: string; quantityGram: number }[] }>(
        `/work-entries/${job.id}?${F}`,
      );
      expect
        .soft(Object.fromEntries(fact.harvest.map((row) => [row.varietyId, row.quantityGram])))
        .toEqual({ [sortA.id]: 750_000, [sortB.id]: 250_000 });
    });

    const ofSeason = `${F}&seasonId=${season.id}`;
    const maya = () =>
      api.get<{ fruit: Cell & { harvestGram: number }; lines: Cell[] }>(
        `/finance/maya?${ofSeason}`,
      );
    const cellsNow = async () => {
      const { fruit, lines } = await maya();
      const of = (id: string) => {
        const cell = lines.find((row) => row.varietyId === id);
        return [cell?.directAmount, cell?.sharedAmount, cell?.totalAmount, cell?.costPerKgE4];
      };
      return {
        a: of(sortA.id),
        b: of(sortB.id),
        fruit: [fruit.harvestGram, fruit.totalAmount, fruit.costPerKgE4],
      };
    };
    const COST = {
      a: [14_400, 5_625, 20_025, 2_670],
      b: [0, 1_875, 1_875, 750],
      fruit: [1_000_000, 21_900, 2_190],
    };
    await test.step('the cost price of both sorts, and its explanation', async () => {
      expect.soft(await cellsNow()).toEqual(COST);
      for (const [id, total] of [
        [sortA.id, 20_025],
        [sortB.id, 1_875],
      ] as const) {
        const shares = await api.list<{ amount: number }>(
          `/finance/maya/explain?${ofSeason}&varietyId=${id}`,
        );
        expect
          .soft(
            sum(shares, (row) => row.amount),
            'the explanation adds up',
          )
          .toBe(total);
      }
      await ui.open('/finance?tab=cost-price');
      const main = page.locator('main');
      await page
        .locator('main')
        .getByRole('button', { name: starts(FRUIT) })
        .first()
        .click();
      // The table rounds a cost to whole manats.
      await shows(ui, main, [
        '1 000 kq',
        '219 ₼',
        '0,2190',
        '750 kq',
        '200 ₼',
        '0,2670',
        '250 kq',
        '19 ₼',
        '0,0750',
      ]);
      // The explanation of the screen: the chosen sort's own figure.
      const x = az.finance.maya.explain;
      const box = page.getByRole('combobox', { name: x.allVarieties });
      await box.click();
      await box.fill(A);
      await page.getByRole('option').filter({ hasText: A }).first().click();
      const card = page
        .locator('section', { has: page.getByRole('heading', { name: x.title }) })
        .last();
      await shows(ui, card, [money(20_025), money(4_200), money(5_200)]);
    });

    const fi = az.finance;
    await test.step('400 kq of A into a storage lot', async () => {
      const l = fi.lotForm;
      await ui.open('/finance?tab=storage-lots');
      await page.getByRole('button', { name: fi.tabs['storage-lots'].action, exact: true }).click();
      await ui.field(l.product).selectOption({ label: FRUIT });
      await ui.pick(put(l.lineVariety, { n: 1 }), A);
      await ui.field(put(l.lineKg, { n: 1 })).fill('400');
      await ui.button(l.placeExternal).click();
      await ui.field(l.externalParty).fill(`BS5 Soyuducu ${TAG}`);
      await page.waitForTimeout(700);
      await ui.button(l.save).click();
      // The new lot opens its own card.
      await page.getByRole('dialog', { name: /^LT-\d+/ }).waitFor();
      await shows(ui, dialog, ['400 kq']);
      await page.keyboard.press('Escape');
      await moved('fruit put aside is no money');
    });
    const lots = () =>
      api.get<{ rows: { id: string; docNo: string }[] }>(`/finance/storage-lots?${F}`);
    const lot = (await lots()).rows[0];
    if (!lot) throw new Error('no lot');
    const lotNow = async () => {
      const row = await api.get<{ remainingGram: number; soldGram: number; costPerKgE4: number }>(
        `/finance/storage-lots/${lot.id}?${F}`,
      );
      return [row.soldGram, row.remainingGram, row.costPerKgE4];
    };

    await test.step('300 kq of the lot sold on credit, 100 ₼ at once', async () => {
      const s = fi.incomeForm;
      await ui.open('/finance?tab=income');
      await page.getByRole('button', { name: fi.tabs.income.action, exact: true }).click();
      await ui.pick(s.product, A);
      await dialog
        .getByRole('textbox', { name: starts(s.quantity.split(' ')[0] ?? '') })
        .fill('300');
      await dialog.getByRole('textbox', { name: starts(s.price.split(' ')[0] ?? '') }).fill('1,5');
      await ui.pick(s.customer, customer.name);
      await dialog.getByRole('switch', { name: s.lots.switch }).click();
      await dialog
        .getByRole('combobox', { name: put(s.lots.lineLot, { n: 1 }) })
        .selectOption(lot.id);
      await dialog.getByRole('textbox', { name: put(s.lots.lineQty, { n: 1 }) }).fill('300');
      await ui.button(s.pay.OWED).click();
      await dialog.getByLabel(starts(s.due)).fill(day(10));
      await ui.field(s.advance).fill('100');
      await ui.pick(s.receivedBy, receiver);
      await ui.save(s.save);
      // A customer's debt is a balance below zero (dashboard-summary-response.dto.ts, `receivable.parties`).
      await moved('sold', { cash: 10_000, customer: -35_000 });
      expect.soft(await lotNow()).toEqual([300_000, 100_000, 2_670]);
    });
    const [sale] = await api.list<{ id: string; docNo: string; amount: number }>(
      `/finance/events?${F}&kind=INCOME`,
    );
    if (!sale) throw new Error('no sale');

    await test.step('the load’s card: income, cost and what is left', async () => {
      const card = await api.get<{
        revenue: number;
        fullCost: number;
        net: number;
        marginBp: number;
      }>(`/finance/sales/${sale.id}/card?${F}`);
      expect
        .soft([card.revenue, card.fullCost, card.net, card.marginBp])
        .toEqual([45_000, 8_010, 36_990, 8_220]);
      await ui.open('/finance?tab=shipments');
      await page
        .getByRole('button', { name: put(fi.shipments.openOf, { docNo: sale.docNo }) })
        .first()
        .click();
      await shows(ui, dialog, [money(45_000), money(8_010), money(36_990)]);
      await page.keyboard.press('Escape');
    });

    await test.step('the rest is received', async () => {
      await ui.open('/finance?tab=cash&section=receivable');
      await shows(ui, page.locator('main'), [customer.name, money(35_000)]);
      await page
        .getByRole('button', { name: put(fi.payment.titleIn, { party: customer.name }) })
        .first()
        .click();
      await expect(ui.field(fi.payment.amount)).toHaveValue('350');
      const box = dialog.getByRole('combobox', { name: starts(fi.payment.receivedBy) });
      if ((await box.inputValue()) === '') await ui.pick(fi.payment.receivedBy, receiver);
      await ui.save(fi.payment.save);
      await moved('received', { cash: 35_000, customer: 35_000 });
    });

    // ---- the season closes and opens
    const s = az.plantings;
    const block = page.getByRole('region', { name: s.season.panelTitle });
    const openSeasons = async () => {
      await ui.open('/plantings');
      await page.getByRole('button', { name: s.season.manage }).click();
      await block.waitFor();
    };
    const REASON = `BS5 mövsüm bitdi ${TAG}`;
    await test.step('close: the checks, a reason, the archive', async () => {
      await openSeasons();
      await shows(ui, block, [money(21_900)]);
      await block.getByRole('button', { name: s.season.close, exact: true }).click();
      const checks = await api.get<{
        harvest: { ok: boolean; harvestGram: number; seasonCostQepik: number };
        varieties: { unfinished: string[] };
        openWork: { count: number };
        denominator: { ok: boolean; saleGram: number };
      }>(`/seasons/${season.id}/close-checks?${F}&endOn=${day()}`);
      expect
        .soft([checks.harvest.ok, checks.harvest.harvestGram, checks.harvest.seasonCostQepik])
        .toEqual([true, 1_000_000, 21_900]);
      expect
        .soft([
          checks.varieties.unfinished.toSorted(),
          checks.openWork.count,
          checks.denominator.ok,
        ])
        .toEqual([[A, B].toSorted(), 0, true]);
      await shows(ui, dialog, [
        `${A}, ${B}`,
        s.closeDialog.checks.workOk,
        s.closeDialog.checks.denominatorOk,
      ]);
      await ui.field(s.closeDialog.endOn).fill(day());
      await expect(ui.button(s.closeDialog.submit), 'no close without a reason').toBeDisabled();
      expect
        .soft((await api.why(`/seasons/${season.id}/close`, { farmId: farm.id, endOn: day() }))[0])
        .toBe(422);
      await ui.field(s.closeDialog.reason).fill(REASON);
      await ui.save(s.closeDialog.submit);
      expect
        .soft((await seasons()).find((row) => row.id === season.id))
        .toMatchObject({ status: 'CLOSED', endOn: day() });
      expect.soft(await cellsNow(), 'the archive keeps the figures').toEqual(COST);
      await moved('a close moves nothing');
    });

    let late: { id: string; docNo: string };
    await test.step('work dated in the closed season is refused without a reason', async () => {
      late = await plan('Budama', '1');
      await openComplete(late.docNo);
      await ui.field(f.complete.actual).fill('10');
      await ui.button(f.complete.payable).click();
      await ui.pick(f.complete.assignedBy, boss.name);
      await shows(ui, dialog, [
        `Bu işin tarixi (${shownDay(day())}) BAĞLI ${FRUIT} sezonuna düşür`,
      ]);
      // R-07f, BE finance/services/season-gate.service.ts:122.
      expect
        .soft(
          (
            await api.why(`/work-entries/${late.id}/complete`, {
              farmId: farm.id,
              actualMilli: 10_000,
              wageStatus: 'PAYABLE',
            })
          ).slice(0, 2),
        )
        .toEqual([422, 'VALIDATION']);
      expect.soft((await entries()).find((row) => row.id === late.id)?.status).toBe('PENDING');
      await moved('nothing is written');
    });

    await test.step('reopened: the same work is written with no reason asked', async () => {
      await openSeasons();
      await block
        .getByRole('button', { name: starts(put(s.season.archive, { count: 1 })) })
        .or(block.getByRole('button', { name: /Arxiv: 1/ }))
        .first()
        .click();
      await shows(ui, block, [REASON]);
      await block.getByRole('button', { name: s.season.reopen, exact: true }).click();
      await dialog.getByRole('textbox').fill(`BS5 gec yığım ${TAG}`);
      await ui.save(s.reopenDialog.submit);
      expect.soft((await seasons()).map((row) => row.status)).toEqual(['OPEN']);
      await openComplete(late.docNo);
      await ui.field(f.complete.actual).fill('10');
      await ui.button(f.complete.payable).click();
      await ui.pick(f.complete.assignedBy, boss.name);
      expect.soft(plain(await dialog.innerText())).not.toContain('BAĞLI');
      await ui.save(f.complete.submit);
      await moved('one more day wage', { wages: 2_500 });
      // Pruning of the whole kvartal, by weight 3 : 1.
      expect.soft(await cellsNow()).toEqual({
        a: [14_400, 7_500, 21_900, 2_920],
        b: [0, 2_500, 2_500, 1_000],
        fruit: [1_000_000, 24_400, 2_440],
      });
    });
    expect(ui.problems).toEqual([]);
  } finally {
    await farm.archive();
  }
});
