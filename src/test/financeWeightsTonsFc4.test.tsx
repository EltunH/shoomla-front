import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Group FC, slice FC4 (audit F2-07, owner OQ-15): the `qtyKgStr` cells of the lot and load screens show tons from
// 1 000 kq and keep two kq decimals below (P:8212); the plain «{n} kq» cells stay kq (P:4352-4370, P:12428, P:12445).
// Behaviour table docs/inventory/drafts/finance-weights-tons-fc4.md W-1 .. W-14. Mock seed: LT-001 Golden 300 kq,
// LT-002 Golden 1 500 kq (Quba Bağı); loads GS-002 2 000 kq, GS-001 1 200 kq, GS-004 300 kq.
const t = i18n.t.bind(i18n);
const plain = (text: string | null) => (text ?? '').replace(/ /g, ' ');
const cellsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => plain(cell.textContent));

async function openLots() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-002' }) });
  return view;
}
const lotRow = (docNo: string) =>
  screen.getByRole('button', { name: t('finance.lots.openOf', { docNo }) }).closest('tr')!;

test('W-1, W-2: the lot list «İlkin» / «Qalıq» show tons from 1 000 kq, kq below', async () => {
  await openLots();
  expect(cellsOf(lotRow('LT-002'))).toEqual(expect.arrayContaining(['1,5 t']));
  expect(cellsOf(lotRow('LT-002')).filter((cell) => cell === '1,5 t')).toHaveLength(2);
  expect(cellsOf(lotRow('LT-001')).filter((cell) => cell === '300 kq')).toHaveLength(2);
});

test('W-3 .. W-6: the lot card «QALIQ» is in tons; the sort table and «İstehsal» detail stay kq', async () => {
  const { user } = await openLots();
  await user.click(
    screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-002' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: 'LT-002 · Alma' }));
  await card.findByText(t('finance.lots.sourceOwn'));
  const detail = card.getByText(
    plain(t('finance.lots.leftDetail', { sold: '0 kq', all: '1,5 t' })),
    { normalizer: plain },
  );
  expect(detail).toBeVisible();
  expect(card.getByText('1,5 t', { normalizer: plain })).toBeVisible();
  // P:4352-4370: the sort table keeps «{n} kq» (İlkin and Qalıq).
  expect(card.getAllByText('1 500 kq', { normalizer: plain })).toHaveLength(2);
  // P:12428: «İstehsal — Golden · 1 500 kq × …».
  expect(card.getByText(/^1 500 kq × /, { normalizer: plain })).toBeVisible();
});

test('W-8, W-13: the lot form «Cəmi» keeps two kq decimals below 1 000 kq and shows tons from it', async () => {
  const { user } = await openLots();
  await user.click(screen.getByRole('button', { name: t('finance.tabs.storage-lots.action') }));
  const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
  await user.selectOptions(
    await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
    'Alma',
  );
  const variety = form.getByRole('combobox', { name: t('finance.lotForm.lineVariety', { n: 1 }) });
  await user.click(variety);
  await user.click(await within(variety.parentElement!).findByRole('option', { name: 'Fuji' }));
  const kg = form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) });
  for (const [typed, total] of [
    ['2,5', '2,5 kq'],
    ['999', '999 kq'],
    ['1000', '1 t'],
    ['1500', '1,5 t'],
    ['1234,567', '1,23 t'],
  ] as const) {
    await user.clear(kg);
    await user.type(kg, typed);
    expect(
      await form.findByText(plain(t('finance.lotForm.total', { total })), { normalizer: plain }),
    ).toBeVisible();
  }
});

test('W-10, W-11: Göndərmələr «Çəki» shows tons from 1 000 kq; the load card rows stay kq', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  const open = (docNo: string) =>
    screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo }) });
  const row = async (docNo: string) => cellsOf((await open(docNo)).closest('tr')!);
  expect(await row('GS-002')).toContain('2 t');
  expect(await row('GS-001')).toContain('1,2 t');
  expect(await row('GS-004')).toContain('300 kq');
  await user.click(await open('GS-002'));
  const card = within(await screen.findByRole('dialog', { name: /^GS-002 · / }));
  await card.findByText(t('finance.shipments.card.title'));
  // Map §5: «İstehsal» and the cost rows keep «{n} kq ×».
  expect(card.getAllByText(/^2 000 kq × /, { normalizer: plain }).length).toBeGreaterThan(0);
  expect(card.queryByText(/^2 t × /, { normalizer: plain })).toBeNull();
});

// FC pre-gate reader check (fcx-date sale, 2026-11-19): the Gəlir table «Miqdar» is a `qtyKgStr` cell too (P:8224,
// P:1543), the FC4 draft's W-14 read it as already in tons.
test('W-14: the Gəlir table «Miqdar» shows tons from 1 000 kq, kq below', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  const row = async (docNo: string) =>
    cellsOf(
      (
        await screen.findByRole('button', { name: t('finance.expenses.viewOf', { docNo }) })
      ).closest('tr')!,
    );
  expect(await row('GS-002')).toContain('2 t');
  expect(await row('GS-001')).toContain('1,2 t');
  expect(await row('GS-004')).toContain('300 kq');
});

test('W-12: the Məsrəf drawer chips of a load and a lot carry the weight in tons', async () => {
  signInAs('sahib@shoomla.az');
  // The load's own orchard: «+ Xərc əlavə et» is a write, «Bütün bağlar» is view only (OQ-2 c, BW7).
  useFarmScopeStore.setState({ selection: 'f1' });
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo: 'GS-002' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: /^GS-002 · / }));
  await user.click(await card.findByRole('button', { name: t('finance.shipments.card.addCost') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  expect(
    await drawer.findByText(/^GS-002 · 25\.09\.2026 · .+ · 2 t$/, { normalizer: plain }),
  ).toBeVisible();
});

test('W-12: the lot chip «LT-002 · 05.10.2026 · Alma · 1,5 t»', async () => {
  const { user } = await openLots();
  await user.click(
    screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-002' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: 'LT-002 · Alma' }));
  await user.click(await card.findByRole('button', { name: t('finance.shipments.card.addCost') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  expect(
    await drawer.findByText('LT-002 · 05.10.2026 · Alma · 1,5 t', { normalizer: plain }),
  ).toBeVisible();
});
