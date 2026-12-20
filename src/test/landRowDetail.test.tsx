import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B16b (docs/inventory/drafts/land-row-detail-b16b.md, map wiki/prototype/Land Row Detail Logic.md §1-§4): the
// row card «Cərgə N» from AN-188 `GET /v1/parcels/{id}/rows/{n}`. Seed: f1k1 84 rows × 210 m, two sections of 105 m
// (35 trees each), Golden whole-row on row 1, Rozblov on row 10 (−20); f1k2 300 m, no sections, Golden 1-44 (100 a
// row); f2k4 rows 1-10 100 m and 11-20 60 m, sections 60 + 40 m (30 + 20 trees), no planting; f4k3 (sezon@) 100 m,
// sections 60 + 40 m (20 + 13 trees), Golden on section 1 of rows 1-6.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const d = (key: string) => t(`plantings.drawer.${key}` as never) as unknown as string;

const open = (
  parcelId: string,
  row: number | string | null,
  { login = 'sahib@shoomla.az', selection = 'f1' }: { login?: string; selection?: string } = {},
) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(`${ROUTES.parcel(parcelId)}${row === null ? '' : `?row=${String(row)}`}`);
};
const card = () => screen.findByTestId('row-card');
const stat = (scope: HTMLElement, label: string) =>
  plain(within(scope).getByText(label).nextElementSibling?.textContent);
const tiles = (scope: HTMLElement) =>
  within(scope)
    .queryAllByTestId('row-section')
    .map((tile) => plain(tile.textContent));
const split = (scope: HTMLElement) =>
  within(scope)
    .queryAllByTestId('row-split')
    .map((chip) => plain(chip.textContent));

test('I-4 / I-5 / B-14: the head, the stats and the whole-row tiles (approximate)', async () => {
  open('f1k1', 1);
  const scope = await card();
  expect(within(scope).getByRole('heading', { name: 'Cərgə 1' })).toBeInTheDocument();
  // LT land LTL-5: the rule under the title moved into its «i» (ltLandText.test.tsx).
  await waitFor(() => expect(stat(scope, 'Ağac sayı')).toBe('≈ 70'));
  expect(stat(scope, 'Cərgə uzunluğu')).toBe('210 m');
  expect(stat(scope, 'Seksiya sayı')).toBe('2');
  expect(within(scope).getByText('SEKSİYA BÖLGÜSÜ')).toBeInTheDocument();
  expect(tiles(scope)).toEqual([
    '1-ci seksiya 105 m · ≈35 ağac Golden × 35',
    '2-ci seksiya 105 m · ≈35 ağac Golden × 35',
  ]);
  expect(split(scope)).toEqual(['Golden × 70']);
});

test('B-14: a loss on the row is taken off section 1 first and off the split', async () => {
  open('f1k1', 10);
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Ağac sayı')).toBe('≈ 50'));
  expect(tiles(scope)).toEqual([
    '1-ci seksiya 105 m · ≈15 ağac Rozblov × 15',
    '2-ci seksiya 105 m · ≈35 ağac Rozblov × 35',
  ]);
  expect(split(scope)).toEqual(['Rozblov × 50']);
});

test('B-13: a typed count on a sectioned kvartal: exact total and split, geometric tiles', async () => {
  const golden = db.plantings.find((item) => item.id === 'e1')!;
  golden.rowRanges = [{ fromRow: 1, toRow: 1, treesPerRow: 75 }, ...golden.rowRanges.slice(1)];
  golden.rowRanges.splice(1, 0, { fromRow: 2, toRow: 9 });
  open('f1k1', 1);
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Ağac sayı')).toBe('75'));
  expect(tiles(scope)).toEqual([
    '1-ci seksiya 105 m · ≈35 ağac Golden × 35',
    '2-ci seksiya 105 m · ≈35 ağac Golden × 35',
  ]);
  expect(split(scope)).toEqual(['Golden × 75']);
});

test('B-15: section plantings: exact tiles, an empty tile, two sorts in the split', async () => {
  const golden = db.plantings.find((item) => item.id === 'e-s3')!;
  db.plantings.push({
    ...golden,
    id: 'e-x',
    varietyId: 'var-f4-fuji',
    // A planting carries the name it was written with (the mock reads it, Q463 b; gate BG1b G-48).
    varietyName: 'Fuji',
    sectionIndex: 2,
    rowRanges: [{ fromRow: 1, toRow: 1 }],
  });
  open('f4k3', 1, { login: 'sezon@shoomla.az', selection: 'f4' });
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Ağac sayı')).toBe('33'));
  expect(tiles(scope)).toEqual([
    '1-ci seksiya 60 m · 20 ağac Golden × 20',
    '2-ci seksiya 40 m · 13 ağac Fuji × 13',
  ]);
  expect(split(scope)).toEqual(['Golden × 20', 'Fuji × 13']);
});

