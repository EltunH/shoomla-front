import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { serveRequestedParcelKeys } from './requestedParcelKeys';
import { recordRequests, slowDoubleClick } from './requests';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { server } from './server';
import { BASE_TERMS } from './terms';

// A3-PD slice D5 behaviour table (docs/inventory/drafts/plantings-drawer-save.md, map wiki/prototype/Planting Drawer
// Logic.md §7-§8): date / age / lifespan, geometry box, the grey save and the save. Mock f1k1 Alma 84 rows of 210 m,
// fully planted (Golden 1-9 …, Fuji 60-75); f1k3 Golden 1-29, Fuji 30-44; f2k4 (Şamaxı) free, rows of 100 m and 60 m.
const t = i18n.t.bind(i18n);
const d = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.drawer.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
const lifespan = (drawer: HTMLElement) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(d('lifespan'))}`));
type User = ReturnType<typeof renderApp>['user'];

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

async function openHeader(email = 'sahib@shoomla.az', path: string = MODULE_PATHS.plantings) {
  signInAs(email);
  const rendered = renderApp(path);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await rendered.user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  return { ...rendered, drawer };
}

async function pick(user: User, drawer: HTMLElement, label: string, option: string) {
  await user.click(field(drawer, label));
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

async function rows(user: User, drawer: HTMLElement, from: string, to: string, perRow = '') {
  for (const [label, value] of [
    [d('fromRow'), from],
    [d('toRow'), to],
    [d('treesPerRow'), perRow],
  ] as const) {
    const input = within(drawer).getAllByLabelText(label)[0]!;
    await user.clear(input);
    if (value) await user.type(input, value);
  }
}

async function type(user: User, input: HTMLElement, value: string) {
  await user.clear(input);
  if (value) await user.type(input, value);
}

const saveButton = (drawer: HTMLElement) =>
  within(drawer).getByRole('button', { name: d('create') });
// The caption names the orchard's term (owner Q128): «Kvartal qeydindən …», «Parsel qeydindən …».
const geometry = (drawer: HTMLElement) =>
  within(drawer).getByText(/ qeydindən — həndəsə buradan gəlir, burada dəyişilmir$/)
    .nextElementSibling?.textContent;

/** f1k3 Gala rows 1-2 with 5 a row: an «add» next to Golden, which the save takes. */
async function openSaveable(path?: string) {
  const opened = await openHeader('sahib@shoomla.az', path);
  const { user, drawer } = opened;
  await pick(user, drawer, d('parcel'), 'Alma bağı · 3-cü kvartal');
  await pick(user, drawer, d('variety'), 'Gala');
  await rows(user, drawer, '1', '2', '5');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  return opened;
}

test('I-1: date, age and lifespan sit in one two-column grid at every width (P:5120-5124)', async () => {
  const { drawer } = await openHeader();
  const grid = field(drawer, d('plantDate')).closest('.grid');
  expect(grid).not.toBeNull();
  expect(grid?.className.split(' ')).toContain('grid-cols-2');
  expect(field(drawer, d('treeAge')).closest('.grid')).toBe(grid);
  expect(lifespan(drawer).closest('.grid')).toBe(grid);
});

test('I-2, I-3: «Əkim tarixi *» starts on today and has no min or max (P:5121)', async () => {
  const { drawer } = await openHeader();
  const date = field(drawer, d('plantDate'));
  expect(date).toHaveValue(today());
  expect(date).not.toHaveAttribute('max');
  expect(date).not.toHaveAttribute('min');
  expect(within(drawer).getByText(d('plantDate')).closest('label')).toHaveTextContent(/\*$/);
});

test('I-4: the 1990 warning shows for a set date before 1990 only, and does not block (P:16925)', async () => {
  const { user, drawer } = await openSaveable();
  const date = field(drawer, d('plantDate'));
  await type(user, date, '1989-12-31');
  expect(within(drawer).getByText(d('dateBefore1990'))).toBeInTheDocument();
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await type(user, date, '1990-01-01');
  expect(within(drawer).queryByText(d('dateBefore1990'))).toBeNull();
  await type(user, date, '');
  expect(within(drawer).queryByText(d('dateBefore1990'))).toBeNull();
});

test('I-5: an empty date keeps the save grey (P:13427)', async () => {
  const { user, drawer } = await openSaveable();
  await type(user, field(drawer, d('plantDate')), '');
  await waitFor(() => expect(saveButton(drawer)).toBeDisabled());
});

test('I-6: a future date leaves the save on; the click shows the toast and saves nothing (P:13464)', async () => {
  const { user, drawer } = await openSaveable();
  const before = db.plantings.length;
  await type(user, field(drawer, d('plantDate')), '2099-01-01');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await user.click(saveButton(drawer));
  // A toast, not a message under the date (P:13464).
  await waitFor(() =>
    expect(
      screen.getAllByText(d('errors.futureDate')).filter((node) => !drawer.contains(node)),
    ).toHaveLength(1),
  );
  expect(within(drawer).queryByText(d('errors.futureDate'))).toBeNull();
  expect(field(drawer, d('plantDate'))).toHaveAttribute('aria-invalid', 'false');
  expect(screen.getByRole('dialog', { name: d('newTitle') })).toBeInTheDocument();
  expect(db.plantings).toHaveLength(before);
});

test('I-7: an empty age is 0 and the save takes it (P:13459)', async () => {
  const { user, drawer } = await openSaveable();
  await type(user, field(drawer, d('treeAge')), '');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await user.click(saveButton(drawer));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(db.plantings.at(-1)?.treeAge).toBe(0);
});

test('I-8: an age of «-3» or «2.7» is refused at once and keeps the save grey (OQ-33 b)', async () => {
  const { user, drawer } = await openSaveable();
  for (const value of ['-3', '2.7']) {
    await type(user, field(drawer, d('treeAge')), value);
    expect(within(drawer).getByText(t('validation.nonNegativeWhole'))).toBeInTheDocument();
    await waitFor(() => expect(saveButton(drawer)).toBeDisabled());
  }
  await type(user, field(drawer, d('treeAge')), '5');
  expect(within(drawer).queryByText(t('validation.nonNegativeWhole'))).toBeNull();
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
});

test('I-9: «Məhsuldar ömür (il) — istəyə görə» shows the product default from the backend (P:16924)', async () => {
  const { user, drawer } = await openHeader();
  expect(within(drawer).getByText(d('lifespanHint'), { exact: false })).toHaveClass('text-subtle');
  await waitFor(() =>
    expect(lifespan(drawer)).toHaveAttribute(
      'placeholder',
      d('lifespanPlaceholder', { count: 25, product: 'Alma' }),
    ),
  );
  await pick(user, drawer, d('parcel'), 'Şaftalı bağı · 1-ci kvartal');
  await waitFor(() =>
    expect(lifespan(drawer)).toHaveAttribute(
      'placeholder',
      d('lifespanPlaceholder', { count: 18, product: 'Şaftalı' }),
    ),
  );
});

test('I-10: a lifespan of «0» or «2.5» is refused at once and keeps the save grey (OQ-33 b)', async () => {
  const { user, drawer } = await openSaveable();
  for (const value of ['0', '2.5']) {
    await type(user, lifespan(drawer), value);
    expect(within(drawer).getByText(t('validation.positiveWhole'))).toBeInTheDocument();
    await waitFor(() => expect(saveButton(drawer)).toBeDisabled());
  }
  await type(user, lifespan(drawer), '');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
});

test('I-11, I-12: the geometry box names the longest row; with no kvartal 0 m (P:5127, P:7226)', async () => {
  serveRequestedParcelKeys();
  const { user, drawer } = await openHeader();
  expect(geometry(drawer)).toBe(
    d('geometry', { length: '210', rowSpacing: '2,2', treeSpacing: '3' }),
  );
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await pick(user, drawer, 'Parsel', 'Alma bağı · 2-ci parsel');
  expect(geometry(drawer)).toBe(
    d('geometry', { length: '100', rowSpacing: '4', treeSpacing: '2' }),
  );
});

test('I-12: an orchard with no kvartal still shows the geometry box with 0 m', async () => {
  const { drawer } = await openHeader('yeni@shoomla.az');
  expect(geometry(drawer)).toBe(d('geometry', { length: '0', rowSpacing: '0', treeSpacing: '0' }));
});

test('I-13, I-14: the save is grey until the form can be saved, and a grey click does nothing (P:13427, P:16662)', async () => {
  const { user, drawer } = await openHeader();
  // No row typed.
  expect(saveButton(drawer)).toBeDisabled();
  await user.click(saveButton(drawer));
  expect(within(drawer).queryByRole('alert')).toBeNull();
  // Golden on Golden rows (same), Gala on Golden rows with no count (needCnt), out of the kvartal (rangeBad).
  await pick(user, drawer, d('variety'), 'Golden');
  await rows(user, drawer, '1', '5');
  await within(drawer).findAllByRole('note');
  expect(saveButton(drawer)).toBeDisabled();
  await pick(user, drawer, d('variety'), 'Gala');
  await rows(user, drawer, '6', '9');
  await within(drawer).findAllByRole('note');
  expect(saveButton(drawer)).toBeDisabled();
  await rows(user, drawer, '80', '99');
  await within(drawer).findByText(d('checks.rangeBad', { count: 84 }));
  expect(saveButton(drawer)).toBeDisabled();
  // A count on Golden rows: an «add», saveable.
  await rows(user, drawer, '6', '9', '3');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  // «Digər sort…» with no name.
  await pick(user, drawer, d('variety'), d('otherVariety'));
  await waitFor(() => expect(saveButton(drawer)).toBeDisabled());
  await user.type(within(drawer).getByPlaceholderText(d('customVarietyPlaceholder')), 'Yeni');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
});

test('I-14: NEW with too few saplings keeps the save grey (P:13427, AN-32)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(within(drawer).getByRole('button', { name: new RegExp(d('modeNew')) }));
  await pick(user, drawer, d('variety'), 'Gala');
  await rows(user, drawer, '1', '1', '2');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await rows(user, drawer, '1', '1', '300');
  await within(drawer).findByText(d('statusShort', { count: '100' }));
  expect(saveButton(drawer)).toBeDisabled();
});

test('I-15 (G-1): the save closes, says «Yadda saxlanıldı» and opens no kvartal panel (P:13543-13545)', async () => {
  const { user, drawer, router } = await openSaveable();
  await user.click(saveButton(drawer));
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(router.state.location.search).not.toContain('parcel=');
  expect(screen.queryByRole('region', { name: 'Alma · 3-cü kvartal' })).toBeNull();
});

test('I-15 (G-1): with the saved kvartal panel showing, the new record is expanded in it (P:13544, P:1129)', async () => {
  const { user, drawer } = await openSaveable(`${MODULE_PATHS.plantings}?parcel=f1k3`);
  await user.click(saveButton(drawer));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const panel = screen.getByRole('region', { name: 'Alma · 3-cü kvartal' });
  expect(await within(panel).findByRole('button', { name: /Gala/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
});

test('I-16: a double click on the save makes one record (P:14786)', async () => {
  const { user, drawer } = await openSaveable();
  const before = db.plantings.length;
  const posts: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.endsWith('/plantings')) posts.push(request.url);
  };
  server.events.on('request:start', onRequest);
  try {
    await user.dblClick(saveButton(drawer));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
  expect(posts).toHaveLength(1);
  expect(db.plantings).toHaveLength(before + 1);
});

test('I-17: an edit save says «Yadda saxlanıldı» and keeps the record open (P:13543)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k3`);
  const panel = await screen.findByRole('region', { name: 'Alma · 3-cü kvartal' });
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  const save = within(drawer).getByRole('button', { name: d('save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(within(panel).getByRole('button', { name: /Fuji/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
});

test('I-15: a save into another orchard picked in «Bağ» opens no kvartal of this screen', async () => {
  const { user, drawer, router } = await openHeader();
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await pick(user, drawer, 'Parsel', 'Alma bağı · 2-ci parsel');
  await rows(user, drawer, '1', '2');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await user.click(saveButton(drawer));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(router.state.location.search).not.toContain('parcel=');
});

test('I-9 (G-2): Armud reads «boşsa standart: 25 il — Armud» (P:7954)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('product'), 'Armud');
  expect(lifespan(drawer)).toHaveAttribute(
    'placeholder',
    d('lifespanPlaceholder', { count: 25, product: 'Armud' }),
  );
});

