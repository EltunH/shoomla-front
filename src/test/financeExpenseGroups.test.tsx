import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { todayIso } from '@/features/plantings';
import { configureApiAuth } from '@/shared/api';
import { db } from '@/mocks/db';
import { PRODUCTS } from '@/mocks/fixtures';
import { setHarvestDone } from '@/mocks/plantings';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 B6 (audit D-5): Məsrəf split lines over the farm-wide and per-product kvartal groups
// (inventory docs/inventory/drafts/finance-expense-split-groups.md).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const line = (key: 'lineParcel' | 'lineAmount' | 'lineVariety' | 'lineRows', n: number) =>
  t(`finance.expenseForm.${key}`, { ...BASE_TERMS, n });

async function openSplit() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.opex.action') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  await view.user.click(
    drawer.getByRole('button', { name: t('finance.expenseForm.scopeSplit', BASE_TERMS) }),
  );
  const pick = async (n: number, option: string) => {
    const box = drawer.getByRole('combobox', { name: line('lineParcel', n) });
    await view.user.click(box);
    await view.user.click(await within(box.parentElement!).findByRole('option', { name: option }));
  };
  return { ...view, drawer, pick };
}

const productName = (id: string) => PRODUCTS.find((item) => item.id === id)?.name ?? '';
const activeParcels = (farmId: string) =>
  db.parcels.filter((item) => item.farmId === farmId && item.status === 'ACTIVE');
const groupAll = (farm: string, farmId: string) =>
  t('finance.capexForm.objectAll', { ...BASE_TERMS, farm, count: activeParcels(farmId).length });
const groupOf = (productId: string, farmId: string) =>
  t('finance.capexForm.objectProduct', {
    ...BASE_TERMS,
    product: productName(productId),
    count: activeParcels(farmId).filter((item) => item.productId === productId).length,
  });

test('I-1, I-2, I-12: the kvartal list holds the farm-wide and per-product groups, all sorted together', async () => {
  const { user, drawer } = await openSplit();
  const box = drawer.getByRole('combobox', { name: line('lineParcel', 1) });
  await user.click(box);
  const names = within(box.parentElement!)
    .getAllByRole('option')
    .map((item) => plain(item.textContent));
  const products = [...new Set(activeParcels('f1').map((item) => item.productId))];
  const groups = [groupAll('Quba Bağı', 'f1'), ...products.map((id) => groupOf(id, 'f1'))];
  for (const group of groups) expect(names).toContain(group);
  expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b, 'az', { numeric: true })));
  expect(names).toHaveLength(groups.length + activeParcels('f1').length);
  // The group names share «hamısı» («Quba Bağı — Kvartal: hamısı (4)», owner Q128 / Q140 a; was «bütün kvartallar»).
  await user.type(box, 'hamısı');
  expect(
    within(box.parentElement!)
      .getAllByRole('option')
      .map((item) => plain(item.textContent))
      .toSorted(),
  ).toEqual(groups.toSorted());
});

test('I-4, I-5: a group line shows the hint instead of rows and lists the sorts of its kvartals', async () => {
  const { user, drawer, pick } = await openSplit();
  const alma = PRODUCTS.find((item) => item.name === 'Alma' && item.farmId === 'f1')!;
  await pick(1, groupOf(alma.id, 'f1'));
  expect(drawer.getByText(t('finance.expenseForm.groupHint', BASE_TERMS))).toBeVisible();
  expect(drawer.queryByRole('textbox', { name: line('lineRows', 1) })).toBeNull();
  const sort = drawer.getByRole('combobox', { name: line('lineVariety', 1) });
  await user.click(sort);
  const sorts = within(sort.parentElement!)
    .getAllByRole('option')
    .map((item) => item.textContent);
  expect(sorts).toEqual(expect.arrayContaining(['Golden', 'Fuji']));
  // Back to one kvartal: the rows input returns.
  await pick(1, 'Alma bağı · 1-ci kvartal');
  expect(drawer.getByRole('textbox', { name: line('lineRows', 1) })).toBeVisible();
  expect(drawer.queryByText(t('finance.expenseForm.groupHint', BASE_TERMS))).toBeNull();
});