test('I-13: a section no planting touches: capacity and the prompt (writer)', async () => {
  open('f4k3', 1, { login: 'sezon@shoomla.az', selection: 'f4' });
  const scope = await card();
  await waitFor(() => expect(tiles(scope)).toHaveLength(2));
  expect(tiles(scope)[0]).toBe('1-ci seksiya 60 m · 20 ağac Golden × 20');
  expect(tiles(scope)[1]).toBe('2-ci seksiya 40 m · tutum ≈13 ağac boş — əkmə qeyd et');
  expect(within(scope).getByRole('button', { name: 'boş — əkmə qeyd et' })).toBeInTheDocument();
  expect(stat(scope, 'Ağac sayı')).toBe('20');
});

test('B-16: a kvartal without sections: «Yox» and the no-section box', async () => {
  open('f1k2', 3);
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Seksiya sayı')).toBe('Yox'));
  expect(stat(scope, 'Ağac sayı')).toBe('≈ 100');
  expect(stat(scope, 'Cərgə uzunluğu')).toBe('300 m');
  expect(
    within(scope).getByText(
      'Seksiya bölgüsü yoxdur — cərgə tam 300 m boyunca, texnika dönüşü üçün boşluq yoxdur',
    ),
  ).toBeInTheDocument();
  expect(tiles(scope)).toEqual([]);
  expect(split(scope)).toEqual(['Golden × 100']);
});

test('B-17: a row not planted: 0, the capacity line, every tile a prompt, the no-sort text', async () => {
  open('f2k4', 1, { selection: 'f2' });
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Ağac sayı')).toBe('0 tutum ≈50 ağac'));
  expect(tiles(scope)).toEqual([
    '1-ci blok 60 m · tutum ≈30 ağac boş — əkmə qeyd et',
    '2-ci blok 40 m · tutum ≈20 ağac boş — əkmə qeyd et',
  ]);
  expect(plain(within(scope).getByTestId('row-no-sort').textContent)).toBe(
    'Sort qeyd olunmayıb — yuxarıdakı «Əkmə qeyd et» ilə daxil edilir.',
  );
  expect(within(scope).queryByText('SORT BÖLGÜSÜ')).not.toBeInTheDocument();
});

test('B-18: a short row reaches fewer sections', async () => {
  open('f2k4', 11, { selection: 'f2' });
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Blok sayı')).toBe('1'));
  expect(stat(scope, 'Cərgə uzunluğu')).toBe('60 m');
  expect(tiles(scope)).toEqual(['1-ci blok 60 m · tutum ≈30 ağac boş — əkmə qeyd et']);
  expect(within(scope).getByText('BLOK BÖLGÜSÜ')).toBeInTheDocument();
});

test('D-5: a capacity in thousands is grouped', async () => {
  server.use(
    http.get(`${v1}/parcels/:id/rows/:n`, () =>
      HttpResponse.json({
        data: {
          row: 1,
          lengthCm: 30_000,
          trees: 0,
          approximate: false,
          planted: false,
          capacity: 43_750,
          sections: null,
          split: [],
          losses: [],
        },
      }),
    ),
  );
  open('f1k2', 1);
  const scope = await card();
  await waitFor(() => expect(stat(scope, 'Ağac sayı')).toBe('0 tutum ≈43 750 ağac'));
});

test('B-19: the section grid: two sections two columns, three or more auto-fit', async () => {
  const section = (index: number) => ({
    index,
    lengthCm: 10_000,
    trees: 0,
    approximate: false,
    capacity: 30,
    varieties: [],
  });
  const body = (count: number) => ({
    row: 1,
    lengthCm: 30_000,
    trees: 0,
    approximate: false,
    planted: false,
    capacity: 90,
    sections: Array.from({ length: count }, (_, index) => section(index + 1)),
    split: [],
    losses: [],
  });
  server.use(http.get(`${v1}/parcels/:id/rows/:n`, () => HttpResponse.json({ data: body(3) })));
  open('f1k1', 1);
  const grid = await screen.findByTestId('row-sections');
  expect(grid.style.getPropertyValue('--cols')).toBe('repeat(auto-fit,minmax(200px,1fr))');
  expect(within(grid).getAllByTestId('row-section')).toHaveLength(3);
  server.use(http.get(`${v1}/parcels/:id/rows/:n`, () => HttpResponse.json({ data: body(2) })));
  open('f1k1', 2);
  await waitFor(() =>
    expect(screen.getAllByTestId('row-sections').at(-1)?.style.getPropertyValue('--cols')).toBe(
      'repeat(2,1fr)',
    ),
  );
});

