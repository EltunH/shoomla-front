import { expect, test } from '@playwright/test';
import {
  az,
  day,
  fieldWork,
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
} from './helpers';

// Chain 7, a tractor and its fuel, by hand, in qəpik (BE = the backend repo):
//   fuel on credit: 100 L × 1,20 = 12 000, then 50 L × 1,30 = 6 500; the oldest litres leave first (R-46)
//   30 L given to the tractor, to no job: 30 × 120 = 3 600, a cost of the whole orchard
//   mowing of sort A: 2 people × 25 = 5 000; 6,5 h of the hourly driver × 8 ₼ = 5 200; 20 L of its own = 2 400
//     (BE work-completion-figures.service.ts; the migration 1790388800000 puts a job's own fuel on the job's sorts)
//   100 L are left, 40 are counted: 50 × 120 + 10 × 130 = 7 300 lost, no money and no cost of the crop
//     (BE machinery/services/fuel-count.service.ts:42-52); 40 L × 130 = 5 200 stay
//   repair of the tractor: 5 000 in cash, a cost of the whole orchard
//   harvest: 3 people × 25 = 7 500; A 750 kq, B 250 kq
//   maya: the whole orchard's 3 600 + 5 000 + 7 500 = 16 100 go 3 : 1 by the weight, the job's 12 600 to sort A alone
//     A = 12 600 + 12 075 = 24 675 on 750 kq = 0,3290 ₼; B = 4 025 on 250 kq = 0,1610 ₼; the fruit 28 700 = 0,2870 ₼
//   the tractor: fuel 3 600 + 2 400, repair 5 000 = 11 000 in 6,5 h = 1 692 an hour
const TANK = `BS5 Çən ${TAG}`;
const TRACTOR = `BS5 Belarus ${TAG}`;