test('I-7, I-8, I-9: group lines save as `objectGroup` lines; CƏMİ is their sum; the row names the groups', async () => {
  const sent: unknown[] = [];
  const listen = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/finance/events')) {
      void request
        .clone()
        .json()
        .then((body) => sent.push(body));
    }
  };
  server.events.on('request:start', listen);
  try {
    const { user, drawer, pick } = await openSplit();
    const alma = PRODUCTS.find((item) => item.name === 'Alma' && item.farmId === 'f1')!;
    await pick(1, groupOf(alma.id, 'f1'));
    await user.type(drawer.getByRole('textbox', { name: line('lineAmount', 1) }), '30');
    await user.click(
      drawer.getByRole('button', { name: t('finance.expenseForm.addLine', BASE_TERMS) }),
    );
    await pick(2, groupAll('Quba Bağı', 'f1'));
    await user.type(drawer.getByRole('textbox', { name: line('lineAmount', 2) }), '20');
    expect(await drawer.findByText(plain(formatMoney(5_000)))).toBeVisible();
    const person = (label: string) =>
      drawer.getByRole('combobox', { name: (name) => name.startsWith(label) });
    for (const label of [t('finance.cashOp.assignedBy'), t('finance.payment.paidBy')]) {
      await user.click(person(label));
      await user.click(
        await within(person(label).parentElement!).findByRole('option', { name: 'Elşən Quliyev' }),
      );
    }
    const save = drawer.getByRole('button', { name: t('finance.expenseForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      amount: 5_000,
      lines: [
        { objectGroup: alma.id, amount: 3_000 },
        { objectGroup: 'ALL', amount: 2_000 },
      ],
    });
    expect((sent[0] as { lines: object[] }).lines[0]).not.toHaveProperty('parcelId');
    const saved = db.financeEvents.find(
      (item) => item.amount === 5_000 && item.lines?.length === 2,
    );
    expect(saved?.lines?.map((item) => item.objectGroup)).toEqual([alma.id, 'ALL']);
  } finally {
    server.events.removeListener('request:start', listen);
  }
}, 30_000);

// ---- backend (mock) rules of a group line ----

const preview = (lines: Record<string, unknown>[], businessDate = todayIso()) =>
  financeApi.expensePreview({
    farmId: 'f1',
    businessDate,
    payment: 'RETRO',
    lines: lines as never,
  });
function asSahib() {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
}

test('I-11: a group line names the closed seasons of its products', async () => {
  asSahib();
  const alma = { objectGroup: 'prd-f1-alma', amount: 1_000 };
  expect((await preview([alma], '2025-06-01')).lateSeasons.map((item) => item.productName)).toEqual(
    ['Alma'],
  );
  expect(
    (await preview([{ objectGroup: 'ALL', amount: 1_000 }], '2025-06-01')).lateSeasons.map(
      (item) => item.productName,
    ),
  ).toEqual(['Alma']);
  expect(
    (await preview([{ objectGroup: 'prd-f1-saftali', amount: 1_000 }], '2025-06-01')).lateSeasons,
  ).toEqual([]);
});

test('I-13: a group line refuses rows and a sort none of its kvartals grows', async () => {
  asSahib();
  const errors = (
    await preview([
      { objectGroup: 'prd-f1-alma', amount: 1_000, rowRanges: [{ fromRow: 1, toRow: 5 }] },
      { objectGroup: 'prd-f1-saftali', amount: 1_000, varietyId: 'var-f1-golden' },
      { objectGroup: 'prd-f1-alma', amount: 1_000, varietyId: 'var-f1-golden' },
    ])
  ).lineErrors;
  expect(errors.map((item) => [item.index, item.rowsInvalid])).toEqual([
    [0, true],
    [1, false],
  ]);
});

test('I-10: the Maya shares a group line over its kvartals by area; the parts foot to the line', async () => {
  asSahib();
  // Golden «yığım bitdi» 25.09 would carry part of a line dated today out to the next season (R-07g, S3 B7).
  setHarvestDone(db.seasonMarks, 'sz-f1-alma', 'var-f1-golden', null);
  const before = await financeApi.mayaOverview('f1');
  await financeApi.createExpense({
    kind: 'EXPENSE',
    farmId: 'f1',
    businessDate: todayIso(),
    categoryId: 'fc-f1-utilities',
    amount: 10_000,
    payment: 'RETRO',
    lines: [{ objectGroup: 'prd-f1-alma', amount: 10_000 }],
    clientUuid: crypto.randomUUID(),
  });
  const after = await financeApi.mayaOverview('f1');
  const costOf = (overview: typeof before, id: string) =>
    overview.parcels.find((item) => item.parcelId === id)?.cost ?? 0;
  const members = activeParcels('f1').filter((item) => item.productId === 'prd-f1-alma');
  const added = members.map((item) => costOf(after, item.id) - costOf(before, item.id));
  expect(added.reduce((sum, value) => sum + value, 0)).toBe(10_000);
  expect(added.every((value) => value > 0)).toBe(true);
  const others = activeParcels('f1').filter((item) => item.productId !== 'prd-f1-alma');
  for (const item of others) expect(costOf(after, item.id)).toBe(costOf(before, item.id));
});

