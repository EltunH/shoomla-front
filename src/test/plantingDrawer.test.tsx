import { screen, within, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

/** The save once it is on: it waits for the preview answer for the form as typed (D5, P:13427). */
async function clickSave(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  name = d('create'),
) {
  const save = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
}

// A3-PD slice 1, behaviour table in docs/inventory/plantings-drawer-place.md (prototype P:4976-5019, P:13270-13285,
// P:13448-13457, P:16651-16678, P:13547-13549; owner OQ-30 a, OQ-31, OQ-32 a).
const t = i18n.t.bind(i18n);
const d = (key: string) =>
  t(`plantings.drawer.${key}` as never, BASE_TERMS as never) as unknown as string;

async function openHeader() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await rendered.user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  return { ...rendered, drawer };
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The control of a label, with or without the required star. */
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));

async function pick(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  label: string,
  option: string,
) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

const optionNames = (drawer: HTMLElement) =>
  within(within(drawer).getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);

test('header entry: farm picker of the user scope, first parcel, its product, no variety (P:16652)', async () => {
  const { drawer } = await openHeader();
  expect(within(drawer).getByText(d('newSubtitle'))).toBeInTheDocument();
  const farm = field(drawer, d('farm'));
  expect(farm).toBeEnabled();
  expect(
    within(farm)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
  expect(field(drawer, d('parcel'))).toHaveDisplayValue('Alma bağı · 1-ci kvartal');
  expect(field(drawer, d('product'))).toHaveDisplayValue('Alma');
  expect(field(drawer, d('variety'))).toHaveDisplayValue('');
  // The place pickers have no «×» (P:5003, P:5013-5014).
  expect(within(drawer).queryByRole('button', { name: t('common.actions.clear') })).toBeNull();
});

test('parcel list: sorted by label, fold search, «Tapılmadı.» (P:7765-7779)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(field(drawer, d('parcel')));
  expect(optionNames(drawer)).toEqual([
    'Alma bağı · 1-ci kvartal',
    'Alma bağı · 2-ci kvartal',
    'Alma bağı · 3-cü kvartal',
    'Şaftalı bağı · 1-ci kvartal',
  ]);
  await user.type(field(drawer, d('parcel')), 'ALMA BAĞI · 2');
  expect(optionNames(drawer)).toEqual(['Alma bağı · 2-ci kvartal']);
  await user.type(field(drawer, d('parcel')), 'zzz');
  expect(within(drawer).getByText(d('noMatch'))).toBeInTheDocument();
});

test('a parcel pick sets its product and first variety and resets the section; a re-pick resets the variety (P:13451, P:7772)', async () => {
  const { user, drawer } = await openHeader();
  await user.selectOptions(field(drawer, d('scope')), '1');
  await pick(user, drawer, d('parcel'), 'Şaftalı bağı · 1-ci kvartal');
  expect(field(drawer, d('product'))).toHaveDisplayValue('Şaftalı');
  expect(field(drawer, d('variety'))).toHaveDisplayValue('Cresthaven');
  expect(within(drawer).queryByLabelText(new RegExp(`^${escape(d('scope'))}`))).toBeNull();

  await pick(user, drawer, d('variety'), 'Redhaven');
  await pick(user, drawer, d('parcel'), 'Şaftalı bağı · 1-ci kvartal');
  expect(field(drawer, d('variety'))).toHaveDisplayValue('Cresthaven');
});

test('a product pick sets its first variety; a product with none takes «Digər sort…» (P:13454, P:13282)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(field(drawer, d('product')));
  expect(optionNames(drawer)).toEqual(['Alma', 'Şaftalı', 'Nar', 'Armud', 'Fındıq']);
  await user.click(within(drawer).getByRole('option', { name: 'Armud' }));
  expect(field(drawer, d('variety'))).toHaveDisplayValue('Konfrans');
  // The parcel stays (the prototype keeps the kvartal on a product change).
  expect(field(drawer, d('parcel'))).toHaveDisplayValue('Alma bağı · 1-ci kvartal');

  await pick(user, drawer, d('product'), 'Fındıq');
  expect(field(drawer, d('variety'))).toHaveDisplayValue(d('otherVariety'));
  expect(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder'))).toHaveValue('');
});

test('variety list ends with «Digər sort…», which shows the name field (P:5014-5018)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(field(drawer, d('variety')));
  expect(optionNames(drawer)).toEqual(['Golden', 'Fuji', 'Gala', 'Rozblov', d('otherVariety')]);
  await user.click(within(drawer).getByRole('option', { name: d('otherVariety') }));
  expect(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder'))).toBeInTheDocument();
  await pick(user, drawer, d('variety'), 'Fuji');
  expect(within(drawer).queryByPlaceholderText(d('customVarietyPlaceholder'))).toBeNull();
});