test('I-6 (G-4): a future base date gives the toast even when a range date is late too (P:13464)', async () => {
  const { user, drawer } = await openSaveable();
  await type(user, field(drawer, d('plantDate')), '2099-01-01');
  await user.click(within(drawer).getByRole('button', { name: d('diffOn') }));
  await type(user, within(drawer).getByLabelText(d('rangeDate')), '2099-02-01');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());
  await user.click(saveButton(drawer));
  await waitFor(() =>
    expect(
      screen.getAllByText(d('errors.futureDate')).filter((node) => !drawer.contains(node)),
    ).toHaveLength(1),
  );
});

test('I-18 (G-5): on edit a cleared own lifespan keeps the old value (P:13481)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(within(panel).getByRole('button', { name: /Gala/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(lifespan(drawer)).toHaveValue('22');
  await type(user, lifespan(drawer), '');
  const save = within(drawer).getByRole('button', { name: d('save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(db.plantings.find((item) => item.id === 'e5')?.lifespanYears).toBe(22);
});

test('I-9: on edit with the product missing from the list the placeholder keeps the planting default', async () => {
  server.use(http.get(`${env.apiBaseUrl}/v1/products`, () => HttpResponse.json([])));
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k3`);
  const panel = await screen.findByRole('region', { name: /3-cü kvartal/ });
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(lifespan(drawer).getAttribute('placeholder')).toMatch(/25/);
});

test('I-14: a failed preview read of an older form does not turn the save on while the new one waits', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings/preview`, () =>
      HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
    ),
  );
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Gala');
  await rows(user, drawer, '1', '2');
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled(), { timeout: 8000 });
  await user.type(within(drawer).getAllByLabelText(d('toRow'))[0]!, '0');
  expect(saveButton(drawer)).toBeDisabled();
}, 15_000);

