import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT3 Kassa (owner 2026-12-20, docs/inventory/drafts/lt3-finance-text.md LT3-2 .. LT3-18): the captions under the
// section titles move into the «i» beside the title, the usage hints go, counts and warnings stay.
const t = i18n.t.bind(i18n);
const startsWith = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

async function openCash(selection: string = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  return view;
}

/** Opens the «i» that sits beside `element` (same parent) and returns the open toggletip. */
async function openTip(user: Awaited<ReturnType<typeof openCash>>['user'], element: HTMLElement) {
  await user.click(
    within(element.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return within(await screen.findByRole('dialog'));
}

test('LT3-3, LT3-5, LT3-6: the «Bu gün» notes and the schedule path sit in the «i» of the card titles', async () => {
  const { user } = await openCash();
  const pay = await screen.findByRole('heading', { name: t('finance.balances.payToday') });
  expect(screen.queryByText(t('finance.balances.payTodayNote'))).toBeNull();
  expect(screen.queryByText(t('finance.balances.collectTodayNote'))).toBeNull();
  expect(screen.queryByText(t('finance.balances.scheduleHint'))).toBeNull();
  const payTip = await openTip(user, pay);
  expect(payTip.getByText(t('finance.balances.payTodayNote'))).toBeInTheDocument();
  expect(payTip.getByText(t('finance.balances.scheduleHint'))).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const collect = screen.getByRole('heading', { name: t('finance.balances.collectToday') });
  const collectTip = await openTip(user, collect);
  expect(collectTip.getByText(t('finance.balances.collectTodayNote'))).toBeInTheDocument();
});

test('LT3-7, LT3-8: «Alacaq — kənar» has its definition in an «i», no chip hint', async () => {
  const { user } = await openCash();
  await user.click(
    screen.getByRole('button', { name: startsWith(t('finance.balances.receivableExternal')) }),
  );
  const heading = await screen.findByRole('heading', {
    name: t('finance.balances.receivableTitle'),
  });
  // The age chips follow the data: wait for one before asserting the hint is gone.
  await within(heading.closest('header')!).findAllByRole('button', { pressed: false });
  expect(screen.queryByText(/çipə klik/)).toBeNull();
  expect(screen.queryByText(t('finance.balances.receivableSub'))).toBeNull();
  const tip = await openTip(user, heading);
  expect(tip.getByText(t('finance.balances.receivableSub'))).toBeInTheDocument();
});

test('LT3-9, LT3-10: «Verəcək — kənar» definition and the range rule are in an «i»', async () => {
  const { user } = await openCash();
  await user.click(
    screen.getByRole('button', { name: startsWith(t('finance.balances.payableExternal')) }),
  );
  const heading = await screen.findByRole('heading', { name: t('finance.balances.payableTitle') });
  expect(screen.queryByText(t('finance.balances.payableSub'))).toBeNull();
  const tip = await openTip(user, heading);
  expect(tip.getByText(t('finance.balances.payableSub'))).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  await user.type(screen.getByLabelText(t('finance.balances.from')), '2026-09-01');
  const unknown = await screen.findByText(t('finance.balances.rangeUnknown'));
  expect(screen.queryByText(t('finance.balances.rangeNote'))).toBeNull();
  const rangeTip = await openTip(user, unknown);
  expect(rangeTip.getByText(t('finance.balances.rangeNote'))).toBeInTheDocument();
});

test('LT3-11, LT3-12: the inter-farm sub and footer are in the «i» of the title', async () => {
  const { user } = await openCash();
  await user.click(
    screen.getByRole('button', { name: startsWith(t('finance.balances.receivableInterFarm')) }),
  );
  const heading = await screen.findByRole('heading', {
    name: t('finance.interFarm.receivable.title'),
  });
  expect(screen.queryByText(t('finance.interFarm.receivable.sub'))).toBeNull();
  expect(screen.queryByText(t('finance.interFarm.receivable.footer'))).toBeNull();
  const tip = await openTip(user, heading);
  expect(tip.getByText(t('finance.interFarm.receivable.sub'))).toBeInTheDocument();
  expect(tip.getByText(t('finance.interFarm.receivable.footer'))).toBeInTheDocument();
});

test('LT3-15, LT3-16: the kassa balance and the cashbook have an «i», no «sətrə klik»', async () => {
  const { user } = await openCash();
  const label = screen.getByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  expect(screen.queryByText(t('finance.cash.balanceHint'))).toBeNull();
  // The «i» sits inside the label row; the card (the label's parent) is unchanged.
  await user.click(within(label).getByRole('button', { name: t('common.explain') }));
  const tip = within(await screen.findByRole('dialog'));
  expect(tip.getByText(t('finance.cash.balanceHint'))).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  const book = screen.getByRole('heading', { name: t('finance.cashbook.title') });
  expect(screen.queryByText(t('finance.cashbook.subtitle'))).toBeNull();
  expect(screen.queryByText(/sətrə klik/)).toBeNull();
  const bookTip = await openTip(user, book);
  expect(bookTip.getByText(t('finance.cashbook.subtitle'))).toBeInTheDocument();
  expect(bookTip.queryByText(/sətrə klik/)).toBeNull();
});

test('LT3-14: under «Bütün bağlar» the total card has no «Hər bağın hesabı ayrı»', async () => {
  await openCash(ALL_FARMS);
  expect(await screen.findByText(t('finance.cash.total'))).toBeVisible();
  expect(screen.queryByText('Hər bağın hesabı ayrı')).toBeNull();
});