test('B-20: the tile prompt opens «Yeni əkmə» on that section, this row only (Q124 a)', async () => {
  const { user } = open('f4k3', 3, { login: 'sezon@shoomla.az', selection: 'f4' });
  const scope = await card();
  await user.click(await within(scope).findByRole('button', { name: 'boş — əkmə qeyd et' }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await waitFor(() =>
    expect(within(drawer).getByLabelText(d('scope'))).toHaveDisplayValue(/^2-ci seksiya/),
  );
  expect(within(drawer).getAllByLabelText(d('fromRow'))[0]).toHaveValue('3');
  expect(within(drawer).getAllByLabelText(d('toRow'))[0]).toHaveValue('3');
});

test('I-17 / Q125 a: a view role reads «boş» as text, no button', async () => {
  open('f4k3', 1, { login: 'sezonbaxis@shoomla.az', selection: 'f4' });
  const scope = await card();
  await waitFor(() => expect(tiles(scope)[1]).toBe('2-ci seksiya 40 m · tutum ≈13 ağac boş'));
  // Only the «i» of the title (LT land LTL-5) is a button here.
  expect(
    within(scope)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label')),
  ).toEqual([t('common.explain')]);
});

test('I-17: «Bütün bağlar» as a writer reads the card, no button', async () => {
  open('f4k3', 1, { login: 'teskilat@shoomla.az', selection: 'all' });
  const scope = await card();
  await waitFor(() => expect(tiles(scope)).toHaveLength(2));
  // Only the «i» of the title (LT land LTL-5) is a button here.
  expect(
    within(scope)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label')),
  ).toEqual([t('common.explain')]);
});

test('I-3 / B-21: the breadcrumb ends «Cərgə N»; the kvartal label closes the card', async () => {
  const { user, router } = open('f1k1', 4);
  await card();
  const crumbs = screen.getByRole('navigation', { name: t('land.detail.breadcrumb') });
  const current = within(crumbs).getByText('Cərgə 4');
  expect(current.closest('li')).toHaveAttribute('aria-current', 'page');
  await user.click(within(crumbs).getByRole('link', { name: '1-ci kvartal' }));
  await waitFor(() => expect(router.state.location.search).toBe(''));
  expect(screen.queryByTestId('row-card')).not.toBeInTheDocument();
  expect(within(crumbs).queryByText('Cərgə 4')).not.toBeInTheDocument();
});

test('B-22 / B-23: another row switches the card; Back closes it, the kvartal stays', async () => {
  const { user, router } = open('f1k1', null);
  const rows = await screen.findAllByTestId('row-line');
  expect(screen.queryByTestId('row-card')).not.toBeInTheDocument();
  await user.click(rows[1]!);
  expect(within(await card()).getByRole('heading', { name: 'Cərgə 2' })).toBeInTheDocument();
  await user.click(rows[9]!);
  await waitFor(async () =>
    expect(within(await card()).getByRole('heading', { name: 'Cərgə 10' })).toBeInTheDocument(),
  );
  await router.navigate(-1);
  await router.navigate(-1);
  await waitFor(() => expect(screen.queryByTestId('row-card')).not.toBeInTheDocument());
  expect(screen.getAllByTestId('row-line')).toHaveLength(84);
});

test('B-24: a row out of range or not a number shows no card and asks nothing', async () => {
  const asked: string[] = [];
  server.events.on('request:start', ({ request }) => {
    if (/\/rows\/\w+/.test(request.url)) asked.push(request.url);
  });
  open('f1k1', 999);
  await screen.findAllByTestId('row-line');
  expect(screen.queryByTestId('row-card')).not.toBeInTheDocument();
  open('f1k1', 'abc');
  await waitFor(() => expect(screen.getAllByTestId('row-line').length).toBeGreaterThan(0));
  expect(screen.queryByTestId('row-card')).not.toBeInTheDocument();
  expect(asked).toEqual([]);
  server.events.removeAllListeners();
});

test('B-25: the read fails: an error with retry inside the card', async () => {
  server.use(
    http.get(`${v1}/parcels/:id/rows/:n`, () =>
      HttpResponse.json({ code: 'UNAVAILABLE', message: 'down' }, { status: 503 }),
    ),
  );
  open('f1k1', 1);
  const scope = await card();
  expect(
    await within(scope).findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
});
