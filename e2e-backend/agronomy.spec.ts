import { expect, test } from '@playwright/test';
import {
  az,
  day,
  fieldWork,
  newFarm,
  orchard,
  put,
  shows,
  shownDay,
  signIn,
  signInApi,
  starts,
  TAG,
  type Ui,
} from './helpers';

// Chain 8, a recommendation carried out, by hand (BE = the backend repo):
//   the kvartal is 10 rows × 100 m × 4 m = 0,4 ha; the label says 2 L/ha, the Aqronom asks for 2,5 L/ha on sort A alone
//   the dose is checked on the whole kvartal, not on the sort's 0,24 ha (BE work-entry.repo.ts targetArea; BI-20)
//   used 1,2 L = 3 L/ha: +50 % of the label, over the orchard's ±20 % (BE field-work/utils/dose.helper.ts;
//     agro-task-response.dto.ts:79 «the signed gap to the label»)
//   sprayed today, the label waits 10 days: a harvest is safe from day 10 on; earlier it needs its reason
//     (BE work-completion-figures.service.ts, phiDays → safeOn)
//   stock 20 L − 1,2 L = 18,8 L
//   watering: the schedule asks 2,5 h today; a planned job with water is «Fertiqasiya» (plain watering is not planned, BE
//     work-plan.service.ts:532): 4 h out of the lake with 5 kq of fertiliser close the day
const SPRAY = `BS5 Fungisid ${TAG}`;
const FERTILISER = `BS5 Gübrə ${TAG}`;
const LAKE = `BS5 Göl ${TAG}`;
const TARGET = `BS5 Dəmgil ${TAG}`;

