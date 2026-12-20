import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT land (owner 2026-12-20, docs/inventory/drafts/lt-land.md LTL-1 .. LTL-5): the page subtitle, the lakes and sort
// finder captions and the rows click hint go; the row card rule moves into the «i» beside «Cərgə N».
const t = i18n.t.bind(i18n);
const open = (path: string, selection = 'f1') => {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  return renderApp(path);
};

test('LTL-1, LTL-2: the list has no page subtitle and no lakes caption', async () => {
  open(MODULE_PATHS.orchards);
  await screen.findByRole('heading', { name: t('land.lakes.title') });
  await screen.findByRole('button', { name: 'Kvartal əlavə et' });
  expect(screen.queryByText('Bağlar, kvartal siyahısı və sahələr')).toBeNull();
  expect(screen.queryByText('— hansı göl hansı ərazini suvarır')).toBeNull();
});

test('LTL-3: the sort finder has no usage caption', async () => {
  const { user } = open(MODULE_PATHS.orchards);
  await user.click(await screen.findByRole('button', { name: t('land.filter') }));
  const root = await screen.findByRole('region', { name: t('land.finder.title') });
  await within(root).findByRole('button', { name: /Golden/ });
  expect(within(root).queryByText(/sort seçin/)).toBeNull();
});

test('LTL-1, LTL-4: the detail has no subtitle and no «Cərgəyə klikləyin» hint', async () => {
  open(ROUTES.parcel('f1k1'));
  await screen.findAllByTestId('row-line');
  expect(screen.queryByText('Bağlar, kvartal siyahısı və sahələr')).toBeNull();
  expect(screen.queryByText(/Cərgəyə klikləyin/)).toBeNull();
});

test('LTL-5: the row card rule sits in the «i» of «Cərgə 1»', async () => {
  const { user } = open(`${ROUTES.parcel('f1k1')}?row=1`);
  const card = await screen.findByTestId('row-card');
  const heading = within(card).getByRole('heading', { name: 'Cərgə 1' });
  const rule = 'Sort hər seksiya üzrə · material bütöv cərgəyə';
  expect(within(card).queryByText(rule)).toBeNull();
  // LTL-16: the «— …» tails after the card's section captions repeat what the tiles and chips show.
  await within(card).findAllByTestId('row-section');
  expect(within(card).queryByText(/üzrə sortlar və ağac sayı|cərgə üzrə cəmi/)).toBeNull();
  await user.click(
    within(heading.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  expect(within(await screen.findByRole('dialog')).getByText(rule)).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});
