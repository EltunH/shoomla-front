import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

// S3 B9a (audit M-01, AN-87, owner Q42 a): the Anbar «Sahədə işlək» group (inventory
// docs/inventory/drafts/materials-field-group.md, map wiki/prototype/Materials Stock Logic.md §1, §8, §10). Mock seed,
// Quba Bağı: field material of the structure wizard on «Alma · 1-ci kvartal» (Məftil, Tros, Gripler, Anker …) and the
// plantings of the kvartals as tree rows.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');

function asSahib() {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
}
async function openStock() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  return view;
}
const fieldGroup = () =>
  within(
    screen
      .getByRole('heading', { name: t('materials.stock.states.IN_FIELD.label') })
      .closest('section')!,
  );

test('I-1, I-11: the field records count on the card and in the inventory category', async () => {
  asSahib();
  const field = await materialsApi.field('f1');
  const records = field.reduce((sum, row) => sum + row.records, 0);
  const own = db.fieldMaterials.filter((item) => item.parcelId.startsWith('f1')).length;
  expect(records).toBeGreaterThan(own);
  expect(field.some((row) => row.name.startsWith('Ağac'))).toBe(true);
  const summary = await materialsApi.summary('f1');
  expect(summary.states.IN_FIELD).toBe(records);
  const inventory = summary.categories.find((item) => item.category === 'INVENTORY')!;
  expect(inventory.states.IN_FIELD).toBe(records);
  expect(inventory.count).toBe(inventory.states.IN_STOCK + inventory.states.UNUSABLE + records);
  expect(summary.categories.find((item) => item.category === 'AGROCHEMICAL')!.states.IN_FIELD).toBe(
    0,
  );
});

test('I-6, I-7: a field row names its place «{product} · {n}-ci kvartal[ · cərgə a–b]»; a planting is a tree row', async () => {
  asSahib();
  db.fieldMaterials.find((item) => item.id === 'fm-2')!.toRow = 40;
  const field = await materialsApi.field('f1');
  expect(field.find((row) => row.name === 'Məftil')).toMatchObject({
    unit: 'metr',
    quantityMilli: 8_400_000,
    places: [
      expect.objectContaining({
        location: 'Alma · 1-ci kvartal',
        unitPrice: null,
        quantityMilli: 8_400_000,
      }),
    ],
  });
  expect(field.find((row) => row.name === 'Tros')!.places).toMatchObject([
    { location: 'Alma · 1-ci kvartal · cərgə 1–40', unitPrice: 200, quantityMilli: 1_200_000 },
  ]);
  const tree = field.find((row) => row.name === 'Ağac (Alma) — Golden');
  expect(tree).toMatchObject({ unit: 'ədəd' });
  expect(tree!.quantityMilli).toBeGreaterThan(0);
  expect(tree!.places.every((place) => place.unitPrice === null)).toBe(true);
});

test('I-4, I-5, I-8, I-9: the group comes first; rows merge by name; no Transfer / Sayım on field rows', async () => {
  const { user } = await openStock();
  const headings = screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent);
  expect(headings.indexOf(t('materials.stock.states.IN_FIELD.label'))).toBeLessThan(
    headings.indexOf(t('materials.stock.states.IN_STOCK.label')),
  );
  const group = fieldGroup();
  const row = group.getByRole('button', { name: /^Məftil/ });
  expect(plain(row.parentElement!.textContent)).toContain('8 400 metr');
  await user.click(row);
  expect(plain(row.parentElement!.textContent)).toContain(
    t('materials.stock.places', { count: 1 }),
  );
  const line = group.getAllByText('Alma · 1-ci kvartal')[0]!.parentElement!;
  expect(plain(line.textContent)).toContain('8 400 metr');
  expect(group.queryByRole('button', { name: t('materials.stock.count') })).toBeNull();
  expect(group.queryByRole('button', { name: t('materials.stock.transfer') })).toBeNull();
});

test('I-2, I-3, I-10: the card filters to the group; Gübrə-dərman hides it; the search reads it', async () => {
  const { user } = await openStock();
  await user.click(
    screen.getByRole('button', { name: new RegExp(t('materials.stock.states.IN_FIELD.label')) }),
  );
  expect(
    screen.queryByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') }),
  ).toBeNull();
  expect(fieldGroup().getByRole('button', { name: /^Məftil/ })).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: new RegExp(t('materials.stock.states.IN_FIELD.label')) }),
  );
  // The Anbar search by its name: the header box was a disabled `searchbox` until AU5 and took this typing unseen.
  await user.type(
    screen.getByRole('textbox', { name: t('materials.stock.searchLabel') }),
    'Məftil',
  );
  expect(fieldGroup().getByRole('button', { name: /^Məftil/ })).toBeVisible();
});

