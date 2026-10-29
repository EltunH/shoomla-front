import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const customersPath = ROUTES.registryTab('customers');

// jsdom renders both the desktop table and the phone cards; assertions target the table.
const findTable = () => screen.findByRole('table');

test('lists the customers of the selected orchard', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(customersPath);
  const table = await findTable();
  expect(within(table).getByRole('button', { name: 'Bakı Marketləri ASC' })).toBeInTheDocument();
  // Şamaxı Bağı (f2) parties are not part of the first orchard's list.
  expect(within(table).queryByText('Gənclik Şərab MMC')).not.toBeInTheDocument();
});

test('creates a customer and shows it in the list', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
  const dialog = await screen.findByRole('dialog');
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'Yeni Müştəri MMC',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  expect(
    await within(await findTable()).findByRole('button', { name: 'Yeni Müştəri MMC' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('a duplicate name from the backend is shown on the name field', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
  const dialog = await screen.findByRole('dialog');
  // Case and dotted/dotless i differ, the backend still treats it as the same name.
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'BAKI MARKETLƏRİ ASC',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  expect(await within(dialog).findByText(t('registry.form.duplicateName'))).toBeInTheDocument();
});

test('a party with an open balance cannot be deleted', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  await user.click(within(await findTable()).getByRole('button', { name: 'Bakı Marketləri ASC' }));
  const detail = await screen.findByRole('dialog');
  await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));

  expect(await screen.findByText(t('registry.delete.blocked'))).toBeInTheDocument();
  const confirm = within(await screen.findByRole('dialog')).getByRole('button', {
    name: t('common.actions.delete'),
  });
  expect(confirm).toBeDisabled();
});

test('deactivating a party is confirmed first (owner rule 2026-10-29)', async () => {
  const writes: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method !== 'GET') writes.push(request.method);
  };
  server.events.on('request:start', onRequest);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  const name = 'Bakı Marketləri ASC';
  const toggle = within(await findTable()).getByRole('switch', {
    name: t('registry.toggleActive', { name }),
  });
  expect(toggle).toBeChecked();
  writes.length = 0;
  await user.click(toggle);
  const confirm = await screen.findByRole('dialog', {
    name: t('registry.deactivate.title', { name }),
  });
  await user.click(within(confirm).getByRole('button', { name: t('common.actions.cancel') }));
  // Cancel writes nothing.
  expect(writes).toEqual([]);
  server.events.removeListener('request:start', onRequest);

  await user.click(toggle);
  await user.click(
    within(
      await screen.findByRole('dialog', { name: t('registry.deactivate.title', { name }) }),
    ).getByRole('button', { name: t('registry.deactivate.confirm') }),
  );
  expect(await screen.findByText(t('registry.toast.deactivated', { name }))).toBeInTheDocument();
});

test('a viewer sees the list without write buttons', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(customersPath);
  await findTable();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
});

test('the accountant writes parties without the read-only banner (G-17)', async () => {
  signInAs('muhasib@shoomla.az');
  renderApp(customersPath);
  await findTable();
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }),
  ).toBeInTheDocument();
});

test('a name used by another party type in the same orchard is a duplicate too (owner rule Q9)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('suppliers'));
  await findTable();
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.SUPPLIER') }));
  const dialog = await screen.findByRole('dialog');
  // «Aaf Meyvə MMC» exists as a customer; diacritics and case are ignored.
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'aaf meyve mmc',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  expect(await within(dialog).findByText(t('registry.form.duplicateName'))).toBeInTheDocument();
});
