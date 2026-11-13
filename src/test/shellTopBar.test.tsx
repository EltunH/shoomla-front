import { screen } from '@testing-library/react';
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
