import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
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

// A3-PD slice D2 behaviour table (docs/inventory/plantings-drawer-calc.md): mode cards (P:4989-5000, P:13441-13447),
// «Canlı hesablama» from the backend preview (P:5129-5143, P:13318-13440, AN-26) and the NEW sapling stock (AN-32).
// Mock f1k1 «Alma bağı · 1-ci kvartal»: 84 rows of 210 m, trees 3 m apart (70 a row, 35 a section), rows 2,2 m apart
// (462 m² a row); Quba Bağı stock: 200 «Alma tingi (M9)».
const t = i18n.t.bind(i18n);
const d = (key: string, options: Record<string, string> = {}) =>
  i18n.t(
    `plantings.drawer.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));

async function openHeader() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  const drawer = await reopen(rendered.user);
  return { ...rendered, drawer };
}

async function reopen(user: ReturnType<typeof renderApp>['user']) {
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  return screen.findByRole('dialog', { name: d('newTitle') });
}

async function pickVariety(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  name: string,
) {
  await user.click(field(drawer, d('variety')));
  await user.click(await within(drawer).findByRole('option', { name }));
}

const calc = (drawer: HTMLElement) => within(drawer).getByRole('region', { name: d('calcTitle') });
const cell = (drawer: HTMLElement, label: string) =>
  // The app groups thousands with a no-break space (shared format rule); the prototype prints a plain one.
  within(calc(drawer)).getByText(label).nextElementSibling?.textContent.replace(/\s/g, ' ');

async function rows(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  from: string,
  to: string,
  perRow = '',
) {
  const fill = async (label: string, value: string) => {
    const input = within(drawer).getByLabelText(label);
    await user.clear(input);
    if (value) await user.type(input, value);
  };
  await fill(d('fromRow'), from);
  await fill(d('toRow'), to);
  await fill(d('treesPerRow'), perRow);
}

const mode = (drawer: HTMLElement, key: 'modeRetro' | 'modeNew') =>
  within(drawer).getByRole('button', { name: new RegExp(`^${escape(d(key))}`) });

test('mode cards on create: «Mövcud əkinin qeydi» chosen, a click switches (P:4989-4998, P:13441)', async () => {
  const { user, drawer } = await openHeader();
  expect(mode(drawer, 'modeRetro')).toHaveAttribute('aria-pressed', 'true');
  expect(mode(drawer, 'modeNew')).toHaveAttribute('aria-pressed', 'false');
  await user.click(mode(drawer, 'modeNew'));
  expect(mode(drawer, 'modeNew')).toHaveAttribute('aria-pressed', 'true');
  expect(mode(drawer, 'modeRetro')).toHaveAttribute('aria-pressed', 'false');
  await user.click(mode(drawer, 'modeNew'));
  expect(mode(drawer, 'modeNew')).toHaveAttribute('aria-pressed', 'true');
  await user.click(mode(drawer, 'modeRetro'));
  expect(mode(drawer, 'modeRetro')).toHaveAttribute('aria-pressed', 'true');
});

test('calc with no rows: 0, 0, 0,00 ha and the RETRO status (P:5131-5135, P:13439)', async () => {
  const { drawer } = await openHeader();
  expect(cell(drawer, d('calcRows'))).toBe('0');
  expect(cell(drawer, d('calcTrees'))).toBe('0');
  expect(cell(drawer, d('calcArea'))).toBe('0,00 ha');
  expect(within(calc(drawer)).getByText(d('statusRetro'))).toBeInTheDocument();
  expect(within(calc(drawer)).queryByText(/Anbarda ting/)).toBeNull();
});

test('rows, trees and area come from the backend preview as rows are typed (P:13318-13328, P:13419-13421)', async () => {
  const { user, drawer } = await openHeader();
  await rows(user, drawer, '1', '2');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('140'));
  expect(cell(drawer, d('calcRows'))).toBe('2');
  expect(cell(drawer, d('calcArea'))).toBe('0,09 ha');

  await rows(user, drawer, '1', '84');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('5 880'));
  expect(cell(drawer, d('calcArea'))).toBe('3,88 ha');

  await rows(user, drawer, '1', '84', '1');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('84'));
});

test('a half range is one row; a reversed, 0 or too far range counts nothing (P:13321-13325)', async () => {
  const { user, drawer } = await openHeader();
  await rows(user, drawer, '5', '');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('70'));
  expect(cell(drawer, d('calcRows'))).toBe('1');
  await rows(user, drawer, '', '7');
  await waitFor(() => expect(cell(drawer, d('calcRows'))).toBe('1'));
  for (const [from, to] of [
    ['9', '3'],
    ['0', '3'],
    ['80', '99'],
  ] as const) {
    await rows(user, drawer, from, to);
    await waitFor(() => expect(cell(drawer, d('calcRows'))).toBe('0'));
    expect(cell(drawer, d('calcTrees'))).toBe('0');
  }
});

test('a section counts its own share of the row (P:13420)', async () => {
  const { user, drawer } = await openHeader();
  await user.selectOptions(field(drawer, d('scope')), '1');
  await rows(user, drawer, '1', '2');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('70'));
  expect(cell(drawer, d('calcArea'))).toBe('0,05 ha');
});

test('NEW: the sapling stock of the product and «✓ Anbarda kifayət edir» or «✗ Çatmır» (P:5136-5142, P:13422-13440)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  await waitFor(() =>
    expect(
      within(calc(drawer)).getByText(d('saplingStock', { product: 'Alma' })),
    ).toBeInTheDocument(),
  );
  // The label shows at once, the count once the answer for NEW is in (gate G-2).
  await waitFor(() =>
    expect(
      within(calc(drawer)).getByText(d('saplingStock', { product: 'Alma' })).nextElementSibling,
    ).toHaveTextContent('200'),
  );
  expect(within(calc(drawer)).getByText(d('statusEnough'))).toBeInTheDocument();

  await rows(user, drawer, '1', '2');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('140'));
  expect(within(calc(drawer)).getByText(d('statusEnough'))).toBeInTheDocument();

  await rows(user, drawer, '1', '3');
  expect(
    await within(calc(drawer)).findByText(d('statusShort', { count: '10' })),
  ).toBeInTheDocument();
});

test('NEW save takes the saplings out of the stock (P:13538-13540, AN-32)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1', '1', '2');
  await clickSave(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();

  const again = await reopen(user);
  expect(mode(again, 'modeNew')).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() =>
    expect(
      within(calc(again)).getByText(d('saplingStock', { product: 'Alma' })).nextElementSibling,
    ).toHaveTextContent('198'),
  );
});

test('NEW save refused for a stock that ran out after the preview shows the shortage (409 STOCK_INSUFFICIENT)', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings`, () =>
      HttpResponse.json(
        { error: { code: 'STOCK_INSUFFICIENT', message: 'short', details: { shortage: 100 } } },
        { status: 409 },
      ),
    ),
  );
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1', '1', '2');
  await clickSave(user, drawer);
  expect(
    await within(drawer).findByText(d('errors.saplingShort', { count: '100' })),
  ).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: d('newTitle') })).toBeInTheDocument();
});

