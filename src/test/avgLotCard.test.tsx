import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// AVG (docs/inventory/drafts/avg-lot-card.md): the lot card head has no × (P:4342-4345) and the sort table has no
// 420 px min width, so its SORT column shrinks to its own text at 390 like the prototype (P:4352-4370).
const t = i18n.t.bind(i18n);

async function openLotCard() {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
  );
  return { user, card: await screen.findByRole('dialog', { name: /^LT-001 · / }) };
}

test('AVG-1: the lot card has one «Bağla», the footer one; no × in the head (P:4342-4345, P:4405)', async () => {
  const { card } = await openLotCard();
  expect(within(card).getAllByRole('button', { name: t('common.actions.close') })).toHaveLength(1);
});

test('AVG-1: the footer «Bağla» closes the card (P:4405)', async () => {
  const { user, card } = await openLotCard();
  await user.click(within(card).getByRole('button', { name: t('common.actions.close') }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /^LT-001 · / })).toBeNull());
});

test('AVG-1: Escape still closes the card (owner OQ-18 / OQ-24: a dialog without a field)', async () => {
  const { user } = await openLotCard();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /^LT-001 · / })).toBeNull());
});

test('AVG gate G-1: head top-aligned with an 11 px gap (P:4340); the sub line left in LT5 (owner 2026-12-20)', async () => {
  const { card } = await openLotCard();
  // Live: prototype title y 95.5 at 1280 (title 2 px below the tile top).
  const title = within(card).getByText(/^LT-001 · /);
  expect(title).toHaveClass('mt-[2px]');
  const head = title.parentElement?.parentElement;
  expect(head).toHaveClass('items-start', 'gap-[11px]');
  expect(head).not.toHaveClass('items-center');
});

test('AVG-2: the sort table has no 420 px min width (P:4352-4370)', async () => {
  const { card } = await openLotCard();
  const head = await within(card).findByText(t('finance.lots.colSort'));
  expect(head.closest('.min-w-\\[420px\\]')).toBeNull();
});
