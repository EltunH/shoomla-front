import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Reyestr» (owner 2026-12-20, docs/inventory/drafts/lt-registry.md REG-1 .. REG-7): the «Reyestr · Sistem»
// subtitles go, the tab notes and the users footer move into the «i» beside their titles.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

function open(tab: Parameters<typeof ROUTES.registryTab>[0]) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(ROUTES.registryTab(tab));
}

/** Opens the «i» inside `scope` and returns the open toggletip. */
async function openTip(user: User, scope: HTMLElement) {
  await user.click(within(scope).getByRole('button', { name: t('common.explain') }));
  return within(await screen.findByRole('dialog'));
}

const headParent = async (name: RegExp, level = 1) =>
  (await screen.findByRole('heading', { name, level })).parentElement!;

test('REG-1: no «Reyestr · Sistem» under «Tənzimləmələr»', async () => {
  open('config');
  const head = await headParent(/^Tənzimləmələr$/);
  await screen.findByRole('heading', { level: 2, name: 'Aqro nəzarət hədləri' });
  expect(within(head.parentElement!).queryByText('Reyestr · Sistem')).toBeNull();
});

test('REG-2 .. REG-4: users: no subtitle, the banner beside the title, the footer beside the card title', async () => {
  const { user } = open('users');
  const head = await headParent(/^Sistem girişi & Rollar$/);
  const card = await headParent(/^İstifadəçilər$/, 2);
  expect(within(head.parentElement!).queryByText('Reyestr · Sistem')).toBeNull();
  expect(screen.queryByText(/^Proqrama girənlər/)).toBeNull();
  expect(screen.queryByText(/^Rol icazələri hər bağda/)).toBeNull();
  expect((await openTip(user, head)).getByText(/^Proqrama girənlər/)).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect((await openTip(user, card)).getByText(/^Rol icazələri hər bağda/)).toBeInTheDocument();
});

test.each([
  ['staff', /^İşçilər$/, /aylıq maaşlılar və sürücülər/, 'Reyestr · 4 qeyd'],
  ['workers', /^Günəmuzd kateqoriyaları$/, /ad yazılmır: kateqoriya/, 'Reyestr · 5 qeyd'],
  ['tasks', /^Əməliyyatlar$/, /Norma necə hesablanır/, /^Reyestr · \d+ qeyd$/],
] as const)(
  'REG-5 .. REG-7: the %s note sits in the «i» of the page title',
  async (tab, title, note, count) => {
    const { user } = open(tab);
    const head = await headParent(title);
    await screen.findByText(count);
    expect(screen.queryByText(note)).toBeNull();
    expect((await openTip(user, head)).getByText(note)).toBeInTheDocument();
  },
);
