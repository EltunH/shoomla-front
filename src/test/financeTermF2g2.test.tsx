import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { explainRecords } from './mayaRecords';
import { mayaHandlers, sharePage } from './mayaFixtures';

// S3 F2g2 (inventory docs/inventory/finance-term-maya-f2g2.md, owner Q128 / Q137 a / Q147 b / Q149 a / Q159 a):
// the Xərc-izahat filters, average strip and empty text name the screen orchard's term (base under «Bütün bağlar»; the
// strip names the picked kvartal's orchard); a record's sub line and the line dialog name the line's own orchard term
// (`farmId`, AN-192). Seed: Quba f1 base «Kvartal»; Şamaxı f2 «Parsel» with no explain record. Server names stay
// (AN-193).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

type Over = Record<string, unknown>;
const parcel = (over: Over = {}) => ({
  parcelId: 'f1k1',
  farmId: 'f1',
  name: 'Alma bağı · Kvartal 1',
  productName: 'Alma',
  varietiesText: 'Fuji',
  harvestGram: 1_000_000,
  cost: 10_000,
  costMinE4: 1_000,
  costMaxE4: 1_000,
  unassignedHarvestGram: 0,
  forecast: null,
  varieties: [
    {
      id: 'v-fuji',
      name: 'Fuji',
      harvestGram: 1_000_000,
      direct: 4_000,
      share: 6_000,
      total: 10_000,
      costPerKgE4: 1_000,
    },
  ],
  ...over,
});
const QUBA = parcel();
const SHAMAKHI = parcel({ parcelId: 'f2k1', farmId: 'f2', name: 'Üzüm bağı · Kvartal 1' });
const overview = (parcels: ReturnType<typeof parcel>[]) => ({
  seasonCount: 1,
  archive: [],
  attention: { denominator: null, young: null, noHarvest: null },
  unpriced: null,
  forecastSales: [],
  fruits: [],
  parcels,
  fruitsMore: false,
  parcelsMore: false,
  unallocated: [],
});

