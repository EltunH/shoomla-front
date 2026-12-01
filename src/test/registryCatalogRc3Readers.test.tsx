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

test('R-5 (owner Q463 b): a registry rename reaches the kvartals written before it', async () => {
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
  // A kvartal shows its product's current name while the product is listed (owner Q463 b; the stored name of AN-280
  // only after a delete).
  await router.navigate(MODULE_PATHS.orchards);
  expect(
    await screen.findByRole('columnheader', { name: /^Albalı-Gilas bağı/ }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('columnheader', { name: /^Gilas bağı/ })).not.toBeInTheDocument();
});

test('R-3 (pre-gate live run): a product switched off in this orchard leaves the open purchase list of the lot form', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  const purchaseOptions = async () => {
    await user.click(
      await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
    );
    const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
    await user.click(form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
    const product = form.getByRole('combobox', {
      name: new RegExp(`^${t('finance.lotForm.product')}`),
    });
    // The purchase list, not the own-harvest one still on screen (that has no «Armud»).
    await waitFor(() => expect(product).toHaveTextContent('Armud'));
    const names = [...(product as HTMLSelectElement).options].slice(1).map((o) => o.text);
    await user.keyboard('{Escape}');
    return names;
  };
  // A purchase lists the orchard's live products with a live sort (BW8j6: openapi `CreateLotRequestDTO.productId` is
  // «a live, active product of the farm», so another orchard's «Üzüm» is no longer offered, Q602), less the ones off
  // in this orchard (P:7634-7636, P:7959).
  expect(await purchaseOptions()).toEqual(['Alma', 'Armud', 'Nar', 'Şaftalı']);
  await router.navigate(ROUTES.registryTab('products'));
  await screen.findByRole('heading', { name: 'Məhsullar' });
  // Nar: Quba only; Alma: also Şamaxı's product (with sorts), which stays on there.
  for (const name of ['Nar', 'Alma']) {
    const row = await waitFor(() => {
      const found = within(screen.getByRole('table'))
        .getAllByRole('row')
        .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name);
      if (!found) throw new Error(`no ${name} row`);
      return found;
    });
    await user.click(within(row).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(await screen.findByText(t('registry.toast.deactivated', { name }))).toBeInTheDocument();
  }
  await router.navigate(`${MODULE_PATHS.finance}?tab=storage-lots`);
  expect(await purchaseOptions()).toEqual(['Armud', 'Şaftalı']);
});
