import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

// A3-PD slice D4 behaviour table (docs/inventory/plantings-drawer-checks.md, map wiki/prototype/Planting Drawer
// Logic.md §5): the pre-save banners from the backend preview (AN-26). Mock f1k1 = the owner's «Alma bağı · 1-ci
// kvartal»: Golden 1-9 11-19 21-29 31-39 41-59 76-84, Fuji 60-75 (loss 150 on 60-62), Rozblov 10 20 30 40 (loss 20 on
// row 10); 70 trees a row, two 105 m sections. f2k4 (Şamaxı Bağı): free, rows 11-20 too short for section 2.
const t = i18n.t.bind(i18n);
const d = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.drawer.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
type User = ReturnType<typeof renderApp>['user'];

async function openHeader(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await rendered.user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  return { ...rendered, drawer };
}

async function pick(user: User, drawer: HTMLElement, label: string, option: string) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

async function range(
  user: User,
  drawer: HTMLElement,
  i: number,
  from: string,
  to: string,
  perRow = '',
) {
  for (const [label, value] of [
    [d('fromRow'), from],
    [d('toRow'), to],
    [d('treesPerRow'), perRow],
  ] as const) {
    const input = within(drawer).getAllByLabelText(label)[i]!;
    await user.clear(input);
    if (value) await user.type(input, value);
  }
}

/** The banners in order: tone and text. */
const banners = (drawer: HTMLElement) =>
  within(drawer)
    .queryAllByRole('note')
    .map(
      (note) =>
        `${note.dataset.tone ?? ''}: ${[...note.querySelectorAll('p')]
          .map((line) => line.textContent)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()}`,
    );

const c = (key: string, options: Record<string, string | number> = {}) =>
  d(`checks.${key}`, options);
const needTail = (sort: string) => c('needTail', { sort });
const needLine = (
  rows: string,
  sorts: string,
  live: number,
  capacity: number,
  free: number,
  lost?: [number, number],
) =>
  `${c('rowLabel', { rows })} ${c('needLine', {
    sorts,
    live,
    capacity,
    free,
    lost: lost ? c('needLost', { planted: lost[0], lost: lost[1] }) : '',
  })}`;

async function toF2k4(user: User, drawer: HTMLElement) {
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await within(drawer).findByDisplayValue('Üzüm bağı · 1-ci parsel');
  await pick(user, drawer, 'Parsel', 'Alma bağı · 2-ci parsel');
  await waitFor(() => expect(field(drawer, d('variety'))).toHaveDisplayValue('Golden'));
}

test('needCnt: another sort on the rows asks for a count, amber, with the base sort in the tail (P:13393-13396)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await range(user, drawer, 0, '6', '9');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([
      `warning: ${needLine('6–9', 'Golden', 70, 70, 0)} ${needTail('Gala')}`,
    ]),
  );
  const note = within(drawer).getByRole('note');
  expect(within(note).getByText(c('rowLabel', { rows: '6–9' })).tagName).toBe('B');
  expect(within(note).getByText(needTail('Gala'))).toHaveClass('font-bold');
});

test('needCnt with losses: live, planted and lost per row, rows of equal figures grouped (P:13369-13395)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await range(user, drawer, 0, '10', '10');
  await waitFor(() =>
    expect(banners(drawer)[0]).toBe(
      `warning: ${needLine('10', 'Rozblov', 50, 70, 20, [70, 20])} ${needTail('Gala')}`,
    ),
  );
  // Loss 150 on 60-62: rows 60 and 61 take 70 each, row 62 the last 10.
  await range(user, drawer, 0, '60', '62');
  await waitFor(() =>
    expect(banners(drawer)[0]).toBe(
      `warning: ${needLine('60–61', 'Fuji', 0, 70, 70, [70, 70])} ${needLine('62', 'Fuji', 60, 70, 10, [70, 10])} ${needTail('Gala')}`,
    ),
  );
});

test('same: the sort is already on the rows, red; whole row and section wording (P:13397-13399)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await range(user, drawer, 0, '1', '5');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([
      `danger: ${c('same', { rows: '1–5', sort: 'Golden', where: c('sameWhole') })}`,
    ]),
  );
});

test('same on rows whose trees are all lost adds the replant note (P:13398-13399)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Fuji');
  await range(user, drawer, 0, '60', '61');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([
      `danger: ${c('same', { rows: '60–61', sort: 'Fuji', where: c('sameWhole') })}${c('sameZero')}`,
    ]),
  );
});

test('same in a section names the section (P:13399)', async () => {
  const { user, drawer } = await openHeader();
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await within(drawer).findByDisplayValue('Üzüm bağı · 1-ci parsel');
  await pick(user, drawer, 'Parsel', 'Alma bağı · 1-ci parsel');
  await waitFor(() => expect(field(drawer, d('variety'))).toHaveDisplayValue('Golden'));
  await user.selectOptions(field(drawer, d('scope')), '1');
  await range(user, drawer, 0, '1', '2');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([
      `danger: ${c('same', { rows: '1–2', sort: 'Golden', where: c('sameSection', PARSEL_TERMS) })}`,
    ]),
  );
});