test('a typed new variety is created for the product and the planting saved with it (AN-33, P:13284)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(
    within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')),
    '  Qırmızı Gala  ',
  );
  await user.type(within(drawer).getByLabelText(d('fromRow')), '1');
  await user.type(within(drawer).getByLabelText(d('toRow')), '2');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  await clickSave(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(await screen.findByText(/Qırmızı Gala/)).toBeInTheDocument();
});

test('a typed name of an existing variety uses it, no second variety (P:13284)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), 'gala');
  await user.type(within(drawer).getByLabelText(d('fromRow')), '1');
  await user.type(within(drawer).getByLabelText(d('toRow')), '2');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  await clickSave(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  // Reopen: the variety list has one Gala only.
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const again = await screen.findByRole('dialog', { name: d('newTitle') });
  await user.click(field(again, d('variety')));
  expect(optionNames(again).filter((name) => /gala/i.test(name))).toEqual(['Gala']);
});

test('an empty custom name keeps the save grey (P:13284, P:13427)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(within(drawer).getByLabelText(d('fromRow')), '1');
  await user.type(within(drawer).getByLabelText(d('toRow')), '2');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), '   ');
  const save = within(drawer).getByRole('button', { name: d('create') });
  await waitFor(() => expect(save).toBeDisabled());
  await user.click(save);
  expect(screen.getByRole('dialog', { name: d('newTitle') })).toBeInTheDocument();
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), 'X');
  await waitFor(() => expect(save).toBeEnabled());
});

test('a farm change loads that farm: first parcel, its product and first variety in its own land term (P:13449, gate G-4)', async () => {
  const { user, drawer } = await openHeader();
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  expect(await within(drawer).findByDisplayValue('Üzüm bağı · 1-ci parsel')).toBeInTheDocument();
  expect(field(drawer, d('product'))).toHaveDisplayValue('Üzüm');
  expect(field(drawer, d('variety'))).toHaveDisplayValue('Mədrəsə');
  // The field names Şamaxı's own term (owner Q128).
  await user.click(field(drawer, 'Parsel'));
  expect(optionNames(drawer).every((name) => !name.startsWith('Şaftalı'))).toBe(true);
});

test('draft: a cancelled create is there on the next header open (OQ-30 a, P:16651)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('parcel'), 'Alma bağı · 2-ci kvartal');
  await pick(user, drawer, d('variety'), 'Fuji');
  await user.clear(field(drawer, d('treeAge')));
  await user.type(field(drawer, d('treeAge')), '3');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));

  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const again = await screen.findByRole('dialog', { name: d('newTitle') });
  expect(field(again, d('parcel'))).toHaveDisplayValue('Alma bağı · 2-ci kvartal');
  expect(field(again, d('variety'))).toHaveDisplayValue('Fuji');
  expect(field(again, d('treeAge'))).toHaveValue('3');
});

test('draft: a parcel entry sets the parcel and first variety and keeps the age (P:16678)', async () => {
  const { user, drawer } = await openHeader();
  await user.clear(field(drawer, d('treeAge')));
  await user.type(field(drawer, d('treeAge')), '4');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  await user.click(screen.getAllByRole('button', { name: '1-ci kvartal' })[1]!);
  const panel = await screen.findByRole('region', { name: 'Şaftalı · 1-ci kvartal' });
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.panel.addHere', BASE_TERMS) }),
  );
  const again = await screen.findByRole('dialog', { name: d('newTitle') });
  expect(field(again, d('parcel'))).toHaveDisplayValue('Şaftalı bağı · 1-ci kvartal');
  expect(field(again, d('variety'))).toHaveDisplayValue('Cresthaven');
  expect(field(again, d('treeAge'))).toHaveValue('4');
});

test('edit: place read-only, no mode cards, and a cancelled edit never fills the next create (OQ-31, OQ-30 a)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(within(drawer).getByText(d('editSubtitle'))).toBeInTheDocument();
  expect(field(drawer, d('farm'))).toBeDisabled();
  expect(field(drawer, d('parcel'))).toBeDisabled();
  expect(within(drawer).queryByText(d('modeRetro'))).toBeNull();
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));

  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const create = await screen.findByRole('dialog', { name: d('newTitle') });
  expect(field(create, d('parcel'))).toHaveDisplayValue('Alma bağı · 1-ci kvartal');
  expect(field(create, d('variety'))).toHaveDisplayValue('');
});

test('Escape closes an open list first, then the drawer (OQ-32 a)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(field(drawer, d('parcel')));
  await user.type(field(drawer, d('parcel')), 'Şaft');
  await user.keyboard('{Escape}');
  expect(screen.getByRole('dialog', { name: d('newTitle') })).toBeInTheDocument();
  expect(within(drawer).queryByRole('listbox')).toBeNull();
  expect(field(drawer, d('parcel'))).toHaveDisplayValue('Alma bağı · 1-ci kvartal');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
