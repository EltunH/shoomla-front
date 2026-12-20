import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Materiallar & Anbar» (owner 2026-12-20, docs/inventory/drafts/lt-materials.md MAT-1 .. MAT-9): the page subtitle
// and the click hints go, the rules under the card titles and on the land row card move into the «i».
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const TERMS = { term: 'kvartal' };
type User = ReturnType<typeof renderApp>['user'];

function open(path: string = MODULE_PATHS.materials) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(path);
}

/** Opens the «i» inside `scope` and returns the open toggletip. */
async function openTip(user: User, scope: HTMLElement) {
  await user.click(within(scope).getByRole('button', { name: t('common.explain') }));
  return within(await screen.findByRole('dialog'));
}

async function closeTip(user: User) {
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

const headParent = async (name: RegExp) =>
  (await screen.findByRole('heading', { name })).parentElement!;

test('MAT-1, MAT-2: no page subtitle; the machine mirror rule sits in the «i» of its title', async () => {
  const { user } = open();
  await screen.findByText(/^Yararsız kimi işarələnməyən material/);
  expect(screen.queryByText(/^3 vəziyyətli material inventarı/)).toBeNull();
  await user.click(screen.getByRole('button', { name: /^Texnika/ }));
  const mirror = await headParent(/^Texnika$/);
  expect(screen.queryByText(/^Reyestrə güzgü/)).toBeNull();
  expect((await openTip(user, mirror)).getByText(/^Reyestrə güzgü/)).toBeInTheDocument();
});

test('MAT-3 .. MAT-7: the tara rules sit in the «i» of the card titles, the click hint is gone', async () => {
  const { user } = open();
  await screen.findByText(/^Yararsız kimi işarələnməyən material/);
  await user.click(screen.getByRole('button', { name: 'Tara' }));
  const journal = await headParent(/^Qəbz jurnalı$/);
  await screen.findByRole('heading', { name: /^Balans — kimdə nə var/ });
  for (const key of [
    'materials.tara.intro',
    'materials.tara.blocks.journal.subtitle',
    'materials.tara.blocks.transfer.subtitle',
    'materials.tara.types.subtitle',
  ] as const)
    expect(screen.queryByText(t(key))).toBeNull();
  expect(screen.queryByText(/yer sətrinə klik/)).toBeNull();
  const journalTip = await openTip(user, journal);
  expect(
    journalTip.getByText(
      new RegExp(`^${t('materials.tara.blocks.journal.subtitle').replace(/[()]/g, '.')}`),
    ),
  ).toBeInTheDocument();
  expect(journalTip.getByText(/Hərəkət yalnız qəbzlə/)).toBeInTheDocument();
  await closeTip(user);
  const types = await headParent(/^Tara növləri/);
  expect(
    (await openTip(user, types)).getByText(t('materials.tara.types.subtitle')),
  ).toBeInTheDocument();
  await closeTip(user);
  const transfer = await headParent(/^Bağlararası köçürmə$/);
  expect(
    (await openTip(user, transfer)).getByText(t('materials.tara.blocks.transfer.subtitle')),
  ).toBeInTheDocument();
});

test('MAT-8, MAT-9: the land row card: no caption tail, the share rule and its link in the «i»', async () => {
  const { user, router } = open(`${ROUTES.parcel('f1k1')}?row=1`);
  const scope = await screen.findByTestId('row-card');
  await waitFor(() =>
    expect(within(scope).getAllByTestId('row-material').length).toBeGreaterThan(0),
  );
  expect(within(scope).queryByText(/cərgənin payı/)).toBeNull();
  expect(within(scope).queryByText(/^Pay təxminidir/)).toBeNull();
  const caption = within(scope).getByText('MATERİALLAR').parentElement!;
  const tip = await openTip(user, caption);
  expect(tip.getByText(/^Pay təxminidir \(≈\): kvartal qeydi cərgələrə/)).toBeInTheDocument();
  expect(t('materials.rowShare.info', TERMS)).toMatch(/^Pay təxminidir/);
  await user.click(tip.getByRole('link', { name: t('materials.rowShare.link') }));
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
});