test('a parcel entry starts RETRO; the header keeps the draft mode (P:16678, P:16652)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));
  const again = await reopen(user);
  expect(mode(again, 'modeNew')).toHaveAttribute('aria-pressed', 'true');
  await user.click(within(again).getByRole('button', { name: t('common.actions.cancel') }));

  await user.click(screen.getAllByRole('button', { name: '2-ci kvartal' })[0]!);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.panel.addHere', BASE_TERMS) }),
  );
  const entry = await screen.findByRole('dialog', { name: d('newTitle') });
  expect(mode(entry, 'modeRetro')).toHaveAttribute('aria-pressed', 'true');
});

test('edit: no mode cards; the calc shows the planting and the RETRO status (P:4989, P:13549)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(
    within(drawer).queryByRole('button', { name: new RegExp(`^${escape(d('modeNew'))}`) }),
  ).toBeNull();
  await waitFor(() => expect(cell(drawer, d('calcRows'))).toBe('44'));
  expect(within(calc(drawer)).getByText(d('statusRetro'))).toBeInTheDocument();
});

test('after a NEW save the materials stock shows the saplings gone (stock read refreshed)', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(MODULE_PATHS.materials);
  const seedlingRow = async () =>
    (await screen.findByRole('button', { name: /^Alma tingi/ })).parentElement?.textContent ?? '';
  // BW8h1: the stock unit is the unit row's short («əd» for a piece).
  expect((await seedlingRow()).replace(/\s/g, ' ')).toContain('200 əd');

  await router.navigate(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  const drawer = await reopen(user);
  await user.click(mode(drawer, 'modeNew'));
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1', '1', '2');
  await clickSave(user, drawer);
  expect(await screen.findByText(d('saved'))).toBeInTheDocument();

  await router.navigate(MODULE_PATHS.materials);
  await waitFor(async () => expect((await seedlingRow()).replace(/\s/g, ' ')).toContain('198 əd'));
});

test('a failed preview read shows «—» in the figures and its error; the save waits (B2 F-6)', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings/preview`, () =>
      HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
    ),
  );
  const { user, drawer } = await openHeader();
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1', '2');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('—'), { timeout: 8000 });
  expect(cell(drawer, d('calcRows'))).toBe('—');
  expect(
    within(drawer).getByRole('button', { name: i18n.t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: d('create') })).toBeDisabled();
}, 15_000);

// Gate round 1 (docs/inventory/gates/plantings-drawer-calc.md) and owner OQ-33 b.
test('G-1: NEW with a failed read never shows «✓ Anbarda kifayət edir»; the stock reads «—»', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings/preview`, () =>
      HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
    ),
  );
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  expect(within(calc(drawer)).queryByText(d('statusEnough'))).toBeNull();
  await waitFor(
    () => expect(within(calc(drawer)).getByText(d('statusUnknown'))).toBeInTheDocument(),
    {
      timeout: 8000,
    },
  );
  expect(
    within(calc(drawer)).getByText(d('saplingStock', { product: 'Alma' })).nextElementSibling,
  ).toHaveTextContent('—');
  expect(within(calc(drawer)).queryByText(d('statusEnough'))).toBeNull();
}, 15_000);