// ---- gate round 1 ----

test('G-1: a group line goes to every member with a season on the record date by area; a sort goes to all of them', async () => {
  asSahib();
  // Şaftalı has a season, but not on the date: its kvartals stay out of the farm-wide group.
  const saftali = db.seasons.find((item) => item.id === 'sz-f1-saftali')!;
  saftali.startOn = '2099-01-01';
  const before = await financeApi.mayaOverview('f1');
  await financeApi.createExpense({
    kind: 'EXPENSE',
    farmId: 'f1',
    businessDate: todayIso(),
    categoryId: 'fc-f1-utilities',
    amount: 10_000,
    payment: 'RETRO',
    lines: [{ objectGroup: 'ALL', amount: 10_000, varietyId: 'var-f1-gala' }],
    clientUuid: crypto.randomUUID(),
  });
  const after = await financeApi.mayaOverview('f1');
  const costOf = (overview: typeof before, id: string) =>
    overview.parcels.find((item) => item.parcelId === id)?.cost ?? 0;
  const alma = activeParcels('f1').filter((item) => item.productId === 'prd-f1-alma');
  const added = alma.map((item) => costOf(after, item.id) - costOf(before, item.id));
  // Every Alma kvartal gets its part, also those without Gala (P:12135-12137).
  expect(added.every((value) => value > 0)).toBe(true);
  expect(added.reduce((sum, value) => sum + value, 0)).toBe(10_000);
});

test('G-2: the group count and sorts read the archived kvartals too; the list offers only active ones', async () => {
  const archived = activeParcels('f1').find((item) => item.productId === 'prd-f1-alma')!;
  const almaCount = activeParcels('f1').filter((item) => item.productId === 'prd-f1-alma').length;
  const allCount = activeParcels('f1').length;
  archived.status = 'ARCHIVED';
  const { user, drawer } = await openSplit();
  const box = drawer.getByRole('combobox', { name: line('lineParcel', 1) });
  await user.click(box);
  const names = within(box.parentElement!)
    .getAllByRole('option')
    .map((item) => plain(item.textContent));
  expect(names).toContain(
    t('finance.capexForm.objectProduct', { ...BASE_TERMS, product: 'Alma', count: almaCount }),
  );
  expect(names).toContain(
    t('finance.capexForm.objectAll', { ...BASE_TERMS, farm: 'Quba Bağı', count: allCount }),
  );
  expect(names).toHaveLength(
    allCount - 1 + 1 + new Set(activeParcels('f1').map((item) => item.productId)).size,
  );
});

test('G-8: a product with no season at all counts as in season (virtual season, P:7262-7266)', async () => {
  asSahib();
  // Şaftalı has no season row on the farm: its kvartal is still a member of the farm-wide group.
  db.seasons = db.seasons.filter(
    (item) => !(item.farmId === 'f1' && item.productId === 'prd-f1-saftali'),
  );
  const before = await financeApi.mayaOverview('f1');
  await financeApi.createExpense({
    kind: 'EXPENSE',
    farmId: 'f1',
    businessDate: todayIso(),
    categoryId: 'fc-f1-utilities',
    amount: 10_000,
    payment: 'RETRO',
    lines: [{ objectGroup: 'prd-f1-saftali', amount: 10_000 }],
    clientUuid: crypto.randomUUID(),
  });
  const after = await financeApi.mayaOverview('f1');
  const costOf = (overview: typeof before, id: string) =>
    overview.parcels.find((item) => item.parcelId === id)?.cost ?? 0;
  const saftali = activeParcels('f1').filter((item) => item.productId === 'prd-f1-saftali');
  const added = saftali.map((item) => costOf(after, item.id) - costOf(before, item.id));
  expect(added.reduce((sum, value) => sum + value, 0)).toBe(10_000);
});