test('rangeBad: 0, past the last row or reversed, one red banner (P:16926)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  for (const [from, to] of [
    ['0', '5'],
    ['80', '99'],
    ['9', '3'],
  ] as const) {
    await range(user, drawer, 0, from, to);
    await waitFor(() =>
      expect(banners(drawer)).toEqual([`danger: ${c('rangeBad', { count: 84 })}`]),
    );
  }
});

test('add and overCap: a counted second sort is added beside, over the capacity it warns (P:13400-13410)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await range(user, drawer, 0, '6', '9', '3');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([
      `success: ${c('add', { rows: '6–9', where: c('addWhole'), sort: 'Gala' })}${c('addSections')}`,
      `warning: ${c('rowLabel', { rows: '6–9' })} ${c('overLine', { live: 70, added: 3, sum: 73, capacity: 70 })} ${c('overTail')}`,
    ]),
  );
  // Rows with every tree lost: room for 3 more, no capacity warning.
  await range(user, drawer, 0, '60', '61', '3');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([
      `success: ${c('add', { rows: '60–61', where: c('addWhole'), sort: 'Gala' })}${c('addSections')}`,
    ]),
  );
});

test('carve: a section on whole-row rows is split at save, blue (P:13412-13413)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await user.selectOptions(field(drawer, d('scope')), '1');
  await range(user, drawer, 0, '1', '5');
  await waitFor(() => expect(banners(drawer)).toEqual([`info: ${c('carve', { rows: '1–5' })}`]));
});

test('carveRefused: a loss on the whole-row record names the rows and shuts the save (BS7)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await user.selectOptions(field(drawer, d('scope')), '1');
  await range(user, drawer, 0, '60', '65');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([`danger: ${c('carveRefused', { rows: '60–62' })}`]),
  );
});

test('clip, mix, and free rows: no banner on free rows (P:13331-13335, P:13414-13417)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '1', '5');
  await waitFor(() =>
    expect(within(drawer).getByLabelText(d('treesPerRow'))).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '50' }),
    ),
  );
  expect(banners(drawer)).toEqual([]);

  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '4', '8', '3');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([`danger: ${d('errors.mix', { rows: '4–5' })}`]),
  );

  await user.click(within(drawer).getAllByRole('button', { name: d('removeRange') })[1]!);
  await user.selectOptions(field(drawer, d('scope')), '2');
  await range(user, drawer, 0, '9', '13');
  await waitFor(() =>
    expect(banners(drawer)).toEqual([`danger: ${c('clip', { rows: '11–13', ...PARSEL_TERMS })}`]),
  );
});

test('banner order: needCnt, mix, add, overCap (P:5062-5119)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await range(user, drawer, 0, '1', '5');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '4', '8', '3');
  await waitFor(() =>
    expect(banners(drawer).map((line) => line.split(':')[0])).toEqual([
      'warning',
      'danger',
      'success',
      'warning',
    ]),
  );
  const [need, mix, add, over] = banners(drawer);
  expect(need).toContain(c('rowLabel', { rows: '1–3' }));
  expect(mix).toContain('Cərgə 4–5');
  expect(add).toContain('Cərgə 4–8');
  expect(over).toContain(c('rowLabel', { rows: '4–8' }));
});

test('no kvartal and no product: the preview is not asked, so a typed range has no banner (B2 F-6)', async () => {
  const previews = recordRequests('POST', /\/plantings\/preview$/);
  const { user, drawer } = await openHeader('yeni@shoomla.az');
  await range(user, drawer, 0, '1', '5');
  // Past the preview's debounce.
  await new Promise((resolve) => setTimeout(resolve, 800));
  expect(previews).toHaveLength(0);
  expect(banners(drawer)).toEqual([]);
});

test('a kvartal change shows no banner of the old kvartal while its answer loads (P:13348-13417)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await range(user, drawer, 0, '6', '9');
  await waitFor(() => expect(banners(drawer)).toHaveLength(1));
  db.plantings = db.plantings.filter((item) => item.parcelId !== 'f1k2');
  await pick(user, drawer, d('parcel'), 'Alma bağı · 2-ci kvartal');
  expect(banners(drawer)).toEqual([]);
});

test('G-1: on edit the planting never weighs against itself in «mövcud» (AN-26; prototype counts it, P:13377)', async () => {
  db.plantings = [
    ...db.plantings,
    {
      ...db.plantings.find((item) => item.id === 'e1')!,
      id: 'gala-test',
      varietyId: 'var-f1-gala',
      // A Gala record names its sort (AN-280): the copied e1 record names Golden.
      varietyName: 'Gala',
      rowRanges: [{ fromRow: 6, toRow: 9, treesPerRow: 3 }],
    },
  ];
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await user.click(within(panel).getAllByRole('button', { name: /Gala/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  await waitFor(() =>
    expect(banners(drawer)).toContain(
      `warning: ${c('rowLabel', { rows: '6–9' })} ${c('overLine', { live: 70, added: 3, sum: 73, capacity: 70 })} ${c('overTail')}`,
    ),
  );
});
