import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

// LT5 ops dialogs (owner 2026-12-20, docs/inventory/drafts/lt5-ops-dialogs.md LT5O-1 .. LT5O-3): audit notes under a
// title go; rules move into the «i» beside the title or label they explain.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

/** Opens the «i» inside `box` (the label / title's parent) and returns the toggletip (the last dialog). */
async function openTip(user: User, box: HTMLElement) {
  await user.click(within(box).getByRole('button', { name: t('common.explain') }));
  await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(1));
  return within(screen.getAllByRole('dialog').at(-1)!);
}

async function openJournal() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  return app;
}

test('LT5O-1: the planting edit drawer has no «Audit jurnalına düşür» line', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('plantings.drawer.editTitle', BASE_TERMS) }),
  );
  expect(drawer.queryByText(/Audit jurnalına düşür/)).toBeNull();
});

test('LT5O-2: the piece-pay rule is in the «i» beside «Ödəniş:»', async () => {
  const { user } = await openJournal();
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('fieldWork.plan.title') }));
  await user.click(drawer.getByRole('button', { name: t('fieldWork.plan.payPiece') }));
  const task = drawer.getByRole('combobox', { name: t('fieldWork.plan.task') });
  await user.click(task);
  await user.click(await within(task.parentElement!).findByRole('option', { name: 'Ot biçini' }));
  await drawer.findByText(t('fieldWork.plan.pieceBad'));
  expect(drawer.queryByText(t('fieldWork.plan.pieceNote'))).toBeNull();
  const tip = await openTip(user, drawer.getByText(t('fieldWork.plan.payMode')).parentElement!);
  expect(tip.getByText(t('fieldWork.plan.pieceNote'))).toBeInTheDocument();
});

test('LT5O-3: the dose rule is in the «i» beside «DOZA YOXLAMASI»', async () => {
  const { user } = await openJournal();
  await user.click(
    within((await screen.findByText('Sİ-014')).closest('tr')!).getByRole('button', {
      name: t('fieldWork.journal.complete'),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: t('fieldWork.complete.title') }));
  const title = await dialog.findByText(t('fieldWork.dose.title'));
  const note = t('fieldWork.dose.note', { term: 'kvartal' });
  expect(dialog.queryByText(/^Norma kataloqdakı/)).toBeNull();
  const tip = await openTip(user, title.parentElement!);
  expect(tip.getByText(note)).toBeInTheDocument();
});
