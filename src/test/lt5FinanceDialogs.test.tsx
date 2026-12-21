import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT5 finance dialogs (owner 2026-12-20, docs/inventory/drafts/lt5-finance-dialogs.md LT5F-1 .. LT5F-7): usage lines
// and lines that repeat the form go; rules move into the «i» beside the label or section title they explain.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

function open(tab: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}

/** Opens the «i» inside `box` (the label / title's parent) and returns the toggletip (the last dialog). */
async function openTip(user: User, box: HTMLElement) {
  await user.click(within(box).getByRole('button', { name: t('common.explain') }));
  await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(1));
  return within(screen.getAllByRole('dialog').at(-1)!);
}

test('LT5F-1: the Kassa drawer has no subtitle line under its title', async () => {
  const { user } = open('cash');
  await user.click(await screen.findByRole('button', { name: t('finance.tabs.cash.action') }));
  const drawer = await screen.findByRole('dialog', { name: t('finance.cashOp.title') });
  expect(within(drawer).queryByText(/mədaxil-məxaric və sahibkar çıxışı/)).toBeNull();
});

test('LT5F-2: Kassa sayımı shows the date without the instruction', async () => {
  const { user } = open('cash');
  await user.click(await screen.findByRole('button', { name: t('finance.cash.count') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.count.title', { farm: 'Quba Bağı' }) }),
  );
  expect(dialog.getByText(/^Tarix: \d{2}\.\d{2}\.\d{4}$/)).toBeVisible();
  expect(dialog.queryByText(/sayıb yazın/)).toBeNull();
});

test('LT5F-3: the nisyə detail has no subtitle; the info box keeps the rule', async () => {
  const { user } = open('cash');
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
    }),
  );
  const party = within(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' }));
  await user.click(await party.findByRole('button', { name: /GS-002 · 25\.09\.2026/ }));
  const dialog = within(await screen.findByRole('dialog', { name: 'GS-002 · açıq nisyə' }));
  expect(await dialog.findByText(t('finance.nisye.info'))).toBeVisible();
  expect(dialog.queryByText(/qeyd-qeyd izlənir/)).toBeNull();
});

test('LT5F-4 / LT5F-5: the lot card has no «kart CANLIDIR» line; the cost rule is in the «i» by its title', async () => {
  const { user } = open('storage-lots');
  await user.click(
    await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: /^LT-001 · / }));
  const title = await card.findByText(t('finance.lots.costTitle'));
  expect(card.queryByText(/kart CANLIDIR/)).toBeNull();
  expect(card.queryByText(t('finance.lots.costHint'))).toBeNull();
  const tip = await openTip(user, title.parentElement!);
  expect(tip.getByText(t('finance.lots.costHint'))).toBeInTheDocument();
});

test('LT5F-6: the expense scope rule is in the «i» beside «Bölgü»', async () => {
  const { user } = open('opex');
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  await user.click(screen.getByRole('button', { name: t('finance.tabs.opex.action') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  await user.click(drawer.getByRole('button', { name: 'Kvartal üzrə bölgü' }));
  const note = t('finance.expenseForm.scopeNote', { Term: 'Kvartal', term: 'kvartal' });
  expect(drawer.queryByText(note)).toBeNull();
  const label = drawer.getByText(t('finance.expenseForm.scope'));
  const tip = await openTip(user, label);
  expect(tip.getByText(note)).toBeInTheDocument();
});

test('LT5F-7: the tara rule is in the «i» beside the tara switch', async () => {
  const { user } = open('income');
  await screen.findByText(t('finance.income.summaryTitle'));
  await user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const sw = drawer.getByRole('switch', { name: t('finance.incomeForm.tara') });
  await user.click(sw);
  expect(drawer.queryByText(t('finance.incomeForm.taraHelp'))).toBeNull();
  const tip = await openTip(user, sw.parentElement!);
  expect(tip.getByText(t('finance.incomeForm.taraHelp'))).toBeInTheDocument();
});

test('LT5F-8: the debt breakdown usage line is in the «i»; the picked count stays visible', async () => {
  const { user } = open('cash');
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  const name = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
  await user.click(await screen.findByRole('button', { name }));
  const dialog = within(await screen.findByRole('dialog', { name }));
  await dialog.findByText('MS-002');
  expect(dialog.queryByText(t('finance.payment.breakdown.note'))).toBeNull();
  const title = dialog.getByText(t('finance.payment.breakdown.title'));
  const tip = await openTip(user, title.parentElement!);
  expect(tip.getByText(t('finance.payment.breakdown.note'))).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await user.click(dialog.getByRole('button', { name: t('finance.payment.breakdown.pick') }));
  expect(dialog.getByText(t('finance.payment.breakdown.noteSelected', { count: 1 }))).toBeVisible();
});