test('agronomy: a recommendation for one sort, its job, evaluation and repeat, the waiting days, water', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const farm = await newFarm(api, `BS5 Aqronom ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = <T = { id: string }>(path: string, body: object) =>
    api.create<T>(path, { farmId: farm.id, ...body });

  try {
    const { parcel, a, b, crew, boss } = await orchard(api, farm.id);
    const units = await api.get<{ id: string; systemKey: string | null }[]>('/units?limit=100');
    const spray = await make('/materials/catalog', {
      ...{ name: SPRAY, unitId: units.find((row) => row.systemKey === 'LITRE')?.id },
      ...{ isPreparation: true, phiDays: 10, doseNormMilli: 2_000, doseUnit: 'L_PER_HA' },
    });
    await make('/purchases', {
      ...{ materialId: spray.id, quantityMilli: 20_000, unitPrice: 300, kind: 'EXPENSE' },
      ...{ businessDate: day(), retro: true },
    });
    const fertiliser = await make('/materials/catalog', {
      ...{ name: FERTILISER, unitId: units.find((row) => row.systemKey === 'KILOGRAM')?.id },
      isPreparation: true,
    });
    await make('/purchases', {
      ...{ materialId: fertiliser.id, quantityMilli: 50_000, unitPrice: 100, kind: 'EXPENSE' },
      ...{ businessDate: day(), retro: true },
    });
    const lake = await make('/lakes', { name: LAKE, parcelIds: [parcel.id] });
    const stock = async () =>
      (await api.list<{ materialId: string; inStockMilli: number }>(`/materials/stock?${F}`)).find(
        (row) => row.materialId === spray.id,
      )?.inStockMilli;

    interface Task {
      id: string;
      docNo: string;
      state: string;
      target: string;
      varieties: { id: string }[];
      materials: { doseMilli: number }[];
      links: { workEntryId: string; docNo: string }[];
      fact: {
        materials: { usedMilli: number; actualDoseMilli: number; deviationPct: number }[];
        doseReason: string | null;
      }[];
      evaluation: { result: string; repeatDocNo: string | null } | null;
    }
    const tasks = () => api.list<Task>(`/agro-tasks?${F}`);
    const taskNow = async (docNo: string) => {
      const task = (await tasks()).find((row) => row.docNo === docNo);
      if (!task) throw new Error(`no recommendation ${docNo}`);
      return task;
    };
    interface Entry {
      status: string;
      varietyId: string | null;
      varietyAreas: { varietyId: string; areaCm2: number }[] | null;
      doseDeviation: { reason: string; items: { actualMilli: number; pct: number }[] } | null;
      phiFlag: { reason: string; safeOn: string } | null;
      waterHoursMilli: number | null;
      waterLakeId: string | null;
    }
    const entryNow = (id: string) => api.get<Entry>(`/work-entries/${id}?${F}`);

    const ag = az.agronomy;
    const agronomist = await signIn(browser, 'aqronom', farm.id);
    const manager = await signIn(browser, 'menecer', farm.id);
    const operator = await signIn(browser, 'operator', farm.id);
    const planner = fieldWork(manager, api, farm.id, crew);
    const doer = fieldWork(operator, api, farm.id, crew);
    const card = (on: Ui, docNo: string) =>
      on.page.locator('li', { has: on.page.locator('[data-docno]', { hasText: docNo }) }).first();

    await test.step('the Aqronom recommends for sort A alone', async () => {
      const x = ag.form;
      const { page, dialog, field } = agronomist;
      await agronomist.open('/agronomy');
      await page.getByRole('button', { name: ag.add }).first().click();
      await field(x.preparation).locator(`option[value="${spray.id}"]`).waitFor({
        state: 'attached',
      });
      await field('Kvartal').selectOption(parcel.id);
      await dialog
        .getByRole('button', { name: starts(x.sorts) })
        .or(dialog.getByRole('button', { name: starts('Bütün sortlar') }))
        .first()
        .click();
      await dialog.getByText(a.name, { exact: true }).last().click();
      await field(x.target).selectOption('__other');
      await dialog.getByLabel(x.otherLabel).fill(TARGET);
      await field(x.preparation).selectOption(spray.id);
      await dialog.getByLabel(x.unit).selectOption('L_PER_HA');
      await dialog.getByLabel(x.dose, { exact: true }).fill('2,5');
      await agronomist.save(x.submit);
      const [task] = await tasks();
      expect.soft(task).toMatchObject({
        ...{ target: TARGET, state: 'OPEN', varieties: [{ id: a.id }] },
        materials: [{ doseMilli: 2_500 }],
      });
      await shows(agronomist, card(agronomist, task?.docNo ?? ''), [
        TARGET,
        a.name,
        `${SPRAY} 2,5 L/ha`,
      ]);
    });
    const first = (await tasks())[0]?.docNo ?? '';

    await test.step('the Menecer makes its job: the same sort, the same kvartal', async () => {
      await manager.open('/agronomy');
      await card(manager, first).getByRole('button', { name: ag.card.toWork }).click();
      const p = az.fieldWork.plan;
      await manager.dialog.getByLabel(p.headcount).waitFor();
      await manager.pick(p.category, crew);
      await manager.field(p.headcount).fill('1');
      await manager.save(az.common.actions.save);
      const { state, links } = await taskNow(first);
      expect.soft([state, links.length]).toEqual(['IN_WORK', 1]);
      const job = await entryNow(links[0]?.workEntryId ?? '');
      expect
        .soft([job.status, job.varietyId, job.varietyAreas?.map((row) => row.varietyId) ?? [a.id]])
        .toEqual(['PENDING', a.id, [a.id]]);
    });
    const job = (await taskNow(first)).links[0];
    if (!job) throw new Error('no job');

    const f = az.fieldWork;
    await test.step('the Operator uses 1,2 L instead of 1: the dose asks why', async () => {
      const { dialog } = operator;
      await doer.openComplete(job.docNo);
      await operator.field(f.complete.actual).fill('6');
      // The recommendation's preparation stands there already.
      await expect(
        dialog.getByRole('combobox', { name: starts(f.complete.materialPick) }),
      ).toHaveValue(new RegExp(SPRAY));
      await operator.field(f.complete.quantity).fill('1,2');
      const reason = dialog.getByPlaceholder(f.dose.reason);
      await reason.waitFor();
      await shows(operator, dialog, ['3 vs norma 2 l/ha', '50%']);
      await reason.fill(`BS5 güclü sirayət ${TAG}`);
      await operator.save(f.complete.submit);
      const done = await entryNow(job.workEntryId);
      expect.soft(done).toMatchObject({
        status: 'COMPLETED',
        doseDeviation: {
          reason: `BS5 güclü sirayət ${TAG}`,
          items: [{ actualMilli: 3_000, pct: 50 }],
        },
      });
      expect.soft(await stock()).toBe(18_800);
      await shows(operator, operator.page.locator('tr', { hasText: job.docNo }), [f.flags.dose]);
    });

    await test.step('the Aqronom sees what was done, and wants it again for the one sort', async () => {
      const task = await taskNow(first);
      expect
        .soft([task.state, task.fact])
        .toMatchObject([
          'EXECUTED',
          [{ materials: [{ usedMilli: 1_200, actualDoseMilli: 3_000, deviationPct: 50 }] }],
        ]);
      await agronomist.open('/agronomy');
      await shows(agronomist, card(agronomist, first), [
        `Fakt: ${job.docNo}`,
        '1,2 L',
        '3 L/ha',
        put(ag.card.doseReason, { reason: `BS5 güclü sirayət ${TAG}` }),
      ]);
      await card(agronomist, first).getByRole('button', { name: ag.card.repeat }).click();
      const { dialog } = agronomist;
      await expect(dialog.getByLabel(ag.form.dose, { exact: true })).toHaveValue('2,5');
      await shows(agronomist, dialog, [a.name]);
      expect.soft(await dialog.innerText()).not.toContain(b.name);
      await agronomist.save(ag.form.submit);
      const { evaluation } = await taskNow(first);
      expect.soft(evaluation?.result).toBe('REPEAT');
      const again = await taskNow(evaluation?.repeatDocNo ?? '');
      expect.soft(again).toMatchObject({
        ...{ state: 'OPEN', target: TARGET, varieties: [{ id: a.id }] },
        materials: [{ doseMilli: 2_500 }],
      });
      await shows(agronomist, card(agronomist, first), [again.docNo]);
    });

    await test.step('a harvest in the waiting days needs its reason', async () => {
      const harvest = await planner.plan(az.registry.system.tasks.HARVEST, '2');
      const { dialog } = manager;
      await planner.openComplete(harvest.docNo);
      await planner.harvest([[a.name, '100']]);
      await planner.owed(boss);
      const reason = dialog.getByPlaceholder(f.phi.reasonPlaceholder);
      await reason.waitFor();
      await shows(manager, dialog, [`«${SPRAY}»`, shownDay(day(10))]);
      const body = {
        ...{ farmId: farm.id, wageStatus: 'PAYABLE' },
        harvest: [{ varietyId: a.id, quantityGram: 100_000 }],
      };
      expect
        .soft((await api.why(`/work-entries/${harvest.id}/complete`, body))[0], 'nor the API')
        .toBe(422);
      expect.soft((await entryNow(harvest.id)).status).toBe('PENDING');
      await reason.fill(`BS5 şirəyə gedir ${TAG}`);
      await manager.save(f.complete.submit);
      expect.soft(await entryNow(harvest.id)).toMatchObject({
        status: 'COMPLETED',
        phiFlag: { reason: `BS5 şirəyə gedir ${TAG}`, safeOn: day(10) },
      });
      await shows(manager, manager.page.locator('tr', { hasText: harvest.docNo }), [f.flags.phi]);
    });

    const ir = az.irrigation;
    const plan = async () =>
      (
        await api.list<{ state: string; hoursMilli: number }>(`/irrigation/plans?${F}&status=ALL`)
      )[0];
    const irrigation = async (on: Ui, tab: 'schedule' | 'journal') => {
      await on.open('/irrigation');
      await on.page.getByRole('tab', { name: ir.tabs[tab] }).click();
      await on.page.waitForLoadState('networkidle').catch(() => undefined);
    };
    await test.step('a watering schedule: today is its day', async () => {
      const x = ir.plans.form;
      await irrigation(manager, 'schedule');
      await manager.page.getByRole('button', { name: ir.plans.add }).first().click();
      const form = manager.page.getByRole('region', { name: x.title });
      await form.getByRole('combobox').first().selectOption(parcel.id);
      await form.getByLabel(starts(x.hours)).fill('2,5');
      await form.getByRole('button', { name: x.save }).click();
      await expect(manager.page.getByText(x.saved)).toBeVisible();
      expect.soft(await plan()).toMatchObject({ hoursMilli: 2_500, state: 'DUE' });
    });

    await test.step('the fertigation job: 4 hours out of the lake close the day', async () => {
      const water = await planner.plan(az.registry.system.tasks.FERTIGATION, '1');
      const { dialog } = operator;
      await doer.openComplete(water.docNo);
      const actual = operator.field(f.complete.actual);
      if (await actual.count()) await actual.fill('10');
      const picker = dialog.getByRole('combobox', { name: starts(f.complete.materialPick) });
      if ((await picker.count()) === 0) await operator.button(f.complete.addMaterial).click();
      await operator.pick(f.complete.materialPick, FERTILISER);
      await operator.field(f.complete.quantity).fill('5');
      await expect.soft(operator.field(f.water.lake)).toHaveValue(lake.id);
      await operator.press(f.complete.submit);
      await expect.soft(dialog.getByText(f.water.hoursMissing).first()).toBeVisible();
      await operator.field(f.water.hours).fill('4');
      await operator.save(f.complete.submit);
      expect
        .soft(await entryNow(water.id))
        .toMatchObject({ status: 'COMPLETED', waterHoursMilli: 4_000, waterLakeId: lake.id });
      const rows = await api.list<{
        source: string;
        docNo: string | null;
        hoursMilli: number;
        lakeId: string | null;
      }>(`/irrigation/journal?${F}`);
      expect
        .soft(rows)
        .toMatchObject([
          { source: 'WORK', docNo: water.docNo, hoursMilli: 4_000, lakeId: lake.id },
        ]);
      expect.soft((await plan())?.state).toBe('DONE');
      await irrigation(operator, 'journal');
      await shows(operator, operator.page.getByRole('list', { name: ir.journal.list }), [
        water.docNo,
        az.registry.system.tasks.FERTIGATION,
        LAKE,
        '4 saat',
      ]);
      await irrigation(manager, 'schedule');
      await shows(manager, manager.page.locator('main'), [ir.plans.state.DONE]);
    });
    for (const seen of [agronomist, manager, operator]) expect(seen.problems).toEqual([]);
  } finally {
    await farm.archive();
  }
});
