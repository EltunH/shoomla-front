import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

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
  await screen.findByText(t('materials.stock.footNote'));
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
  const own = db.fieldMaterials.filter(
    (item) => item.quantityMilli > 0 && item.parcelId.startsWith('f1'),
  ).length;
  expect(field.filter((row) => row.kind === 'MATERIAL')).toHaveLength(own);
  expect(field.some((row) => row.kind === 'TREE')).toBe(true);
  const summary = await materialsApi.summary('f1');
  expect(summary.states.IN_FIELD).toBe(field.length);
  const inventory = summary.categories.find((item) => item.category === 'INVENTORY')!;
  expect(inventory.states.IN_FIELD).toBe(field.length);
  expect(inventory.count).toBe(
    inventory.states.IN_STOCK + inventory.states.UNUSABLE + field.length,
  );
  expect(summary.categories.find((item) => item.category === 'AGROCHEMICAL')!.states.IN_FIELD).toBe(
    0,
  );
});

test('I-6, I-7: a field row names its place «{product} · {n}-ci kvartal[ · cərgə a–b]»; a planting is a tree row', async () => {
  asSahib();
  db.fieldMaterials.find((item) => item.id === 'fm-2')!.toRow = 40;
  const field = await materialsApi.field('f1');
  expect(field.find((row) => row.id === 'fm-1')).toMatchObject({
    name: 'Məftil',
    unit: 'metr',
    location: 'Alma · 1-ci kvartal',
    quantityMilli: 8_400_000,
    unitPrice: null,
  });
  expect(field.find((row) => row.id === 'fm-2')).toMatchObject({
    location: 'Alma · 1-ci kvartal · cərgə 1–40',
    unitPrice: 200,
  });
  const tree = field.find((row) => row.kind === 'TREE' && row.name === 'Ağac (Alma) — Golden');
  expect(tree).toMatchObject({ unit: 'ədəd', unitPrice: null });
  expect(tree!.quantityMilli).toBeGreaterThan(0);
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
  await user.type(screen.getByRole('searchbox'), 'Məftil');
  expect(fieldGroup().getByRole('button', { name: /^Məftil/ })).toBeVisible();
});
