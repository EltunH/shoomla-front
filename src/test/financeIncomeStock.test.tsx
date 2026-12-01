import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { configureApiAuth, isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatKg, formatWeight } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';

// S3 B5 (audit D-3, D-4, D-6): the «Yeni gəlir» drawer stock line lot part, the journal harvest warning and «Qəbul
// edən» by the kassa-in permission (inventory docs/inventory/drafts/finance-income-drawer-stock.md).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const kg = (gram: number) => plain(formatKg(gram));

async function openDrawer() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), query);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  const stockLine = async () => plain((await drawer.findByText(/^Bu sezon: yığılıb/)).textContent);
  return { ...view, drawer, pick, stockLine };
}

// Mock seed, Quba Bağı: Golden harvested 5 000 kq (gate BG3 G-26), sold 3 200 kq; Fuji harvested 1 000 kq, sold 0; own open lots of
// Golden LT-001 300 kq + LT-002 1 500 kq (src/mocks/finance.ts, raised from 500 kq in S3 FC4).
const lotPart = (inLots: number, free: number) =>
  plain(t('finance.incomeForm.stockLots', { inLots: formatKg(inLots), free: formatKg(free) }));

test('I-1, I-3, I-4: a sort with own open lots adds « — bunun {n} kq-ı açıq lotlardadır (sərbəst {m} kq)» before any quantity', async () => {
  const { pick, stockLine } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await waitFor(async () =>
    expect(await stockLine()).toBe(
      `Bu sezon: yığılıb ${kg(5_000_000)} · satılıb ${kg(3_200_000)} · qalıq ${kg(1_800_000)}${lotPart(1_800_000, 0)}`,
    ),
  );
  expect(lotPart(1_800_000, 0)).toBe(' — bunun 1 800 kq-ı açıq lotlardadır (sərbəst 0 kq)');
});

test('I-2: a sort without open own lots has no lot part', async () => {
  const { pick, stockLine } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  expect(await stockLine()).toBe(
    `Bu sezon: yığılıb ${kg(1_000_000)} · satılıb ${kg(0)} · qalıq ${kg(1_000_000)}`,
  );
});

test('I-5: closed and purchase lots are not counted; the free part is the remainder less the lots', async () => {
  const [first, second] = db.storageLots as [
    (typeof db.storageLots)[0],
    (typeof db.storageLots)[0],
  ];
  first.lines = [{ varietyName: 'Golden', quantityGram: 100_000, unitPrice: null }];
  second.status = 'CLOSED';
  db.storageLots.push({
    ...first,
    id: 'lot-buy',
    docNo: 'LT-009',
    isPurchase: true,
    lines: [{ varietyName: 'Golden', quantityGram: 400_000, unitPrice: 50 }],
  });
  const { pick, stockLine } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  // 1 800 kq remainder less the one open own lot's 100 kq.
  await waitFor(async () => expect(await stockLine()).toContain(lotPart(100_000, 1_700_000)));
});

// Alma on Quba Bağı: harvest 5 000 + 1 000 kq = 6 000 kq (gate BG3 G-26); sales 3 200 kq.
const journal = (soldGram: number) =>
  plain(
    t('finance.incomeForm.warnJournal', {
      harvested: formatWeight(6_000_000),
      sold: formatWeight(soldGram),
    }),
  );

test('I-7, I-10: sales of the product over its journal harvest → the journal warning, product-wide', async () => {
  const { user, drawer, pick } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '99999');
  const expected = journal(3_200_000 + 99_999_000);
  expect(expected).toBe(
    'Jurnaldakı yığım faktı cəmi 6 t göstərir, sizin satışların cəmi isə 103,2 t olur — satış yığımdan artıq görünür. Qeydə mane olmur, yoxlama xəbərdarlığıdır.',
  );
  await waitFor(() => expect(plain(drawer.getByText(/^Jurnaldakı/).textContent)).toBe(expected));
  // Another sort of the same product: the same harvest and sales.
  await user.clear(drawer.getByRole('combobox', { name: /^Məhsul & sort/ }));
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await waitFor(() => expect(plain(drawer.getByText(/^Jurnaldakı/).textContent)).toBe(expected));
});

test('I-8, I-9: no quantity, or sales within the harvest → no journal warning', async () => {
  const { user, drawer, pick } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await drawer.findByText(/^Bu sezon: yığılıb/);
  expect(drawer.queryByText(/^Jurnaldakı/)).toBeNull();
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '1');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1');
  await drawer.findByText(/^Bu sezon: yığılıb/);
  // 3 201 kq sold of 4 500 kq harvested.
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(drawer.queryByText(/^Jurnaldakı/)).toBeNull();
});

test('I-11, I-12: «Digər məhsul…» shows only the free-name warning, also after a switch to «Xidmət / Digər gəlir»', async () => {
  const { user, drawer, pick } = await openDrawer();
  await pick(/^Məhsul & sort/, 'Digər', /^Digər məhsul/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '99999');
  expect(await drawer.findByText(t('finance.incomeForm.warnOtherProduct'))).toBeVisible();
  expect(drawer.queryByText(/^Jurnaldakı/)).toBeNull();
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.kindOther') }));
  expect(drawer.getByText(t('finance.incomeForm.warnOtherProduct'))).toBeVisible();
});

test('I-13: «Qəbul edən» lists only the persons with the kassa-in permission', async () => {
  const { user, drawer } = await openDrawer();
  await user.click(drawer.getByRole('combobox', { name: /^Qəbul edən/ }));
  const names = within(drawer.getByRole('listbox'))
    .getAllByRole('option')
    .map((item) => item.textContent);
  expect(names).toContain('Elşən Quliyev');
  for (const name of ['Rauf Hüseynov', 'Elnur Məmmədov', 'Kamran Əliyev']) {
    expect(names).not.toContain(name);
  }
});

test('I-14: a receiver without the kassa-in permission is refused R-53', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const party = db.parties.find((item) => item.name === 'Bakı Marketləri ASC')!;
  const error = await financeApi
    .createIncome({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      businessDate: todayIso(),
      payment: 'PAID',
      varietyId: 'var-f1-fuji',
      quantityGram: 1_000,
      price: 100,
      saleType: 'LOCAL',
      partyId: party.id,
      receivedById: 'emp-f1-2',
    })
    .catch((caught: unknown) => caught);
  expect(isApiError(error) && [error.field, error.rule]).toEqual(['receivedById', 'R-53']);
});