test('G-2: while the answer for a new mode or product loads, no old figure is paired with the new label', async () => {
  let delay = 0;
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings/preview`, async () => {
      await new Promise((resolve) => setTimeout(resolve, delay));
      return undefined;
    }),
  );
  const { user, drawer } = await openHeader();
  await rows(user, drawer, '1', '84');
  await waitFor(() => expect(cell(drawer, d('calcTrees'))).toBe('5 880'));
  delay = 600;
  await user.click(mode(drawer, 'modeNew'));
  expect(within(calc(drawer)).queryByText(d('statusEnough'))).toBeNull();
  expect(within(calc(drawer)).getByText(d('statusPending'))).toBeInTheDocument();
  expect(
    await within(calc(drawer)).findByText(d('statusShort', { count: '5 680' }).replace(/ /g, ' '), {
      normalizer: (s) => s.replace(/\s/g, ' '),
    }),
  ).toBeInTheDocument();

  await user.click(field(drawer, d('product')));
  await user.click(await within(drawer).findByRole('option', { name: 'Şaftalı' }));
  expect(
    within(calc(drawer)).getByText(d('saplingStock', { product: 'Şaftalı' })).nextElementSibling,
  ).toHaveTextContent('…');
});

test('G-3: NEW with no kvartal still shows the sapling stock line, «—» without a product to ask for (P:5136, B2 F-6)', async () => {
  signInAs('yeni@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  const drawer = await reopen(user);
  await user.click(mode(drawer, 'modeNew'));
  const stock = await within(calc(drawer)).findByText(d('saplingStockNoProduct'));
  await waitFor(() => expect(stock.nextElementSibling).toHaveTextContent(/^—$/));
});

test('OQ-33 b: a decimal row number is refused at once and the range counts nothing', async () => {
  const { user, drawer } = await openHeader();
  await rows(user, drawer, '1.5', '3');
  expect(within(drawer).getByText(t('validation.positiveWhole'))).toBeInTheDocument();
  await waitFor(() => expect(cell(drawer, d('calcRows'))).toBe('0'));
  expect(cell(drawer, d('calcTrees'))).toBe('0');
});

test('G-12: the save shortage message is announced (role alert)', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings`, () =>
      HttpResponse.json(
        { error: { code: 'STOCK_INSUFFICIENT', message: 'short', details: { shortage: 100 } } },
        { status: 409 },
      ),
    ),
  );
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1', '1', '2');
  await clickSave(user, drawer);
  expect(await within(drawer).findByRole('alert')).toHaveTextContent(
    d('errors.saplingShort', { count: '100' }),
  );
});

test('G-15: the save shortage alert goes away once the form changes', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings`, () =>
      HttpResponse.json(
        { error: { code: 'STOCK_INSUFFICIENT', message: 'short', details: { shortage: 100 } } },
        { status: 409 },
      ),
    ),
  );
  const { user, drawer } = await openHeader();
  await user.click(mode(drawer, 'modeNew'));
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1', '1', '2');
  await clickSave(user, drawer);
  expect(await within(drawer).findByRole('alert')).toBeInTheDocument();
  await rows(user, drawer, '1', '1', '3');
  expect(within(drawer).queryByText(d('errors.saplingShort', { count: '100' }))).toBeNull();
});

test('G-16 / G-18: a decimal row marks its field, the asked preview counts nothing and no save is sent', async () => {
  const bodies: unknown[] = [];
  let posts = 0;
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings/preview`, async ({ request }) => {
      bodies.push(await request.clone().json());
      return undefined;
    }),
    http.post(`${env.apiBaseUrl}/v1/plantings`, () => {
      posts += 1;
      return undefined;
    }),
  );
  const { user, drawer } = await openHeader();
  await pickVariety(user, drawer, 'Gala');
  await rows(user, drawer, '1.5', '3');
  expect(within(drawer).getByLabelText(d('fromRow'))).toHaveAttribute('aria-invalid', 'true');
  await waitFor(() =>
    expect(bodies.at(-1)).toMatchObject({
      rowRanges: [{ fromRow: null, toRow: null, treesPerRow: null }],
    }),
  );
  await waitFor(() => expect(cell(drawer, d('calcRows'))).toBe('0'));
  // The save stays grey (D5, P:13427); a click sends nothing.
  const save = within(drawer).getByRole('button', { name: d('create') });
  expect(save).toBeDisabled();
  await user.click(save);
  expect(posts).toBe(0);
});

test('I-29: after a cancelled «Redaktə» the header keeps the draft mode (OQ-30 a; prototype opens «Mövcud», P:13549)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  const create = await reopen(user);
  await user.click(mode(create, 'modeNew'));
  await user.click(within(create).getByRole('button', { name: t('common.actions.cancel') }));
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const edit = await screen.findByRole('dialog', { name: d('editTitle') });
  await user.click(within(edit).getByRole('button', { name: t('common.actions.cancel') }));
  const again = await reopen(user);
  expect(mode(again, 'modeNew')).toHaveAttribute('aria-pressed', 'true');
});