// ---- gate round 1 ----

test('G-1: a planting on a section is its own place «… · {n}-ci seksiya» (P:7510)', async () => {
  asSahib();
  const golden = (await materialsApi.field('f2')).find(
    (row) => row.name === 'Ağac (Alma) — Golden',
  )!;
  expect(golden.places.map((place) => place.location)).toEqual([
    'Alma · 1-ci kvartal · 1-ci seksiya',
    'Alma · 1-ci kvartal · 2-ci seksiya',
  ]);
});

test('G-2, G-3: a field record at 0 stays and counts; the backend merges places and sums them', async () => {
  asSahib();
  db.fieldMaterials.find((item) => item.id === 'fm-4')!.quantityMilli = 0;
  const anker = (await materialsApi.field('f1')).find((row) => row.name === 'Anker')!;
  expect(anker.places).toMatchObject([{ quantityMilli: 0 }]);
  expect(anker.quantityMilli).toBe(0);
  const summary = await materialsApi.summary('f1');
  expect(summary.states.IN_FIELD).toBe(
    db.fieldMaterials.filter((item) => item.parcelId.startsWith('f1')).length +
      (await materialsApi.field('f1'))
        .filter((row) => row.name.startsWith('Ağac'))
        .reduce((sum, row) => sum + row.records, 0),
  );
});

test('G-6: a record with its own row range names it even over the whole kvartal (P:13156-13168)', async () => {
  asSahib();
  const tros = db.fieldMaterials.find((item) => item.id === 'fm-2')!;
  tros.rowsExplicit = true;
  const row = (await materialsApi.field('f1')).find((item) => item.name === 'Tros')!;
  expect(row.places[0]!.location).toBe('Alma · 1-ci kvartal · cərgə 1–84');
});

test('G-8: the English place count is singular for one', () => {
  expect(i18n.t('materials.stock.places', { count: 1, lng: 'en' })).toBe('1 place');
  expect(i18n.t('materials.stock.places', { count: 3, lng: 'en' })).toBe('3 places');
});

test('G-7: a planting write refreshes the field rows (P:7508-7511)', async () => {
  const { QueryClient } = await import('@tanstack/react-query');
  const spy = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await user.click(await within(panel).findByRole('button', { name: /Kvartal: 3/ }));
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.season.parcels.reset') }),
  );
  await waitFor(() =>
    expect(
      spy.mock.calls.some(
        (call) => JSON.stringify(call[0]?.queryKey) === JSON.stringify(['materials']),
      ),
    ).toBe(true),
  );
});

// ---- gate round 2 ----

test('R2 G-11: each field record is its own place line (owner Q40 a «one row per batch»), the backend sums the row', async () => {
  asSahib();
  db.fieldMaterials.push({
    ...structuredClone(db.fieldMaterials.find((item) => item.id === 'fm-1')!),
    id: 'fm-x',
    quantityMilli: 100_000,
  });
  const row = (await materialsApi.field('f1')).find((item) => item.name === 'Məftil')!;
  expect(row.places.map((place) => place.quantityMilli)).toEqual([8_400_000, 100_000]);
  expect(row.quantityMilli).toBe(8_500_000);
});

test('R2 G-6: a norm line over two row groups is one record without rows; typed custom rows always name them', async () => {
  const { trellisPreview } = await import('@/mocks/parcelPreview');
  const groups = [
    { rowCount: 20, lengthCm: 10_000, treesPerRow: null },
    { rowCount: 10, lengthCm: 10_000, treesPerRow: null },
  ];
  const { records } = trellisPreview(
    {
      wireRows: 2,
      cablesPerRow: 1,
      lines: [],
      custom: [{ name: 'GateB', unit: 'PIECE', perRowMilli: 1_000, rows: '1-30', intervals: null }],
    } as never,
    groups,
    null,
  );
  const plain = records.filter((record) => !record.rowsExplicit);
  const names = plain.map((record) => record.name);
  expect(new Set(names).size).toBe(names.length);
  expect(plain.every((record) => record.fromRow === 1 && record.toRow === 30)).toBe(true);
  expect(records.find((record) => record.name === 'GateB')).toMatchObject({
    rowsExplicit: true,
    fromRow: 1,
    toRow: 30,
  });
});

test('R2 G-6: the seed has a record that names its rows (DoD 5)', async () => {
  asSahib();
  const gripler = (await materialsApi.field('f1')).find((item) => item.name === 'Gripler')!;
  expect(gripler.places[0]!.location).toBe('Alma · 1-ci kvartal · cərgə 1–85');
});