const line = (of: ReturnType<typeof parcel>, type: string, over: Over = {}) => ({
  farmId: of.farmId,
  parcelId: of.parcelId,
  parcelName: of.name,
  varietyId: 'v-a',
  varietyName: 'Sort A',
  type,
  sharePercent: 40,
  amount: 4_000,
  crew: [],
  materialText: null,
  ...over,
});
const record = (docNo: string, lines: ReturnType<typeof line>[]) => ({
  key: docNo,
  eventId: null,
  businessDate: '2026-05-12',
  docNo,
  description: `Qeyd ${docNo}`,
  partyName: null,
  assignedByName: null,
  paidByName: null,
  fullAmount: 10_000,
  amount: lines.reduce((sum, item) => sum + item.amount, 0),
  lines,
});
/** One group of two kvartals of `of`'s orchard and one single line per rule type. */
const recordsOf = (of: ReturnType<typeof parcel>, prefix: string) => [
  record(`${prefix}-G`, [
    line(of, 'SHARED'),
    line({ ...of, parcelId: `${of.parcelId}-b`, name: of.name.replace(/\d+$/, '2') }, 'SHARED', {
      varietyId: 'v-b',
      varietyName: 'Sort B',
    }),
  ]),
  ...(['TARGETED', 'SHARED', 'FARM', 'MATERIAL', 'OVER_NORM', 'FUEL'] as const).map((type) =>
    record(`${prefix}-${type}`, [line(of, type)]),
  ),
];
const explain = (records: ReturnType<typeof record>[], noHarvestCost = 0) => ({
  summary: {
    recordCount: records.length,
    lineCount: records.reduce((sum, item) => sum + item.lines.length, 0),
    amount: 70_000,
    harvestGram: 1_000_000,
    costPerKgE4: noHarvestCost ? 1_000 : null,
    noHarvestCost,
  },
  records,
});
function answerWith(parcels: ReturnType<typeof parcel>[], records: ReturnType<typeof record>[]) {
  server.use(
    ...mayaHandlers(overview(parcels)),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/explain`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      return sharePage(
        explain(records, query.get('varietyId') && !query.get('parcelId') ? 5_000 : 0),
      );
    }),
    http.get(`${env.apiBaseUrl}/v1/finance/maya/categories`, () => HttpResponse.json({ data: [] })),
  );
}

async function openExplain(selection: string) {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const card = (
    await screen.findByRole('heading', { name: t('finance.maya.explain.title') })
  ).closest('section')!;
  const scope = within(card);
  await scope.findByText(t('finance.maya.explain.sum'));
  return { ...view, card, scope };
}
const optionTexts = (select: HTMLElement) =>
  within(select)
    .getAllByRole('option')
    .map((option) => plain(option.textContent));
/** The average label's level part (`levelParcel` / `levelFarm`). */
const levelOf = (card: HTMLElement) =>
  plain(
    within(card).getByText(t('finance.maya.explain.average')).querySelector('span')?.textContent,
  );
/** Opens one record's line dialog and gives its «key → value» rows. */
async function dialogRows(user: ReturnType<typeof renderApp>['user'], docNo: string) {
  await user.click(screen.getByRole('button', { name: new RegExp(`${docNo}(?![A-Z_])`) }));
  const dialog = await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) });
  const rows = [...dialog.querySelectorAll('.justify-between')]
    .map((row) => [...row.querySelectorAll('span')].map((cell) => plain(cell.textContent)))
    .filter((cells) => cells.length === 2);
  await user.keyboard('{Escape}');
  return rows;
}
const rule = (rows: string[][]) =>
  rows.find(([key]) => key === t('finance.maya.explain.line.rule'))?.[1];
const withoutServerNames = (text: string) => text.replace(/\S+ bağı · Kvartal \d+/g, '');

test('Quba (base): filters, level, group sub line and the line dialog read «kvartal»', async () => {
  answerWith([QUBA], recordsOf(QUBA, 'MS'));
  const { user, card, scope } = await openExplain('f1');
  const parcels = scope.getByRole('combobox', { name: 'Kvartal: hamısı' });
  expect(optionTexts(parcels)[0]).toBe('Kvartal: hamısı');
  expect(
    optionTexts(scope.getByRole('combobox', { name: t('finance.maya.explain.allTypes') })),
  ).toContain('Ortaq (kvartal)');
  expect(levelOf(card)).toBe('— bağ üzrə (Kvartal: hamısı)');
  expect(plain(scope.getByRole('button', { name: /MS-G(?![A-Z_])/ }).textContent)).toContain(
    '2 sorta bölünüb · 2 kvartal · —',
  );
  const rows = await dialogRows(user, 'MS-TARGETED');
  expect(rows).toContainEqual(['Kvartal', 'Alma bağı · Kvartal 1']);
  expect(rule(rows)).toBe(
    'Xərc bu sorta HƏDƏFLİ yazılıb — qeydin bu kvartal üzrə məbləği tam bu sorta gedir.',
  );
  await user.selectOptions(parcels, 'f1k1');
  expect(await scope.findByText('— bu kvartal üzrə')).toBeVisible();
});

test('Şamaxı: every filter, level and rule text names «parsel», no «kvartal» outside the server names', async () => {
  answerWith([SHAMAKHI], recordsOf(SHAMAKHI, 'MS'));
  const { user, card, scope } = await openExplain('f2');
  const parcels = scope.getByRole('combobox', { name: 'Parsel: hamısı' });
  expect(optionTexts(parcels)).toEqual(['Parsel: hamısı', 'Üzüm bağı · Kvartal 1']);
  expect(
    optionTexts(scope.getByRole('combobox', { name: t('finance.maya.explain.allTypes') })),
  ).toContain('Ortaq (parsel)');
  expect(levelOf(card)).toBe('— bağ üzrə (Parsel: hamısı)');
  expect(plain(scope.getByRole('button', { name: /MS-G(?![A-Z_])/ }).textContent)).toContain(
    '2 sorta bölünüb · 2 parsel · —',
  );
  await user.click(scope.getByRole('button', { name: /MS-G(?![A-Z_])/ }));
  expect(scope.getByRole('button', { name: /Üzüm bağı · Kvartal 2 · Sort B/ })).toBeVisible();
  const rules: Record<string, string | undefined> = {};
  for (const type of ['TARGETED', 'SHARED', 'FARM', 'MATERIAL', 'OVER_NORM', 'FUEL']) {
    const rows = await dialogRows(user, `MS-${type}`);
    expect(rows).toContainEqual(['Parsel', 'Üzüm bağı · Kvartal 1']);
    rules[type] = rule(rows);
  }
  expect(rules).toEqual({
    TARGETED: 'Xərc bu sorta HƏDƏFLİ yazılıb — qeydin bu parsel üzrə məbləği tam bu sorta gedir.',
    SHARED:
      'Parsel daxilində ORTAQ xərcdir (sort göstərilməyib) — sortlara yığım çəkisi ilə bölünür; bu sortun payı 40%.',
    FARM: 'Heç bir parsel üzrə yazılmayan ÜMUMİ BAĞ xərcidir — əvvəl parsel arasında, sonra sortlara yığım çəkisi ilə bölünür; bu sorta düşən pay 40%.',
    MATERIAL:
      'İş qeydinin material sərfi (partiya qiyməti ilə) parsel üzrə ortaq xərcdir — sortlara YIĞIM ÇƏKİSİ ilə bölünür; bu sortun payı 40%.',
    OVER_NORM:
      'Doza normadan ARTIQ sərf olunub (iş qeydində səbəb yazılıb). Qaçılmaz itki kimi bu məhsulun mayasına daxildir (IAS 2 «normal itki») — şəffaflıq üçün ayrıca etiketlənir; parsel daxilində sortlara yığım çəkisi ilə bölünür.',
    FUEL: 'Parsel daxilində ORTAQ xərcdir (sort göstərilməyib) — sortlara yığım çəkisi ilə bölünür; bu sortun payı 40%.',
  });
  await user.selectOptions(parcels, 'f2k1');
  expect(await scope.findByText('— bu parsel üzrə')).toBeVisible();
  expect(withoutServerNames(card.textContent)).not.toMatch(/kvartal/i);
});

test('Şamaxı, a variety picked without a kvartal: the no-harvest note «… yığımı olmayan parsel üzrə xərc 50 ₼ …»', async () => {
  answerWith([SHAMAKHI], recordsOf(SHAMAKHI, 'MS'));
  const { user, scope } = await openExplain('f2');
  await user.click(scope.getByRole('combobox', { name: t('finance.maya.explain.allVarieties') }));
  await user.click(await scope.findByRole('option', { name: 'Fuji' }));
  expect(
    await scope.findByText(
      'o cümlədən yığımı olmayan parsel üzrə xərc 50 ₼ — həmin parsel yığım verəndə rəqəm düşəcək',
    ),
  ).toBeVisible();
});

test('Şamaxı seed (no explain record): the empty text «… (yığımı olan parsel üzrə) buraya düşür.»', async () => {
  const { scope } = await openExplain('f2');
  expect(
    await scope.findByText(
      'Seçimə uyğun xərc sətri yoxdur — sezon başlanğıcından sonrakı xərc/sərf qeydləri (yığımı olan parsel üzrə) buraya düşür.',
    ),
  ).toBeVisible();
  expect(scope.getByRole('combobox', { name: 'Parsel: hamısı' })).toBeVisible();
});

test('free text «Sahə Lotu» on Quba: «Sahə Lotu: hamısı», «Sahə Lotu daxilində ORTAQ …», «— bu sahə lotu üzrə»', async () => {
  const before = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  onTestFinished(() => {
    FARM_SETTINGS.f1!.terminologyL2 = before;
  });
  answerWith([QUBA], recordsOf(QUBA, 'MS'));
  const { user, scope } = await openExplain('f1');
  const parcels = await scope.findByRole('combobox', { name: 'Sahə Lotu: hamısı' });
  expect(rule(await dialogRows(user, 'MS-SHARED'))).toMatch(/^Sahə Lotu daxilində ORTAQ xərcdir/);
  await user.selectOptions(parcels, 'f1k1');
  expect(await scope.findByText('— bu sahə lotu üzrə')).toBeVisible();
});

describe('«Bütün bağlar» (owner Q137 a, Q147 b)', () => {
  test('filters and level keep the base term; each record and line dialog names its own orchard', async () => {
    answerWith([QUBA, SHAMAKHI], [...recordsOf(QUBA, 'QB'), ...recordsOf(SHAMAKHI, 'SH')]);
    const { user, card, scope } = await openExplain(ALL_FARMS);
    const parcels = scope.getByRole('combobox', { name: 'Kvartal: hamısı' });
    expect(
      optionTexts(scope.getByRole('combobox', { name: t('finance.maya.explain.allTypes') })),
    ).toContain('Ortaq (kvartal)');
    expect(levelOf(card)).toBe('— bağ üzrə (Kvartal: hamısı)');
    expect(plain(scope.getByRole('button', { name: /QB-G(?![A-Z_])/ }).textContent)).toContain(
      '· 2 kvartal ·',
    );
    expect(
      plain((await scope.findByRole('button', { name: /SH-G(?![A-Z_])/ })).textContent),
    ).toContain('· 2 parsel ·');
    const quba = await dialogRows(user, 'QB-FARM');
    expect(quba).toContainEqual(['Kvartal', 'Alma bağı · Kvartal 1']);
    expect(rule(quba)).toMatch(
      /^Heç bir kvartal üzrə yazılmayan ÜMUMİ BAĞ xərcidir — əvvəl kvartal arasında/,
    );
    const shamakhi = await dialogRows(user, 'SH-FARM');
    expect(shamakhi).toContainEqual(['Parsel', 'Üzüm bağı · Kvartal 1']);
    expect(rule(shamakhi)).toMatch(
      /^Heç bir parsel üzrə yazılmayan ÜMUMİ BAĞ xərcidir — əvvəl parsel arasında/,
    );
    // The strip names the picked kvartal's orchard (BW8j5: one season explained at a time, Şamaxı's picked first).
    await user.selectOptions(
      scope.getByRole('combobox', { name: t('finance.maya.explain.season') }),
      'Şamaxı Bağı · Alma',
    );
    await user.selectOptions(parcels, 'f2k1');
    expect(await scope.findByText('— bu parsel üzrə')).toBeVisible();
    expect(card.textContent).not.toContain('{{');
  });

  test('the mock sends every explain line with its parcel orchard (AN-192)', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const none = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' } as const;
    const { records } = await explainRecords(null, none);
    const lines = records.flatMap((item) => item.lines);
    expect(lines.length).toBeGreaterThan(0);
    for (const item of lines) {
      expect(item.farmId).toBe(db.parcels.find((row) => row.id === item.parcelId)?.farmId);
    }
  });
});

test('en locale: Şamaxı reads «Parsel: all», «Shared (Parsel)», «Parsel: 2» and the rules with «Parsel»', async () => {
  await i18n.changeLanguage('en');
  try {
    answerWith([SHAMAKHI], recordsOf(SHAMAKHI, 'MS'));
    const { user, card, scope } = await openExplain('f2');
    const parcels = scope.getByRole('combobox', { name: 'Parsel: all' });
    expect(
      optionTexts(scope.getByRole('combobox', { name: t('finance.maya.explain.allTypes') })),
    ).toContain('Shared (Parsel)');
    expect(levelOf(card)).toBe('— farm (Parsel: all)');
    expect(plain(scope.getByRole('button', { name: /MS-G(?![A-Z_])/ }).textContent)).toContain(
      '· Parsel: 2 ·',
    );
    const rows = await dialogRows(user, 'MS-SHARED');
    expect(rows).toContainEqual(['Parsel', 'Üzüm bağı · Kvartal 1']);
    expect(rule(rows)).toBe(
      "SHARED cost inside the Parsel (no variety given): split over varieties by harvest weight; this variety's share is 40%.",
    );
    await user.selectOptions(parcels, 'f2k1');
    expect(await scope.findByText('— this Parsel')).toBeVisible();
  } finally {
    await i18n.changeLanguage('az');
  }
});
