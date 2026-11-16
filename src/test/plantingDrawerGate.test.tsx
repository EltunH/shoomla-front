import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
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

// A3-PD slice 1, gate round 1 findings (docs/inventory/gates/plantings-drawer-place.md) and the behaviour table lines
// it found missing (G-7). Prototype P:4976-5019, P:13448-13457, P:16651-16678, P:7767-7779.
const t = i18n.t.bind(i18n);
const d = (key: string) =>
  t(`plantings.drawer.${key}` as never, BASE_TERMS as never) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
const optionNames = (drawer: HTMLElement) =>
  within(within(drawer).getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);

async function openHeader(path: string = MODULE_PATHS.plantings) {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(path);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  const drawer = await reopen(rendered.user);
  return { ...rendered, drawer };
}

async function reopen(user: ReturnType<typeof renderApp>['user']) {
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  return screen.findByRole('dialog', { name: d('newTitle') });
}

async function pick(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  label: string,
  option: string,
) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

test('G-1: the pickers search the visible name only, not the id (P:13282-13283, P:7770)', async () => {
  const { user, drawer } = await openHeader();
  await user.type(field(drawer, d('variety')), 'a');
  expect(optionNames(drawer)).toEqual(['Gala']);
  await user.clear(field(drawer, d('variety')));
  await user.type(field(drawer, d('variety')), 'var');
  expect(within(drawer).getByText(d('noMatch'))).toBeInTheDocument();
});

test('G-2: a draft of another orchard still gives the header entry its date, age and lifespan (P:16652)', async () => {
  const { user, drawer } = await openHeader();
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await within(drawer).findByDisplayValue('Üzüm bağı · 1-ci parsel');
  await user.clear(field(drawer, d('treeAge')));
  await user.type(field(drawer, d('treeAge')), '4');
  await user.type(field(drawer, `${d('lifespan')} — ${d('lifespanHint')}`), '30');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));

  const again = await reopen(user);
  expect(field(again, d('farm'))).toHaveDisplayValue('Quba Bağı');
  expect(field(again, d('parcel'))).toHaveDisplayValue('Alma bağı · 1-ci kvartal');
  expect(field(again, d('variety'))).toHaveDisplayValue('');
  expect(field(again, d('treeAge'))).toHaveValue('4');
  expect(field(again, `${d('lifespan')} — ${d('lifespanHint')}`)).toHaveValue('30');
});

test('G-3: a listed sort pick keeps the typed name for «Digər sort…» (P:13455)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), 'Qırmızı');
  await pick(user, drawer, d('variety'), 'Fuji');
  await pick(user, drawer, d('variety'), d('otherVariety'));
  expect(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder'))).toHaveValue('Qırmızı');
});

test('G-6: an inactive sort is not offered; an edit of its planting keeps it and saves (P:7973, R-25)', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f2k2`);
  const panel = await screen.findByRole('region', { name: 'Üzüm · 2-ci parsel' });
  await user.click(within(panel).getAllByRole('button', { name: /Bayanşirə/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(field(drawer, d('variety'))).toHaveDisplayValue('Bayanşirə');
  await clickSave(user, drawer, d('save'));
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();

  const create = await reopen(user);
  await user.click(field(create, d('variety')));
  expect(optionNames(create)).toEqual(['Mədrəsə', d('otherVariety')]);
});

test('I-5 / I-6: the close button and a click outside keep the create form (OQ-30 a, OQ-18)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Fuji');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.close') }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  let again = await reopen(user);
  expect(field(again, d('variety'))).toHaveDisplayValue('Fuji');

  await pick(user, again, d('variety'), 'Gala');
  // jsdom has no stylesheet: without the check user-event can click the page behind the open drawer.
  await userEvent.setup({ pointerEventsCheck: 0 }).click(document.body);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  again = await reopen(user);
  expect(field(again, d('variety'))).toHaveDisplayValue('Gala');
});

test('G-13: leaving the screen with the drawer open keeps the create form (P:16651)', async () => {
  const { user, drawer, router } = await openHeader();
  await pick(user, drawer, d('variety'), 'Rozblov');
  await router.navigate(ROUTES.parcel('f1k4'));
  // The drawer unmounts with the screen; Radix lifts its aria-hidden from the page in an effect.
  await waitFor(() => expect(document.querySelector('[data-aria-hidden]')).toBeNull());
  await router.navigate(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  const again = await reopen(user);
  expect(field(again, d('variety'))).toHaveDisplayValue('Rozblov');
});

test('I-31: «Hara əkilib» only for a kvartal with sections (P:5005, P:13277)', async () => {
  const { user, drawer } = await openHeader();
  expect(field(drawer, d('scope'))).toHaveDisplayValue(d('wholeRow'));
  expect(within(drawer).getByText(d('scopeHint'))).toBeInTheDocument();
  await pick(user, drawer, d('parcel'), 'Alma bağı · 2-ci kvartal');
  expect(within(drawer).queryByText(d('scopeHint'))).toBeNull();
});

test('I-46: after a create the next header open keeps the place and sort, the rows are empty (P:13544)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('variety'), 'Gala');
  await user.type(within(drawer).getByLabelText(d('fromRow')), '1');
  await user.type(within(drawer).getByLabelText(d('toRow')), '2');
  await user.type(within(drawer).getByLabelText(d('treesPerRow')), '5');
  await clickSave(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();

  const again = await reopen(user);
  expect(field(again, d('parcel'))).toHaveDisplayValue('Alma bağı · 3-cü kvartal');
  expect(field(again, d('variety'))).toHaveDisplayValue('Gala');
  expect(within(again).getByLabelText(d('fromRow'))).toHaveValue('');
});

test('I-50: arrows mark a row and Enter picks it with the same reset as a click', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Fuji');
  await user.click(field(drawer, d('parcel')));
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(field(drawer, d('parcel'))).toHaveDisplayValue('Alma bağı · 2-ci kvartal');
  expect(field(drawer, d('variety'))).toHaveDisplayValue('Golden');
});

// I-51 (Enter in the name field runs the save checks) is checked live: scripts/parity/a3-pd/enter.mjs. jsdom does not
// submit a form from a field when its submit button sits outside the form (`form=`).
