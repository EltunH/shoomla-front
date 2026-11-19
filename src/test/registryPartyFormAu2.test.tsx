// Group AU, slice AU2 (audit AR-12 .. AR-15; inventory docs/inventory/drafts/registry-party-form-au2.md F-1 .. F-20,
// B-1 .. B-23): the party form saves from 2 characters (P:16430), drops every phone character but digits, «+», space,
// «(», «)», «-» while typing (P:16423), shows each type's own placeholders (P:16337-16339) and answers a used name as
// the prototype (owner Q422 a, «Tövsiyəm»; P:16525-16531, P:16447-16472): the same type selects the existing party
// with a toast and closes, another type or a rename keeps the form open with its toast. The 422 carries the existing
// party (AN-AU-1 in docs/API_NEEDS.md).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

const t = i18n.t.bind(i18n);
type Tab = 'customers' | 'suppliers' | 'landowners';
const TYPE = { customers: 'CUSTOMER', suppliers: 'SUPPLIER', landowners: 'LANDOWNER' } as const;

async function openNew(tab: Tab) {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab(tab));
  await screen.findByRole('table');
  await rendered.user.click(
    screen.getByRole('button', { name: t(`registry.form.newTitle.${TYPE[tab]}`) }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: t(`registry.form.newTitle.${TYPE[tab]}`),
  });
  const name = within(dialog).getByLabelText(t('registry.form.name'), { exact: false });
  const save = within(dialog).getByRole('button', { name: t('common.actions.add') });
  return { ...rendered, dialog, name, save };
}

const phoneOf = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(t('registry.form.phone'), { exact: false });
const partiesOf = (type: string) =>
  db.parties.filter((party) => party.farmId === 'f1' && party.type === type).length;

test('B-1 .. B-3 (F-1): «Əlavə et» is off until the trimmed name has 2 characters', async () => {
  const { user, name, save } = await openNew('customers');
  expect(save).toBeDisabled();
  await user.type(name, 'a');
  expect(save).toBeDisabled();
  await user.clear(name);
  await user.type(name, '  a  ');
  expect(save).toBeDisabled();
  await user.clear(name);
  await user.type(name, 'ab');
  expect(save).toBeEnabled();
  await user.clear(name);
  await user.type(name, ' a b ');
  expect(save).toBeEnabled();
});

test('F-2: the same gate on edit', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('customers'));
  const table = await screen.findByRole('table');
  await user.click(
    within(table).getByRole('button', { name: `${t('common.actions.edit')}: Aaf Meyvə MMC` }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.form.editTitle.CUSTOMER') });
  const name = within(dialog).getByLabelText(t('registry.form.name'), { exact: false });
  await user.clear(name);
  await user.type(name, 'A');
  expect(within(dialog).getByRole('button', { name: t('common.actions.save') })).toBeDisabled();
});

test('B-5 .. B-9 (F-4, F-5): the phone keeps digits, «+», space, brackets and dashes, up to 20', async () => {
  const { user, dialog } = await openNew('customers');
  const phone = phoneOf(dialog);
  await user.type(phone, '+994 (50) abc-12 x34');
  expect(phone).toHaveValue('+994 (50) -12 34');
  await user.clear(phone);
  await user.type(phone, 'abc');
  expect(phone).toHaveValue('');
  await user.type(phone, '050.123.45.67');
  expect(phone).toHaveValue('0501234567');
  await user.clear(phone);
  await user.type(phone, '50a1b');
  expect(phone).toHaveValue('501');
  await user.clear(phone);
  // The browser's `maxLength` cuts 26 characters to 20 (typed and pasted, live au2-app H); jsdom does not apply it.
  expect(phone).toHaveAttribute('maxLength', '20');
});

test('F-6 .. F-9: each type shows its own phone, address and note placeholders', async () => {
  const placeholders = (dialog: HTMLElement) =>
    (['registry.form.phone', 'registry.form.address', 'registry.form.note'] as const).map((key) =>
      within(dialog).getByLabelText(t(key), { exact: false }).getAttribute('placeholder'),
    );
  const customer = await openNew('customers');
  expect(placeholders(customer.dialog)).toEqual([
    'məs. +994 50 123 45 67',
    'şəhər / rayon, küçə, bina…',
    'sərbəst qeyd',
  ]);
  cleanup();
  const supplier = await openNew('suppliers');
  expect(placeholders(supplier.dialog)).toEqual([
    'məs. +994 12 555 00 11',
    'şəhər / rayon, küçə, bina…',
    'sərbəst qeyd',
  ]);
  cleanup();
  const landowner = await openNew('landowners');
  expect(placeholders(landowner.dialog)).toEqual([
    'məs. +994 50 123 45 67',
    'şəhər / rayon, kənd…',
    'sərbəst qeyd — müqavilə şərtləri, əlaqə vaxtı…',
  ]);
});