test('G-10: on edit a cleared own lifespan stays on the edited record only, a split-off group takes the default (P:13481)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(within(panel).getByRole('button', { name: /Gala/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  await type(user, lifespan(drawer), '');
  await rows(user, drawer, '45', '55');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  const from = within(drawer).getAllByLabelText(d('fromRow'))[1]!;
  const to = within(drawer).getAllByLabelText(d('toRow'))[1]!;
  await user.type(from, '56');
  await user.type(to, '60');
  await user.click(within(drawer).getAllByRole('button', { name: d('diffOn') })[1]!);
  await user.type(within(drawer).getByLabelText(d('rangeAge')), '3');
  const save = within(drawer).getByRole('button', { name: d('save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(db.plantings.find((item) => item.id === 'e5')?.lifespanYears).toBe(22);
  const split = db.plantings.find(
    (item) => item.id !== 'e5' && item.parcelId === 'f1k2' && item.rowRanges[0]?.fromRow === 56,
  );
  expect(split?.treeAge).toBe(3);
  expect(split?.lifespanYears).toBeNull();
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-23: «Əkməni yarat» is busy and the drawer cannot be cancelled while it runs; one POST', async () => {
  const posts = recordRequests('POST', /\/v1\/plantings$/);
  const { drawer } = await openSaveable();
  await slowDoubleClick(saveButton(drawer));
  expect(saveButton(drawer)).toHaveAttribute('aria-busy', 'true');
  expect(within(drawer).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});
