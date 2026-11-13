import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// F-B12-5 (docs/inventory/shell-narrow.md): the top bar boxes that place the bell, the language button and the orchard
// switcher (prototype P:168-173, P:230, P:8538).
const t = i18n.t.bind(i18n);

test('B-3: the avatar group keeps the prototype 6px start padding, so the bell sits 22px before the avatar', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const group = await screen.findByTitle('Elçin Şəfa · Sahib');
  expect(group).toHaveClass('ps-1.5');
});

test('B-4: the phone logo mark is 30px, 10px after the menu button', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const menu = await screen.findByRole('button', { name: t('shell.openMenu') });
  const markLink = menu.nextElementSibling?.nextElementSibling;
  expect(markLink).toHaveClass('ms-1', 'md:hidden');
  expect(markLink?.querySelector('img')).toHaveClass('size-[30px]');
});

test('gate G-4: collapsed sidebar rows keep the 12px padding, so the icon stays at the prototype x', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await view.user.click(await screen.findByRole('button', { name: t('shell.collapseNav') }));
  const link = await screen.findByRole('link', { name: t('shell.nav.orchards') });
  expect(link).toHaveClass('px-3');
  expect(link).not.toHaveClass('px-0', 'justify-center');
  // Expand again (the state is persisted); the phone menu button has the same name, so pick by `aria-pressed`.
  await view.user.click(screen.getByRole('button', { name: t('shell.expandNav'), pressed: true }));
});

test('gate G-5: the sidebar width change is animated over 180ms', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const link = await screen.findByRole('link', { name: t('shell.nav.orchards') });
  expect(link.closest('aside')).toHaveClass(
    'transition-[width]',
    'duration-[180ms]',
    'ease-[ease]',
  );
});

test('gate G-9: nav labels never wrap while the sidebar width animates', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const link = await screen.findByRole('link', { name: t('shell.nav.orchards') });
  expect(within(link).getByText(t('shell.nav.orchards'))).toHaveClass(
    'overflow-hidden',
    'whitespace-nowrap',
  );
  expect(link.closest('aside')).toHaveClass('overflow-x-hidden');
  const logout = screen.getByRole('button', { name: t('auth.logout') });
  expect(within(logout).getByText(t('auth.logout'))).toHaveClass(
    'overflow-hidden',
    'whitespace-nowrap',
  );
});

test('gate G-10, G-11: «Çıxış» keeps the 12px padding when collapsed and has the green nav hover', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await view.user.click(await screen.findByRole('button', { name: t('shell.collapseNav') }));
  const logout = screen.getByRole('button', { name: t('auth.logout') });
  expect(logout).toHaveClass('px-3', 'hover:bg-brand-50', 'hover:text-brand-700');
  expect(logout).not.toHaveClass('px-0', 'justify-center', 'hover:bg-canvas');
  await view.user.click(screen.getByRole('button', { name: t('shell.expandNav'), pressed: true }));
});