test('B-10, B-11 (F-12, Q422 a): a same-type name selects the existing customer, closes, writes nothing', async () => {
  const before = partiesOf('CUSTOMER');
  const { user, name, save } = await openNew('customers');
  await user.type(name, 'Aaf Meyve MMC');
  await user.click(save);
  expect(
    await screen.findByText(
      t('registry.form.duplicateSelected', {
        name: 'Aaf Meyvə MMC',
        type: t('registry.form.typeLower.CUSTOMER'),
      }),
    ),
  ).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(partiesOf('CUSTOMER')).toBe(before);
});

test('B-14 (F-12): a supplier in capitals selects the existing supplier', async () => {
  const { user, name, save } = await openNew('suppliers');
  await user.type(name, 'AGROKIMYA MMC');
  await user.click(save);
  expect(
    await screen.findByText(
      t('registry.form.duplicateSelected', {
        name: 'AgroKimya MMC',
        type: t('registry.form.typeLower.SUPPLIER'),
      }),
    ),
  ).toBeInTheDocument();
});

test('B-12 (F-14, Q422 a): a customer with a supplier name keeps the form open with the clash text, its own type as the example', async () => {
  const before = partiesOf('CUSTOMER');
  const { user, dialog, name, save } = await openNew('customers');
  await user.type(name, 'agrokimya mmc');
  await user.click(save);
  expect(
    await screen.findByText(
      t('registry.form.clash', {
        name: 'AgroKimya MMC',
        type: t('registry.form.typeLower.SUPPLIER'),
        typed: 'agrokimya mmc',
        own: t('registry.form.typeLower.CUSTOMER'),
      }),
    ),
  ).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
  expect(partiesOf('CUSTOMER')).toBe(before);
});

test('B-15 (F-14): a landowner with a customer name: the clash, open', async () => {
  const { user, dialog, name, save } = await openNew('landowners');
  await user.type(name, 'Bakı Marketləri ASC');
  await user.click(save);
  expect(
    await screen.findByText(
      t('registry.form.clash', {
        name: 'Bakı Marketləri ASC',
        type: t('registry.form.typeLower.CUSTOMER'),
        typed: 'Bakı Marketləri ASC',
        own: t('registry.form.typeLower.LANDOWNER'),
      }),
    ),
  ).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
});

async function openEdit(name: string) {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('customers'));
  const table = await screen.findByRole('table');
  await rendered.user.click(
    within(table).getByRole('button', { name: `${t('common.actions.edit')}: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('registry.form.editTitle.CUSTOMER') });
  const input = within(dialog).getByLabelText(t('registry.form.name'), { exact: false });
  return { ...rendered, dialog, input };
}

test('B-17 (F-16): a rename onto another customer: the rename text, open', async () => {
  const { user, dialog, input } = await openEdit('Aaf Meyvə MMC');
  await user.clear(input);
  await user.type(input, 'fermer kooperativi');
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await screen.findByText(t('registry.form.renameDuplicate', { name: 'Fermer Kooperativi' })),
  ).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
});

test('B-18 (F-17): a rename onto a supplier name: the rename clash text, open', async () => {
  const { user, dialog, input } = await openEdit('Aaf Meyvə MMC');
  await user.clear(input);
  await user.type(input, 'agrokimya mmc');
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await screen.findByText(
      t('registry.form.renameClash', {
        name: 'AgroKimya MMC',
        type: t('registry.form.typeLower.SUPPLIER'),
      }),
    ),
  ).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
});

test('B-19 (F-18): the same name again saves', async () => {
  const { user, dialog } = await openEdit('Aaf Meyvə MMC');
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await screen.findByText(t('registry.toast.updated', { name: 'Aaf Meyvə MMC' })),
  ).toBeInTheDocument();
});

test('B-16 (F-19): a double click on «Əlavə et» sends one create', async () => {
  const seen = recordRequests('POST', '/parties');
  const { user, name, save } = await openNew('customers');
  await user.type(name, 'AU Yoxlama');
  await user.dblClick(save);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(seen).toHaveLength(1);
});

test('F-13 (Q422 a): the land wizard quick add with a used landowner name picks the existing one', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await screen.findByRole('table');
  await user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  const owner = () => within(drawer).getByLabelText(t('land.wizard.owner'), { exact: false });
  await user.selectOptions(
    within(drawer).getByLabelText(t('land.wizard.tenure'), { exact: false }),
    'LEASE',
  );
  await user.selectOptions(owner(), t('land.wizard.ownerNew'));
  const dialog = await screen.findByRole('dialog', { name: t('registry.form.newTitle.LANDOWNER') });
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'quba belediyyesi',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
  await waitFor(() => expect(owner()).toHaveDisplayValue('Quba Bələdiyyəsi'));
  expect(
    screen.queryByRole('dialog', { name: t('registry.form.newTitle.LANDOWNER') }),
  ).not.toBeInTheDocument();
});
