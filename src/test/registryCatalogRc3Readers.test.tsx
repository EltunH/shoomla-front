// S3 RC3 readers (inventory docs/inventory/drafts/registry-catalog-products-rc3.md «Readers» R-1 .. R-5): a product
// switched off in «Reyestr › Məhsullar» leaves every product picker (P:7957-7959: the kvartal form P:12901, the
// planting drawer P:13282), a record that already holds it keeps its name; a registry write refreshes the readers'
// product list (one backend list, owner Q216 a / Q217 a, planned).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { PRODUCTS } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

const t = i18n.t.bind(i18n);
const d = (key: string) =>
  t(`plantings.drawer.${key}` as never, BASE_TERMS as never) as unknown as string;

const switchOff = (id: string) => {
  const product = PRODUCTS.find((item) => item.id === id);
  if (!product) throw new Error(id);
  product.active = false;
};
const listOptions = (container: HTMLElement) =>
  within(within(container).getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);

test('R-1: the kvartal wizard product picker leaves out switched-off products (Nar, the seed’s «Heyva")', async () => {
  switchOff('prd-f1-nar');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await user.click(await screen.findByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await user.click(within(drawer).getByLabelText(t('land.wizard.product'), { exact: false }));
  await waitFor(() => expect(listOptions(drawer)).toEqual(['Alma', 'Şaftalı', 'Armud', 'Fındıq']));
});

test('R-2: the planting drawer product picker leaves out a switched-off product', async () => {
  switchOff('prd-f1-armud');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await user.click(within(drawer).getByLabelText(new RegExp(`^${d('product')}\\s*\\*?$`)));
  await waitFor(() => expect(listOptions(drawer)).toEqual(['Alma', 'Şaftalı', 'Nar', 'Fındıq']));
});

test('R-4: a switched-off product keeps its name on the records that hold it (the kvartal list group)', async () => {
  switchOff('prd-f1-saftali');
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await screen.findByRole('table');
  expect(
    await within(table).findByRole('columnheader', { name: /^Şaftalı bağı/ }),
  ).toBeInTheDocument();
});

test('R-5: a rename in the registry reaches the kvartal list of another screen (one product list)', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  const { user, router } = renderApp(MODULE_PATHS.orchards);
  const before = await screen.findByRole('table');
  expect(
    await within(before).findByRole('columnheader', { name: /^Gilas bağı/ }),
  ).toBeInTheDocument();
  await router.navigate(ROUTES.registryTab('products'));
  await screen.findByRole('heading', { name: 'Məhsullar' });
  const gilas = await waitFor(() => {
    const row = within(screen.getByRole('table'))
      .getAllByRole('row')
      .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === 'Gilas');
    if (!row) throw new Error('no Gilas row');
    return row;
  });
  await user.click(within(gilas).getByRole('button', { name: /Redaktə et/ }));
  const form = await screen.findByRole('dialog', { name: 'Redaktə — məhsul' });
  const name = within(form).getByLabelText(/^Ad/);
  await user.clear(name);
  await user.type(name, 'Albalı-Gilas');
  await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await screen.findByText(t('registry.toast.updated', { name: 'Albalı-Gilas' })),
  ).toBeInTheDocument();
  await router.navigate(MODULE_PATHS.orchards);
  expect(
    await screen.findByRole('columnheader', { name: /^Albalı-Gilas bağı/ }),
  ).toBeInTheDocument();
});