test('machine: fuel bought, given and counted, a job with its driver, a service, the cost price', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const farm = await newFarm(api, `BS5 Texnika ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = <T = { id: string }>(path: string, body: object) =>
    api.create<T>(path, { farmId: farm.id, ...body });

  try {
    const { a, b, crew, boss, season } = await orchard(api, farm.id);
    const supplier = `BS5 Yanacaq ${TAG}`;
    const supplierId = (await make('/parties', { name: supplier, type: 'SUPPLIER' })).id;
    const driver = `BS5 Sürücü ${TAG}`;
    const driverId = (
      await make('/employees', {
        ...{ name: driver, gender: 'MALE', isDriver: true, payMode: 'HOURLY', hourRate: 800 },
      })
    ).id;
    const typeId = (
      await make('/machine-types', { machineClass: 'SELF_PROPELLED', name: `BS5 Traktor ${TAG}` })
    ).id;
    const tractor = await make('/machines', {
      ...{ name: TRACTOR, machineClass: 'SELF_PROPELLED', typeId, driverId },
      ...{ buyPrice: 1_000_000, baseHoursMilli: 100_000 },
    });
    const accountant = await signInApi('muhasib');
    const payers = await accountant.get<{ name: string }[]>(
      `/users/cash-persons?${F}&direction=OUT`,
    );
    const payer = payers.find((row) => row.name === 'Mühasib')?.name ?? payers[0]?.name;
    if (!payer) throw new Error('nobody may pay from the box');
    const { id: receivedById } =
      (await api.get<{ id: string }[]>(`/users/cash-persons?${F}&direction=IN`))[0] ?? {};
    await make('/cash-operations', {
      ...{ op: 'CASH_IN', businessDate: day(), amount: 50_000, receivedById, note: 'BS5' },
    });

    interface Tank {
      id: string;
      name: string;
      leftMilli: number;
      leftValue: number;
    }
    const tankNow = async () =>
      (await api.list<Tank>(`/fuel-tanks?${F}`)).find((row) => row.name === TANK);
    interface Machine {
      figures: {
        counterMilli: number;
        fuelMilli: number;
        fuelIssueValue: number;
        repairValue: number;
        runningValue: number;
        costPerHour: number | null;
      };
    }
    const machineNow = async () => (await api.get<Machine>(`/machines/${tractor.id}?${F}`)).figures;
    const figures = async () => {
      const cash = await api.get<{ farmId: string; balance: number }[]>('/accounts/cash');
      const parties = await api.list<{ partyId: string; balance: number }>(`/balances?${F}`);
      const people = await api.list<{ employeeId: string; balance: number }>(
        `/balances/employees?${F}`,
      );
      const tank = await tankNow();
      const machine = await machineNow();
      return {
        cash: cash.find((row) => row.farmId === farm.id)?.balance,
        supplier: parties.find((row) => row.partyId === supplierId)?.balance ?? 0,
        litres: (tank?.leftMilli ?? 0) / 1_000,
        value: tank?.leftValue ?? 0,
        machineLitres: machine.fuelMilli / 1_000,
        machineCost: machine.runningValue,
        wages: sum(await api.list<{ open: number }>(`/balances/wages?${F}`), (row) => row.open),
        driver: sum(people, (row) => row.balance),
      };
    };
    let now = {
      ...{ cash: 50_000, supplier: 0, litres: 0, value: 0, machineLitres: 0, machineCost: 0 },
      ...{ wages: 0, driver: 0 },
    };
    const moved = async (name: string, change: Partial<typeof now> = {}) => {
      const next = { ...now };
      for (const [key, by] of Object.entries(change)) next[key as keyof typeof now] += by;
      now = next;
      expect.soft(await figures(), name).toEqual(now);
    };
    await moved('500 ₼ in the box');

    // The Menecer works with the machines; the Mühasib may not (BE roles: machinery VIEW).
    const ui = await signIn(browser, 'menecer', farm.id);
    const { page, dialog } = ui;
    const y = az.machinery.fuel;
    const work = fieldWork(ui, api, farm.id, crew);
    const act = async (name: string) => {
      await ui.open('/machinery?tab=fuel');
      await page.getByRole('button', { name, exact: true }).click();
      await dialog.waitFor();
    };
    const pickTank = async () => {
      await ui.field(y.purchase.tank).selectOption((await tankNow())?.id ?? '');
    };

    await test.step('the first tank', async () => {
      await act(y.noTank.create);
      await ui.field(y.tankForm.name).fill(TANK);
      await ui.field(y.tankForm.capacity).fill('1000');
      await ui.save(y.tankForm.create);
      expect.soft(await tankNow()).toMatchObject({ leftMilli: 0, leftValue: 0 });
    });

    await test.step('fuel is bought twice on credit', async () => {
      for (const [litres, price, cost] of [
        [100, '1,2', 12_000],
        [50, '1,3', 6_500],
      ] as const) {
        await act(y.actions.purchase);
        await pickTank();
        await ui.field(y.purchase.litres).fill(String(litres));
        await ui.field('Qiymət').fill(price);
        await ui.pick(y.purchase.supplier, supplier);
        await ui.field(y.purchase.pay).selectOption('CREDIT');
        await ui.pick(y.purchase.assignedBy, boss);
        await ui.save(y.purchase.save);
        await moved(`${litres} L`, { supplier: cost, litres, value: cost });
      }
    });

    await test.step('30 L to the tractor; more than the tank holds is refused', async () => {
      await act(y.actions.issue);
      await pickTank();
      await ui.field(y.issue.machine).selectOption(tractor.id);
      await ui.field(y.purchase.litres).fill('151');
      await expect.soft(dialog.getByText(y.issue.over)).toBeVisible();
      await expect.soft(ui.button(y.issue.save)).toBeDisabled();
      await ui.field(y.purchase.litres).fill('30');
      await ui.save(y.issue.save);
      await moved('given', { litres: -30, value: -3_600, machineLitres: 30, machineCost: 3_600 });
    });

    const f = az.fieldWork;
    await test.step('mowing of sort A with the tractor, its driver and 20 L', async () => {
      const job = await work.plan(az.registry.system.tasks.MOWING, '2', async () => {
        await work.onlySort(a.name);
        await ui.field(f.machine.machine).selectOption(tractor.id);
        await expect(ui.field(f.machine.driver)).toHaveValue(driverId);
      });
      await moved('a plan costs nothing');
      await work.openComplete(job.docNo);
      await ui.field(f.complete.actual).fill('6');
      await ui.field(put(f.machine.hours, { machine: TRACTOR })).fill('6,5');
      await ui.field(f.machine.fuel).fill('20');
      await work.owed(boss);
      await shows(ui, dialog, [money(5_200)]);
      await ui.save(f.complete.submit);
      await moved('the crew, the driver and the fuel', {
        ...{ wages: 5_000, driver: 5_200 },
        ...{ litres: -20, value: -2_400, machineLitres: 20, machineCost: 2_400 },
      });
      const fact = await api.get<{
        machineHoursMilli: number;
        driverId: string;
        driverWage: number;
        fuel: { litresMilli: number; viaWorkEntry: boolean; value: number }[];
      }>(`/work-entries/${job.id}?${F}`);
      expect.soft(fact).toMatchObject({
        ...{ machineHoursMilli: 6_500, driverId, driverWage: 5_200 },
        fuel: [{ litresMilli: 20_000, viaWorkEntry: true, value: 2_400 }],
      });
      expect.soft((await machineNow()).counterMilli).toBe(106_500);
    });

    await test.step('the tank is counted: 60 L are missing', async () => {
      // The form asks for the difference from a route the backend does not have yet (BACKEND_REQUESTS.md).
      ui.allow(['404 preview']);
      await act(y.actions.count);
      await pickTank();
      await ui.field(y.count.fact).fill('40');
      await expect
        .soft(ui.button(y.count.save), 'a difference waits for its reason')
        .toBeDisabled();
      await ui.field(y.count.reason).fill(`BS5 sızma ${TAG}`);
      await ui.save(y.count.save);
      ui.allow([]);
      await moved('a loss, no money, no debt', { litres: -60, value: -7_300 });
      const [count] = await api.list<{ takenMilli: number; takenValue: number; reason: string }>(
        `/fuel-moves?${F}&kind=COUNT`,
      );
      expect
        .soft(count)
        .toMatchObject({ takenMilli: 60_000, takenValue: 7_300, reason: `BS5 sızma ${TAG}` });
    });

    await test.step('a service is a record of the tractor, no money', async () => {
      const m = az.machinery;
      await ui.open('/machinery');
      await page.getByRole('button', { name: starts(TRACTOR) }).click();
      await page.getByRole('button', { name: m.actions.service }).click();
      await expect.soft(ui.field(m.service.counter)).toHaveValue('106,5');
      await ui.field(m.service.note).fill(`BS5 yağ ${TAG}`);
      await ui.field(m.service.nextField).fill('106');
      await expect.soft(dialog.getByRole('alert').first()).toBeVisible();
      await ui.field(m.service.nextField).fill('350');
      await ui.save(m.service.save);
      const [line] = await api.list<{ note: string; atHoursMilli: number }>(
        `/machines/${tractor.id}/services?${F}`,
      );
      expect.soft(line).toMatchObject({
        ...{ note: `BS5 yağ ${TAG}`, atHoursMilli: 106_500, nextServiceMilli: 350_000 },
      });
      await moved('nothing is paid');
    });

    await test.step('its repair is paid by the Mühasib', async () => {
      const M = await signIn(browser, 'muhasib', farm.id);
      const fi = az.finance;
      const ex = fi.expenseForm;
      await M.open('/finance?tab=opex');
      await M.page.getByRole('button', { name: fi.tabs.opex.action, exact: true }).click();
      await M.pick(ex.category, az.registry.system.fincat.REPAIRS);
      await M.dialog
        .getByRole('textbox', { name: starts(ex.amount) })
        .first()
        .fill('50');
      await M.field(ex.machine).selectOption(tractor.id);
      await M.button(ex.pay.PAID).click();
      await M.pick(fi.cashOp.assignedBy, boss);
      await M.pick(fi.payment.paidBy, payer);
      await M.save(ex.save);
      await moved('a cost of the tractor', { cash: -5_000, machineCost: 5_000 });
      expect.soft(M.problems).toEqual([]);
      await M.page.context().close();
    });

    await test.step('the harvest', async () => {
      const job = await work.plan(az.registry.system.tasks.HARVEST, '3');
      await work.openComplete(job.docNo);
      await work.harvest([
        [a.name, '750'],
        [b.name, '250'],
      ]);
      await work.owed(boss);
      await ui.save(f.complete.submit);
      await moved('the pickers’ wage', { wages: 7_500 });
    });

    await test.step('the cost price holds the tractor, not the lost fuel', async () => {
      const { fruit, lines } = await api.get<{
        fruit: { totalAmount: number; costPerKgE4: number };
        lines: {
          varietyId: string;
          directAmount: number;
          sharedAmount: number;
          totalAmount: number;
          costPerKgE4: number;
        }[];
      }>(`/finance/maya?${F}&seasonId=${season.id}`);
      const of = (id: string) => {
        const row = lines.find((line) => line.varietyId === id);
        return [row?.directAmount, row?.sharedAmount, row?.totalAmount, row?.costPerKgE4];
      };
      expect
        .soft({ a: of(a.id), b: of(b.id), fruit: [fruit.totalAmount, fruit.costPerKgE4] })
        .toEqual({
          a: [12_600, 12_075, 24_675, 3_290],
          b: [0, 4_025, 4_025, 1_610],
          fruit: [28_700, 2_870],
        });
      const shares = await api.list<{ source: string; amount: number }>(
        `/finance/maya/explain?${F}&seasonId=${season.id}`,
      );
      expect
        .soft(
          sum(
            shares.filter((row) => row.source === 'FUEL'),
            (row) => row.amount,
          ),
          'the fuel of the crop: given and burnt, never lost',
        )
        .toBe(6_000);
    });

    await test.step('the screens say the same at the end', async () => {
      expect.soft(now).toEqual({
        ...{ cash: 45_000, supplier: 18_500, litres: 40, value: 5_200, machineLitres: 50 },
        ...{ machineCost: 11_000, wages: 12_500, driver: 5_200 },
      });
      expect.soft(await machineNow()).toMatchObject({
        ...{ fuelIssueValue: 6_000, repairValue: 5_000, runningValue: 11_000, costPerHour: 1_692 },
      });
      const main = page.locator('main');
      await ui.open('/machinery?tab=fuel');
      await shows(ui, main, [put(y.tank.litres, { litres: 40 }), money(5_200), money(7_300)]);
      await ui.open('/machinery');
      await page.getByRole('button', { name: starts(TRACTOR) }).click();
      await page.getByRole('tab', { name: az.machinery.detailTabs.costs }).click();
      await shows(ui, main, [money(6_000), money(5_000), money(11_000), money(1_692)]);
      await ui.open('/finance?tab=cost-price');
      await main
        .getByRole('button', { name: starts('Alma') })
        .first()
        .click();
      await shows(ui, main, ['0,3290', '0,1610', '0,2870']);
    });
    expect(ui.problems).toEqual([]);
  } finally {
    await farm.archive();
  }
});
