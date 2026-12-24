import { expect, test } from '@playwright/test';
import {
  az,
  day,
  farmNamed,
  money,
  newFarm,
  put,
  shows,
  signIn,
  signInApi,
  starts,
  sum,
  TAG,
} from './helpers';

// Chain 5, boxes of 3 ₼ from the shop to the customer and to the second orchard, by hand, in qəpik (BE = the backend repo):
//   100 bought in cash: 30 000 out of the kassa, capital and no expense (BE test/scenarios/tara.spec.ts «sent, returned»)
//   40 sent with a deposit of 8 000, 10 back with 2 000 of it: 70 here, 30 there, 6 000 of deposit open
//   counted 67: 3 are gone, a loss of 3 × 300 = 900, no money (BE materials/services/tara-move.service.ts, the count)
//   7 to the second orchard, no money: 60 here
//   kassa 50 000 − 30 000 + 8 000 − 2 000 = 26 000; 60 + 30 + 7 + 3 lost = the 100 bought
const SECOND = 'Demo Bağı 2';
const BOX = `BS5 Yeşik ${TAG}`;
const PIECES = 1_000;

test('tara: bought, sent with a deposit, back in part, counted short, given to the second orchard', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const other = await farmNamed(api, SECOND);
  const farm = await newFarm(api, `BS5 Tara ${TAG}`);
  const F = `farmId=${farm.id}`;
  const make = <T = { id: string }>(path: string, body: object) =>
    api.create<T>(path, { farmId: farm.id, ...body });
  interface Type {
    id: string;
    name: string;
    price: number;
    inFarmMilli: number;
    outMilli: number;
    updatedAt: string;
  }
  const typeIn = async (farmId: string) =>
    (await api.list<Type>(`/tara-types?farmId=${farmId}`)).find((row) => row.name === BOX);

  try {
    const supplier = `BS5 Satıcı ${TAG}`;
    const supplierId = (await make('/parties', { name: supplier, type: 'SUPPLIER' })).id;
    const customer = `BS5 Alıcı ${TAG}`;
    const customerId = (await make('/parties', { name: customer, type: 'CUSTOMER' })).id;
    const boss = `BS5 Usta ${TAG}`;
    await make('/employees', { name: boss, gender: 'MALE', salary: 50_000 });
    // The Menecer's own hand moves the money of their receipts.
    const manager = await signInApi('menecer');
    const hands = await manager.get<{ id: string; name: string }[]>(
      `/users/cash-persons?${F}&direction=OUT`,
    );
    const hand = hands.find((row) => row.name === 'Menecer') ?? hands[0];
    if (!hand) throw new Error('nobody may pay from the box');
    const ownHand = (
      await api.get<{ id: string; name: string }[]>(`/users/cash-persons?${F}&direction=OUT`)
    )[0];
    if (!ownHand) throw new Error('the Owner may not pay from the box');
    await make('/cash-operations', {
      ...{ op: 'CASH_IN', businessDate: day() },
      ...{ amount: 50_000, receivedById: ownHand.id, note: 'BS5' },
    });

    interface Holder {
      partyId: string | null;
      typeName: string;
      balanceMilli: number;
      deposit?: number | null;
    }
    const figures = async () => {
      const cash = await api.get<{ farmId: string; balance: number }[]>('/accounts/cash');
      const type = await typeIn(farm.id);
      const held = (await api.list<Holder>(`/tara/balances?${F}`)).filter(
        (row) => row.partyId === customerId,
      );
      const board = await api.get<{
        expense: number;
        capexAllYears: number;
        lossYear: { count: number; value: number };
      }>(`/dashboard/summary?${F}`);
      const debts = await api.list<{ partyId: string; balance: number }>(`/balances?${F}`);
      return {
        cash: cash.find((row) => row.farmId === farm.id)?.balance,
        here: type?.inFarmMilli ?? 0,
        // The type's own «kənarda» and the customer's card say one figure.
        out: [type?.outMilli ?? 0, sum(held, (row) => row.balanceMilli)],
        deposit: sum(held, (row) => row.deposit ?? 0),
        second: (await typeIn(other.id))?.inFarmMilli ?? 0,
        capital: board.capexAllYears,
        loss: [board.lossYear.count, board.lossYear.value],
        expense: board.expense,
        debts: [supplierId, customerId].map(
          (id) => debts.find((row) => row.partyId === id)?.balance ?? 0,
        ),
      };
    };
    let now = {
      cash: 50_000,
      here: 0,
      out: 0,
      deposit: 0,
      second: 0,
      capital: 0,
      loss: 0,
      lost: 0,
    };
    const moved = async (name: string, change: Partial<typeof now> = {}) => {
      const next = { ...now };
      for (const [key, by] of Object.entries(change)) next[key as keyof typeof now] += by;
      now = next;
      const { out, loss, lost, ...rest } = now;
      expect.soft(await figures(), name).toEqual({
        ...rest,
        ...{ out: [out, out], loss: [lost, loss], expense: 0, debts: [0, 0] },
      });
    };
    await moved('500 ₼ in the box');

    const ui = await signIn(browser, 'menecer', farm.id);
    const { page, dialog } = ui;
    const m = az.materials.tara;
    const mv = m.move;
    const tara = async (on = ui) => {
      await on.open('/materials');
      await on.page.getByRole('button', { name: 'Tara', exact: true }).click();
      await on.page.getByRole('heading', { name: m.blocks.journal.title }).waitFor();
    };
    const chooseType = async (on = ui) => {
      const option = on.field(m.count.type).locator('option', { hasText: BOX }).first();
      await option.waitFor({ state: 'attached' });
      await on.field(m.count.type).selectOption(await option.getAttribute('value'));
    };
    const receipt = async (kind: string, pieces: string, on = ui) => {
      await tara(on);
      await on.page.getByRole('button', { name: m.newReceipt }).click();
      await on.dialog.getByTestId('tara-balance').waitFor();
      await on.field(mv.kind).selectOption(kind);
      await chooseType(on);
      await on.dialog.getByRole('spinbutton', { name: starts(mv.qty) }).fill(pieces);
    };
    const deposit = (manats: string) =>
      dialog.getByRole('textbox', { name: /^Depozit/ }).fill(manats);

    await test.step('the type with its price', async () => {
      const tf = m.typeForm;
      await tara();
      await page.getByRole('button', { name: m.newType, exact: true }).click();
      await dialog.getByRole('textbox', { name: starts(tf.name) }).fill(BOX);
      await dialog.getByRole('spinbutton', { name: starts(tf.price) }).fill('3');
      await ui.save(tf.save);
      expect.soft(await typeIn(farm.id)).toMatchObject({ price: 300, inFarmMilli: 0 });
      await moved('a type is no box');
    });

    // The money of a purchase is a finance record: the Menecer's form has none (BE roles; owner Q3).
    const owner = await signIn(browser, 'sahib', farm.id);
    await test.step('100 are bought in cash, by the Owner', async () => {
      await receipt('alis', '100', owner);
      await owner.pick(m.money.supplier, supplier);
      await owner.pick(m.money.assignedBy, boss);
      await owner.pick(m.money.paidBy, ownHand.name);
      await owner.save(mv.submit);
      await moved('capital, no expense', {
        ...{ cash: -30_000, here: 100 * PIECES, capital: 30_000 },
      });
    });

    await test.step('40 are sent with a deposit of 80 ₼; more than is left is not', async () => {
      await receipt('gonder', '40');
      await ui.pick(mv.to, customer);
      await deposit('80');
      await ui.pick(mv.depositReceiver, hand.name);
      await ui.save(mv.submit);
      const boxes = 40 * PIECES;
      await moved('sent', { cash: 8_000, here: -boxes, out: boxes, deposit: 8_000 });
      await receipt('gonder', '61');
      await ui.pick(mv.to, customer);
      await expect
        .soft(page.getByText(put(mv.errors.over, { place: farm.name, qty: '60' })).first())
        .toBeVisible();
      await expect.soft(ui.button(mv.submit)).toBeDisabled();
      await moved('refused, nothing moved');
    });

    await test.step('10 come back, 20 ₼ of the deposit with them; more than the deposit is not paid', async () => {
      await receipt('qayit', '10');
      await ui.pick(mv.from, customer);
      await deposit('81');
      await expect
        .soft(page.getByText(put(mv.errors.depositOver, { amount: money(8_000) })))
        .toBeVisible();
      await deposit('20');
      await ui.pick(mv.depositPayer, hand.name);
      await ui.save(mv.submit);
      const boxes = 10 * PIECES;
      await moved('back in part', { cash: -2_000, here: boxes, out: -boxes, deposit: -2_000 });
    });

    await test.step('counted: 3 are missing, and why', async () => {
      await tara();
      await page.getByRole('button', { name: m.count.button, exact: true }).click();
      await dialog.getByTestId('tara-count-system').waitFor();
      await chooseType();
      await dialog.getByRole('spinbutton').fill('67');
      await expect.soft(ui.button(m.count.save), 'a shortage waits for its reason').toBeDisabled();
      await ui.field(m.count.reason).fill(`BS5 sınıb ${TAG}`);
      await ui.save(m.count.save);
      await moved('a loss, no money', { here: -3 * PIECES, loss: 900, lost: 1 });
    });

    await test.step('7 go to the second orchard, by the Owner', async () => {
      await receipt('kocur', '7', owner);
      await owner.pick(mv.to, other.name);
      await owner.save(mv.submit);
      await moved('no money between them', { here: -7 * PIECES, second: 7 * PIECES });
      expect.soft(owner.problems).toEqual([]);
      await owner.page.context().close();
    });

    await test.step('the screens say the same at the end', async () => {
      const { loss, lost, ...rest } = now;
      expect.soft({ ...rest, loss, lost }).toEqual({
        ...{ cash: 26_000, here: 60_000, out: 30_000, deposit: 6_000, second: 7_000 },
        ...{ capital: 30_000, loss: 900, lost: 1 },
      });
      const main = page.locator('main');
      await tara();
      await shows(ui, main, [
        put(m.types.split, { inFarm: '60', out: '30' }),
        customer,
        money(6_000),
        put(m.transfer.to, { farm: other.name }),
      ]);
      await ui.open('/finance?tab=write-offs');
      await shows(ui, main, [
        put(az.finance.writeOffs.taraObject.TARA_COUNT, { type: BOX }),
        `BS5 sınıb ${TAG}`,
        money(900),
      ]);
      await ui.open('/finance?tab=capex');
      await shows(ui, main, [money(30_000)]);
      await ui.open('/finance?tab=cash');
      await shows(ui, main, [money(26_000)]);
    });
    expect(ui.problems).toEqual([]);
  } finally {
    // The second orchard keeps no box of the chain: they come back, its type is switched off.
    const there = await typeIn(other.id);
    if (there) {
      const mine = await typeIn(farm.id);
      if (there.inFarmMilli > 0)
        await api.create('/tara-moves/transfers', {
          ...{ farmId: other.id, typeId: there.id, toFarmId: farm.id, toTypeId: mine?.id },
          ...{ businessDate: day() },
          quantityMilli: there.inFarmMilli,
        });
      const { updatedAt } = (await typeIn(other.id)) ?? there;
      await api.send('PATCH', `/tara-types/${there.id}`, {
        ...{ farmId: other.id, updatedAt, active: false },
      });
    }
    await farm.archive();
  }
});
