// S3 RC4 readers (inventory docs/inventory/drafts/registry-catalog-varieties-rc4.md «Readers»): a variety change made
// in «Reyestr › Sortlar» reaches the screens that read the one variety list: the products' «Sortlar» column (P:9808),
// the planting drawer sort picker (P:13283); and the drawer «Digər sort…» follows the registry's other-product rule
// (owner Q232 a: one create rule for both ways).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { VARIETIES } from '@/mocks/plantings';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

const t = i18n.t.bind(i18n);
const d = (key: string) =>
  t(`plantings.drawer.${key}` as never, BASE_TERMS as never) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
const listOptions = (drawer: HTMLElement) =>
  within(within(drawer).getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
type User = ReturnType<typeof renderApp>['user'];

async function pick(user: User, drawer: HTMLElement, label: string, option: string) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

async function switchOffInRegistry(user: User, name: string) {
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, name)).toBeTruthy());
  await user.click(within(rowOf(table, name)).getByRole('switch'));
  const confirm = await screen.findByRole('dialog', {
    name: t('registry.deactivate.title', { name }),
  });
  await user.click(within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }));
  expect(await screen.findByText(t('registry.toast.deactivated', { name }))).toBeInTheDocument();
}

test('R-a (V-15): a sort switched off in «Sortlar» leaves the «Sortlar» cell of Məhsullar read before', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('products'));
  const before = await screen.findByRole('table');
  await waitFor(() =>
    expect(within(rowOf(before, 'Alma')).getAllByRole('cell')[3]).toHaveTextContent(/^Golden, /),
  );
  const nav = screen.getByRole('navigation', { name: t('shell.mainNav') });
  await user.click(within(nav).getByRole('link', { name: 'Sortlar' }));
  await switchOffInRegistry(user, 'Golden Delicious');
  await user.click(within(nav).getByRole('link', { name: 'Məhsullar' }));
  const table = await screen.findByRole('table');
  await waitFor(() =>
    expect(within(rowOf(table, 'Alma')).getAllByRole('cell')[3]).toHaveTextContent(
      /^Fuji, Gala, Rozblov$/,
    ),
  );
});

test('R-b (V-15, R-1): a sort switched off in «Sortlar» leaves the planting drawer sort picker read before', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const first = await screen.findByRole('dialog', { name: d('newTitle') });
  await user.click(field(first, d('variety')));
  await waitFor(() => expect(listOptions(first)).toContain('Fuji'));
  await user.keyboard('{Escape}');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const nav = screen.getByRole('navigation', { name: t('shell.mainNav') });
  await user.click(within(nav).getByRole('link', { name: /^Reyestr/ }));
  await user.click(await within(nav).findByRole('link', { name: 'Sortlar' }));
  await switchOffInRegistry(user, 'Fuji');
  await user.click(within(nav).getByRole('link', { name: /^Əkmələr/ }));
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await user.click(field(drawer, d('variety')));
  await waitFor(() =>
    expect(listOptions(drawer)).toEqual(['Golden', 'Gala', 'Rozblov', d('otherVariety')]),
  );
});

test('R-c (Q232 a, R-1): the drawer «Digər sort…» «Fuji» on Armud is saved «Fuji (armud)» with the registry’s note', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('product'), 'Armud');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), 'Fuji');
  await user.type(within(drawer).getByLabelText(d('fromRow')), '1');
  await user.type(within(drawer).getByLabelText(d('toRow')), '2');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  const save = within(drawer).getByRole('button', { name: d('create') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(
    await screen.findByText(
      '«Fuji» adı başqa məhsulda var — sort «Fuji (armud)» kimi yazıldı (hesablar qarışmasın).',
    ),
  ).toBeInTheDocument();
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  expect(
    VARIETIES.find((item) => item.productId === 'prd-f1-armud' && item.name === 'Fuji (armud)'),
  ).toBeTruthy();
});

test('R-d (Q275, built on recommendation a): the drawer «Digər sort…» «Golden Delicious» on Alma is planted as «Golden», no error', async () => {
  signInAs('sahib@shoomla.az');
  const golden = VARIETIES.find(
    (item) => item.farmId === 'f1' && item.systemKey === 'golden',
  ) as (typeof VARIETIES)[number];
  const sorts = VARIETIES.length;
  const planted = db.plantings.length;
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('product'), 'Alma');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(
    within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')),
    'Golden Delicious',
  );
  // Rows 1-2 already hold Golden (the backend's overlap check would refuse them, as for the listed «Golden»).
  await user.type(within(drawer).getByLabelText(d('fromRow')), '43');
  await user.type(within(drawer).getByLabelText(d('toRow')), '44');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  const save = within(drawer).getByRole('button', { name: d('create') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  expect(screen.queryByText(d('errors.varietyExists'))).toBeNull();
  expect(VARIETIES).toHaveLength(sorts);
  expect(db.plantings).toHaveLength(planted + 1);
  expect(db.plantings.at(-1)?.varietyId).toBe(golden.id);
});

test('RCV-3 (Q231 a, 3.10-registry.md:93): «Digər sort…» with a switched-off sort name is the 422 3.10.5-unique field error', async () => {
  signInAs('sahib@shoomla.az');
  const golden = VARIETIES.find(
    (item) => item.farmId === 'f1' && item.systemKey === 'golden',
  ) as (typeof VARIETIES)[number];
  golden.active = false;
  const planted = db.plantings.length;
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('product'), 'Alma');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), 'Golden');
  await user.type(within(drawer).getByLabelText(d('fromRow')), '43');
  await user.type(within(drawer).getByLabelText(d('toRow')), '44');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  const save = within(drawer).getByRole('button', { name: d('create') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await within(drawer).findByText(d('errors.varietyExists'))).toBeInTheDocument();
  expect(db.plantings).toHaveLength(planted);
});
