import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT3 Məsrəf, Saxlama lotları, Ziyan (owner 2026-12-20, docs/inventory/drafts/lt3-finance-text.md LT3-48 .. LT3-53):
// definitions move into the «i» beside the title or the count; figures and the Ziyan rule's first sentence stay.
const t = i18n.t.bind(i18n);

function open(tab: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}

/** Opens the «i» that sits beside `element` (same parent) and returns the open toggletip. */
async function openTip(user: ReturnType<typeof open>['user'], element: HTMLElement) {
  await user.click(
    within(element.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return within(await screen.findByRole('dialog'));
}

test('LT3-48: «Ümumi məsrəf» has no caption line; the categories sit in its «i», the year in the select', async () => {
  const { user } = open('opex');
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  const title = screen.getByRole('heading', { name: t('finance.expenses.total') });
  expect(screen.queryByText(/işçilik, dərman, gübrə/)).toBeNull();
  expect(screen.getByRole('combobox', { name: t('finance.expenses.year') })).toHaveValue('2026');
  const tip = await openTip(user, title);
  expect(tip.getByText(t('finance.expenses.totalTip'))).toBeInTheDocument();
});

test('LT3-50: «Veriləcəklər» keeps «Cəmi —» visible; the definition is in its «i»', async () => {
  const { user } = open('opex');
  const title = await screen.findByRole('heading', { name: t('finance.expenses.debtsTitle') });
  const section = within(title.closest('section')!);
  expect(section.queryByText(/Ödənilməmiş borclar/)).toBeNull();
  expect(section.getByText(t('finance.expenses.debtsTotal'))).toBeVisible();
  const tip = await openTip(user, title);
  expect(tip.getByText(t('finance.expenses.debtsTip', { scope: 'Quba Bağı' }))).toBeInTheDocument();
});

test('LT3-52: the lot definition left the callout for the «i» beside the count', async () => {
  const { user } = open('storage-lots');
  const count = await screen.findByText(t('finance.lots.count', { count: 2, open: 2 }));
  expect(screen.queryByText(t('finance.lots.note'))).toBeNull();
  const tip = await openTip(user, count);
  expect(tip.getByText(t('finance.lots.note'))).toBeInTheDocument();
});

test('LT3-53: Ziyan keeps «MƏSRƏF DEYİL» visible; the rest of the rule is in the «i» beside it', async () => {
  const { user } = open('write-offs');
  const rule = await screen.findByText(t('finance.writeOffs.note'));
  expect(rule).toBeVisible();
  expect(screen.queryByText(t('finance.writeOffs.noteMore'))).toBeNull();
  const tip = await openTip(user, rule);
  expect(tip.getByText(t('finance.writeOffs.noteMore'))).toBeInTheDocument();
});
