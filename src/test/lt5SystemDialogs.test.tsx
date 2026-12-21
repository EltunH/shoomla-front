import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT5 system dialogs (owner 2026-12-20, docs/inventory/drafts/lt5-system-dialogs.md LT5Y-1 .. LT5Y-7): the create
// note and the farm-create next-step line go, audit sentences go, the licence KPI scopes move into the «i».
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

async function openTip(user: User, box: HTMLElement) {
  await user.click(within(box).getByRole('button', { name: t('common.explain') }));
  await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0));
  return within(screen.getAllByRole('dialog').at(-1)!);
}

async function signInAdmin(path: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(path);
  return ctx;
}

test('LT5Y-1: the catalogue create form has no «Qeyd birbaşa Reyestrə yazılır» line', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('units'));
  await within(await screen.findByRole('table')).findByRole('button', { name: 'test' });
  await user.click(screen.getByRole('button', { name: 'Yeni vahid' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Yeni vahid' }));
  dialog.getByLabelText(/Vahid adı/);
  expect(dialog.queryByText(/Qeyd birbaşa Reyestrə yazılır/)).toBeNull();
});

test('LT5Y-2: the farm create form has no next-step line', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await user.click(
    await screen.findByRole('button', { name: new RegExp(`^${t('shell.farmSwitcher')}`) }),
  );
  const menu = await screen.findByRole('menu');
  await user.click(within(menu).getByRole('menuitem', { name: t('shell.farmCreate.open') }));
  const dialog = within(await screen.findByRole('dialog', { name: t('shell.farmCreate.title') }));
  dialog.getByLabelText(t('shell.farmCreate.name'), { exact: false });
  expect(dialog.queryByText(/ilk kvartalı torpaq səhifəsindəki bələdçi/)).toBeNull();
});

test('LT5Y-3 .. LT5Y-5: role, user permission and delete notes lose their audit sentences', () => {
  expect(t('registry.roles.note')).toBe(
    'Seçim dərhal yadda saxlanır. <b>Baxır</b> = yalnız oxu, <b>Tam</b> = əlavə/redaktə daxil.',
  );
  expect(t('registry.userPermissions.note')).toBe(
    'Bu icazələr yalnız bu istifadəçiyə və seçilmiş bağa aiddir; rolun özü dəyişmir.',
  );
  expect(t('registry.delete.advice')).toBe(
    'Qeydi saxlayıb seçimlərdən çıxarmaq üçün silmək əvəzinə status açarı ilə deaktiv edin.',
  );
});

test('LT5Y-6: licence KPI scopes are in the «i», «əlavə bağ satışı imkanı» is gone', async () => {
  const { user } = await signInAdmin('/platform/licences');
  await screen.findByText('7 gündə bitən');
  const label = screen.getByText('Bu ay daxil olan');
  const card = label.closest('div')!.parentElement!;
  expect(card).toHaveTextContent('₼');
  expect(card).not.toHaveTextContent('köçürmələr, ləğv edilənsiz');
  const tip = await openTip(user, label.parentElement!);
  expect(tip.getByText('köçürmələr, ləğv edilənsiz')).toBeInTheDocument();
});

test('LT5Y-6b: «7 gündə bitən» scope is in the «i», «əlavə bağ satışı imkanı» is gone', async () => {
  const { user } = await signInAdmin('/platform/licences');
  const due = await screen.findByText('7 gündə bitən');
  expect(due.closest('div')!.parentElement!).not.toHaveTextContent('ödəniş / sınaq');
  expect((await openTip(user, due.parentElement!)).getByText('ödəniş / sınaq')).toBeInTheDocument();
  expect(screen.queryByText('əlavə bağ satışı imkanı')).toBeNull();
});

test('LT5Y-7: the İcmal «Bu ay daxil olan» scope is in the «i»', async () => {
  const { user } = await signInAdmin('/platform');
  const label = await screen.findByText('Bu ay daxil olan');
  const card = label.closest('div')!.parentElement!;
  await waitFor(() => expect(card).toHaveTextContent('₼'));
  expect(card).not.toHaveTextContent('köçürmələr, ləğv edilənsiz');
  const tip = await openTip(user, label.parentElement!);
  expect(tip.getByText('köçürmələr, ləğv edilənsiz')).toBeInTheDocument();
});
