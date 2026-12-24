import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { createSessionBridge } from '@/features/auth';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

// S3 B4 (audit M-07, M-08): two unpriced counts and the Yararsız lines (inventory
// docs/inventory/drafts/materials-stock-figures.md, map wiki/prototype/Materials Stock Logic.md §7, §9, §10).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00a0/g, ' ');

async function openStock() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  return view;
}
const groupOf = (state: 'IN_STOCK' | 'UNUSABLE') =>
  within(
    screen
      .getByRole('heading', { name: t(`materials.stock.states.${state}.label`) })
      .closest('section')!,
  );

test('I-1 .. I-3: the strip counts unpriced batches in stock, the banner adds the unpriced field rows (AN-172)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const summary = await materialsApi.summary('f1');
  const field = db.fieldMaterials.filter(
    (item) => item.quantityMilli > 0 && !item.unitPrice && item.parcelId.startsWith('f1'),
  ).length;
  expect(field).toBeGreaterThan(0);
  expect(summary.pricelessCount).toBe((summary.unpricedBatchCount ?? 0) + field);
  await openStock();
  expect(
    screen.getByText(t('materials.stock.unpricedBanner', { count: summary.pricelessCount ?? 0 })),
  ).toBeVisible();
});

test('I-4, I-5, I-7: Yararsız lines name their place and show the unit price; a Ziyan line «Ziyan — … · anbar», price «—»; no merge (Q40 a)', async () => {
  const seed = db.disposals.find((item) => item.id === 'dsp-1')!;
  db.disposals.push(
    // Two moves with the same place and price: the prototype merges them (P:10281-10308), the app does not (Q40 a).
    {
      ...seed,
      id: 'dsp-m1',
      reason: 'Sınıb',
      quantityMilli: 2_000,
      unitPrice: 700,
      origin: 'MOVE',
    },
    {
      ...seed,
      id: 'dsp-m2',
      reason: 'Sınıb',
      quantityMilli: 3_000,
      unitPrice: 700,
      origin: 'MOVE',
    },
    {
      ...seed,
      id: 'dsp-wo-x',
      reason: 'Avtokar dasiyarken qirildi',
      businessDate: '2026-08-04',
      quantityMilli: 50_000,
      origin: 'WRITE_OFF',
      parcelName: null,
      unitPrice: null,
    },
  );
  const { user } = await openStock();
  const unusable = groupOf('UNUSABLE');
  await user.click(unusable.getByRole('button', { name: /Parsinka \(stolba\)/ }));
  const line = (label: string) => plain(unusable.getByText(label).parentElement?.textContent);
  // Gate G-2: one row per line as the backend returns it (owner Q40 a): no frontend merge or sum.
  expect(unusable.getAllByText('Sınıb')).toHaveLength(2);
  expect(plain(unusable.getAllByText('Sınıb')[0]!.parentElement?.textContent)).toBe(
    // BW8h1: the unit is the unit row's short, «əd» for a piece.
    `Sınıb${plain(formatMoney(700))}/əd2 əd`,
  );
  expect(line('Yolda qırıldı')).toContain('—');
  expect(line('Ziyan — Avtokar dasiyarken qirildi · 04.08.2026 · anbar')).toContain('—');
});

test('I-6: a Ziyan line from a kvartal names «sahə: {kvartal}»', async () => {
  const seed = db.disposals.find((item) => item.id === 'dsp-1')!;
  db.disposals.push({
    ...seed,
    id: 'dsp-wo-y',
    reason: 'Desildi turba',
    businessDate: '2026-08-03',
    quantityMilli: 10_000,
    origin: 'WRITE_OFF',
    parcelName: 'Alma bağı · 1-ci kvartal',
    unitPrice: null,
  });
  const { user } = await openStock();
  const unusable = groupOf('UNUSABLE');
  await user.click(unusable.getByRole('button', { name: /Parsinka \(stolba\)/ }));
  expect(
    unusable.getByText('Ziyan — Desildi turba · 03.08.2026 · sahə: Alma bağı · 1-ci kvartal'),
  ).toBeVisible();
});

test('G-4: a role without money gets neither the banner count nor the line unit price', async () => {
  signInAs('operator@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const seed = db.disposals.find((item) => item.id === 'dsp-1')!;
  const farmId = seed.farmId;
  // A priced line in the operator's farm (gate round 2 G-8: the seed line is unpriced for every role).
  db.disposals.push({ ...seed, id: 'dsp-priced', unitPrice: 700 });
  const summary = await materialsApi.summary(farmId);
  expect(summary.pricelessCount ?? null).toBeNull();
  const lines = await materialsApi.disposals(farmId);
  // Left out, not null (openapi `StockDisposalResponseDTO`, the money mask).
  const priced = lines.find((item) => item.id === 'dsp-priced');
  expect(priced).toBeDefined();
  expect(priced?.unitPrice).toBeUndefined();
});

// C1 (2026-12): the backend's order (disposal.repo.ts), not the prototype's.
test('G-5: Yararsız lines run newest first', async () => {
  const seed = db.disposals.find((item) => item.id === 'dsp-1')!;
  db.disposals.push({ ...seed, id: 'dsp-late', reason: 'Gec', businessDate: '2026-09-01' });
  const { user } = await openStock();
  const unusable = groupOf('UNUSABLE');
  await user.click(unusable.getByRole('button', { name: /Parsinka \(stolba\)/ }));
  const first = unusable.getByText('Yolda qırıldı');
  const late = unusable.getByText('Gec');
  expect(late.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
