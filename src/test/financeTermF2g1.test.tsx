import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2g1 (inventory docs/inventory/drafts/finance-term-maya-f2g1.md, owner Q128 / Q137 a / Q147 b / Q149 a / Q158 a /
// Q159 a): the Maya card, the kvartal table, the row notes and the attention list name the orchard's own term with no
// case ending. Screen texts take the selected orchard's term (the base term under «Bütün bağlar»); a row's own texts
// take the row's orchard (`farmId`, AN-192). Seed: Quba f1 base «Kvartal»; Şamaxı f2 «Parsel» (one Maya row «Üzüm bağı
// · Kvartal 1» with a cost and no harvest); sezon@ «Böyük Bağ» f5 «Parsel», no Maya data. Server names stay (AN-193).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

const ROW_HINT = (term: string) =>
  `Sort sətrinə basanda aşağıdakı xərc-izahat həmin ${term} + sort üzrə süzülür.`;
const NO_HARVEST_NOTE = (term: string) =>
  `Xərc yığılır — bu ${term} üzrə hələ yığım faktı yoxdur; maya yığımdan sonra çıxır.`;
const MAYA_HINT = (term: string) =>
  `Maya = sezon xərcləri ÷ yığım çəkisi. Sort-hədəfli xərc öz sortuna; ortaq bağ xərci ${term} arasında hektar payı ilə, ${term} daxilində sortlara yığım çəkisi ilə bölünür; sərmayə girmir.`;
/** Server-made names («Üzüm bağı · Kvartal 1») keep the literal word (owner Q148 a, AN-193). */
const withoutServerNames = (text: string) => text.replace(/\S+ bağı · Kvartal \d+/g, '');

type Over = Record<string, unknown>;
const parcel = (over: Over = {}) => ({
  parcelId: 'f1k1',
  farmId: 'f1',
  name: 'Alma bağı · Kvartal 1',
  productName: 'Alma',
  varietiesText: 'Fuji',
  harvestGram: 1_000_000,
  cost: 37_105,
  costMinE4: 3_711,
  costMaxE4: 3_711,
  unassignedHarvestGram: 0,
  forecast: null,
  varieties: [
    {
      id: 'v-fuji',
      name: 'Fuji',
      harvestGram: 1_000_000,
      direct: 7_105,
      share: 30_000,
      total: 37_105,
      costPerKgE4: 3_711,
    },
  ],
  ...over,
});
/** A kvartal with a cost and no sort rows (`poolOnly`, P:12180). */
const poolOnly = (over: Over = {}) =>
  parcel({
    varietiesText: '',
    harvestGram: 0,
    cost: 5_000,
    costMinE4: null,
    costMaxE4: null,
    varieties: [],
    ...over,
  });
const young = {
  cost: 30_000,
  parcels: [
    { name: 'Alma bağı · Kvartal 9', cost: 10_000, productiveYear: 2029, harvestGram: 5_000 },
    { name: 'Alma bağı · Kvartal 8', cost: 20_000, productiveYear: 2030, harvestGram: 0 },
  ],
};
const overview = (parcels: ReturnType<typeof parcel>[], attention: Over = {}) => ({
  seasonCount: 1,
  archive: [],
  attention: { denominator: null, young: null, noHarvest: null, ...attention },
  unpriced: null,
  forecastSales: [],
  fruits: [],
  parcels,
  unallocated: [],
});
const answerWith = (body: ReturnType<typeof overview>) =>
  server.use(
    http.get(`${env.apiBaseUrl}/v1/finance/maya/overview`, () => HttpResponse.json({ data: body })),
  );

async function openMaya(selection: string, user = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(user);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const card = (await screen.findByRole('heading', { name: t('finance.maya.title') })).closest(
    'section',
  )!;
  return { ...view, card, scope: within(card) };
}
const hintOf = (card: HTMLElement) =>
  plain(
    within(card).getByText(
      /· sətrə bas, sort-sort açılışı gör$|· click a row for the variety split$/,
    ).textContent,
  );

test('Quba (base): title, count, head, Maya head title and the opened row hint read «kvartal»', async () => {
  answerWith(overview([parcel(), poolOnly({ parcelId: 'f1k2', name: 'Alma bağı · Kvartal 2' })]));
  const { user, card, scope } = await openMaya('f1');
  expect(await scope.findByText('Kvartal üzrə')).toBeVisible();
  expect(hintOf(card)).toBe('— 2 kvartal · sətrə bas, sort-sort açılışı gör');
  expect(scope.getByRole('button', { name: 'Kvartal ▲' })).toBeVisible();
  expect(scope.getByTitle(MAYA_HINT('kvartal'))).toBeVisible();
  await user.click(scope.getByRole('button', { name: 'Alma bağı · Kvartal 1' }));
  expect(scope.getByText(ROW_HINT('kvartal'))).toBeVisible();
  await user.click(scope.getByRole('button', { name: 'Alma bağı · Kvartal 2' }));
  expect(scope.getByText(NO_HARVEST_NOTE('kvartal'))).toBeVisible();
});

test('Şamaxı (seed, «Parsel»): every card text names «parsel», no «kvartal» outside the server names', async () => {
  const { user, card, scope } = await openMaya('f2');
  expect(await scope.findByText('Parsel üzrə')).toBeVisible();
  expect(hintOf(card)).toBe('— 1 parsel · sətrə bas, sort-sort açılışı gör');
  expect(scope.getByRole('button', { name: 'Parsel ▲' })).toBeVisible();
  expect(scope.getByTitle(MAYA_HINT('parsel'))).toBeVisible();
  await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 1' }));
  expect(scope.getByText(NO_HARVEST_NOTE('parsel'))).toBeVisible();
  await user.click(scope.getByRole('button', { name: /diqqət tələb edən \d+ məqam/ }));
  const item = scope.getByRole('button', { name: /^Yığımsız parsel: 1 · / });
  expect(plain(item.textContent)).toMatch(
    /^Yığımsız parsel: 1 · \d[\d ]* ₼ ortaq xərc payıƏtraflı/,
  );
  await user.click(item);
  expect(
    scope.getByText(
      /^Yığımsız parsel üzrə \d[\d\s]* ₼ ortaq xərc payı var \(Üzüm bağı · Kvartal 1\) — hektar payı ilə ora düşür, heç bir sort mayasına girmir\. Sezon yığımsız bağlanarsa Ziyana keçir\.$/,
    ),
  ).toBeVisible();
  expect(withoutServerNames(card.textContent)).not.toMatch(/kvartal/i);
});

test('Şamaxı with young items and 21 rows: young texts, the more button and the row hint with «parsel»', async () => {
  const rows = Array.from({ length: 21 }, (_, index) =>
    parcel({
      parcelId: `f2-r${index + 1}`,
      farmId: 'f2',
      name: `Üzüm bağı · Kvartal ${index + 1}`,
    }),
  );
  answerWith(overview(rows, { young }));
  const { user, card, scope } = await openMaya('f2');
  expect(await scope.findByText('Parsel üzrə')).toBeVisible();
  expect(hintOf(card)).toBe('— 21 parsel · sətrə bas, sort-sort açılışı gör');
  expect(scope.getByRole('button', { name: 'Daha 1 parsel göstər (1 qalıb)' })).toBeVisible();
  await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 1' }));
  expect(scope.getByText(ROW_HINT('parsel'))).toBeVisible();
  await user.click(scope.getByRole('button', { name: /diqqət tələb edən 1 məqam/ }));
  const item = scope.getByRole('button', {
    name: /^Cavan parsel: 2 · 300\s₼ sərmayə \(sort mayasına girmir\)/,
  });
  await user.click(item);
  expect(
    scope.getByText(
      /^Cavan parsel — SƏRMAYƏ \(bu sezon 300 ₼, sort mayasına girmir\): .+\. Diqqət: Alma bağı · Kvartal 9 — 5 kq yığım var — parsel məhsuldardırsa Əkmələr → Sezonlar-da ili düzəldin\.$/,
    ),
  ).toBeVisible();
});

test('a page of 20 + 18 rows under «Bütün bağlar»: «Daha 18 kvartal göstər (18 qalıb)» (base term)', async () => {
  const rows = Array.from({ length: 38 }, (_, index) =>
    parcel({
      parcelId: `r${index + 1}`,
      farmId: index % 2 ? 'f2' : 'f1',
      name: `Alma bağı · Kvartal ${index + 1}`,
    }),
  );
  answerWith(overview(rows));
  const { scope } = await openMaya(ALL_FARMS);
  expect(
    await scope.findByRole('button', { name: 'Daha 18 kvartal göstər (18 qalıb)' }),
  ).toBeVisible();
});

test('sezon@ «Böyük Bağ» (f5 «Parsel», no Maya data): the empty text names «parsel»', async () => {
  await openMaya('f5', 'sezon@shoomla.az');
  expect(
    await screen.findByText(
      'Hələ sezon daxilində parsel üzrə xərc və ya yığım faktı yoxdur. Axın: Məsrəf qeydində parsel bölgüsü → Sahə işlərində «Məhsul yığımı» tamamlananda sort bölgüsü → maya burada avtomatik çıxır.',
    ),
  ).toBeVisible();
});

test('free text «Sahə Lotu» on Quba: the typed words, lower case inside a sentence', async () => {
  const before = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  onTestFinished(() => {
    FARM_SETTINGS.f1!.terminologyL2 = before;
  });
  answerWith(
    overview([parcel()], {
      young,
      noHarvest: { amount: 5_000, parcels: ['Alma bağı · Kvartal 2'] },
    }),
  );
  const { user, card, scope } = await openMaya('f1');
  expect(await scope.findByText('Sahə Lotu üzrə')).toBeVisible();
  expect(hintOf(card)).toBe('— 1 sahə lotu · sətrə bas, sort-sort açılışı gör');
  await user.click(scope.getByRole('button', { name: /diqqət tələb edən 2 məqam/ }));
  expect(scope.getByRole('button', { name: /^Cavan sahə lotu: 2 · 300\s₼/ })).toBeVisible();
  await user.click(
    scope.getByRole('button', { name: /^Yığımsız sahə lotu: 1 · 50\s₼ ortaq xərc payı/ }),
  );
  expect(scope.getByText(/^Yığımsız sahə lotu üzrə 50 ₼ ortaq xərc payı var/)).toBeVisible();
});

describe('«Bütün bağlar» (owner Q137 a, Q147 b)', () => {
  test('seed (sahib@ over Quba + Şamaxı): screen texts «kvartal», the Şamaxı row note «parsel» (mock farmId)', async () => {
    const { user, card, scope } = await openMaya(ALL_FARMS);
    expect(await scope.findByText('Kvartal üzrə')).toBeVisible();
    expect(hintOf(card)).toMatch(/^— \d+ kvartal · sətrə bas, sort-sort açılışı gör$/);
    expect(scope.getByRole('button', { name: 'Kvartal ▲' })).toBeVisible();
    expect(scope.getByTitle(MAYA_HINT('kvartal'))).toBeVisible();
    await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 1' }));
    expect(await scope.findByText(NO_HARVEST_NOTE('parsel'))).toBeVisible();
  });

  test('rows of two orchards: each opened row names its own orchard term; the attention list the base term', async () => {
    answerWith(
      overview(
        [
          parcel(),
          parcel({ parcelId: 'f2k1', farmId: 'f2', name: 'Üzüm bağı · Kvartal 1' }),
          poolOnly({ parcelId: 'f2k2', farmId: 'f2', name: 'Üzüm bağı · Kvartal 2' }),
        ],
        { young, noHarvest: { amount: 5_000, parcels: ['Üzüm bağı · Kvartal 2'] } },
      ),
    );
    const { user, card, scope } = await openMaya(ALL_FARMS);
    expect(await scope.findByText('Kvartal üzrə')).toBeVisible();
    expect(hintOf(card)).toBe('— 3 kvartal · sətrə bas, sort-sort açılışı gör');
    await user.click(scope.getByRole('button', { name: 'Alma bağı · Kvartal 1' }));
    expect(scope.getByText(ROW_HINT('kvartal'))).toBeVisible();
    await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 1' }));
    expect(await scope.findByText(ROW_HINT('parsel'))).toBeVisible();
    await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 2' }));
    expect(await scope.findByText(NO_HARVEST_NOTE('parsel'))).toBeVisible();
    await user.click(scope.getByRole('button', { name: /diqqət tələb edən 2 məqam/ }));
    expect(scope.getByRole('button', { name: /^Cavan kvartal: 2 · 300\s₼/ })).toBeVisible();
    expect(scope.getByRole('button', { name: /^Yığımsız kvartal: 1 · 50\s₼/ })).toBeVisible();
    expect(card.textContent).not.toContain('{{');
  });
});

test('en locale: Şamaxı names «Parsel» as typed; count 1 and 2 read «Parsel: n» (owner Q149 a)', async () => {
  await i18n.changeLanguage('en');
  try {
    answerWith(
      overview(
        [
          parcel({ parcelId: 'f2k1', farmId: 'f2', name: 'Üzüm bağı · Kvartal 1' }),
          poolOnly({ parcelId: 'f2k2', farmId: 'f2', name: 'Üzüm bağı · Kvartal 2' }),
        ],
        {
          young: { ...young, parcels: young.parcels.slice(0, 1) },
          noHarvest: { amount: 5_000, parcels: ['Üzüm bağı · Kvartal 2'] },
        },
      ),
    );
    const { user, card, scope } = await openMaya('f2');
    expect(await scope.findByText('By Parsel')).toBeVisible();
    expect(hintOf(card)).toBe('— Parsel: 2 · click a row for the variety split');
    expect(scope.getByRole('button', { name: 'Parsel ▲' })).toBeVisible();
    await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 1' }));
    expect(
      scope.getByText(
        'Click a variety row to filter the cost breakdown below to this Parsel + variety.',
      ),
    ).toBeVisible();
    await user.click(scope.getByRole('button', { name: 'Üzüm bağı · Kvartal 2' }));
    expect(
      scope.getByText(
        'Cost is building up — this Parsel has no harvest fact yet; the cost appears after the harvest.',
      ),
    ).toBeVisible();
    await user.click(scope.getByRole('button', { name: /needs? attention/ }));
    expect(scope.getByRole('button', { name: /^Young Parsel: 1 · / })).toBeVisible();
    expect(scope.getByRole('button', { name: /^Parsel without harvest: 1 · / })).toBeVisible();
  } finally {
    await i18n.changeLanguage('az');
  }
});
