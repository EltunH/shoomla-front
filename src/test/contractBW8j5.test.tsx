// Group BW8j, sub-slice BW8j5 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j5», rows J5-1 .. J5-19): the Maya,
// the income summary, the product balance and the forecast on the backend contract (api/openapi.json at cdf4568). Every
// season-scoped read sends `seasonId`, one read per open season (owner Q565 re-decided a): `GET /v1/finance/maya`,
// `/income-summary`, `/product-balance`, `/maya/forecast`; the Maya overview and the farm totals stay a pending read
// whose 404 shows «—» (BR-64). Xərc-izahat keeps its type / search / category filters and sends them (owner Q566
// re-decided b, pending BR-64), its shares grouped by record in the browser with no sums. The forecast saves
// `{farmId, seasonId, parcelId, expectedGram, expectedPrice}`; its preview stays pending (BR-08).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useMayaSeasonViewStore } from '@/features/finance';
import { contractDrift } from '@/mocks/contractDrift';
import { issueSession } from '@/mocks/session';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatKg, formatManat, formatMoney, formatPerKg } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const driftOf = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key);
function expectPending(note: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(note);
}
const missing = () =>
  HttpResponse.json(
    { error: { code: 'NOT_FOUND', message: 'NOT_FOUND', requestId: 'r' } },
    { status: 404 },
  );

type Call = { url: URL; body: unknown };
/** Every request of this method and path from now to the end of the test (url and JSON body). */
function sent(method: string, path: RegExp) {
  const seen: Call[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    const call: Call = { url, body: null };
    seen.push(call);
    if (method !== 'GET')
      void request
        .clone()
        .json()
        .then((body: unknown) => {
          call.body = body;
        });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
/** The `data` of every mocked answer of this path, by the request's `seasonId`. */
function answers(path: RegExp) {
  const seen = new Map<string, Record<string, unknown>>();
  const on = ({ request, response }: { request: Request; response: Response }) => {
    const url = new URL(request.url);
    if (request.method !== 'GET' || !path.test(url.pathname)) return;
    void response
      .clone()
      .json()
      .then((json: { data?: Record<string, unknown> }) => {
        if (json.data) seen.set(url.searchParams.get('seasonId') ?? '', json.data);
      });
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);
const seasonIds = (calls: Call[]) => [
  ...new Set(calls.map((call) => call.url.searchParams.get('seasonId'))),
];

function openTab(tab: string, email = 'sahib@shoomla.az') {
  signInAs(email);
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}
const openMaya = async (email?: string) => {
  const view = openTab('cost-price', email);
  await screen.findByText(t('finance.maya.title'));
  return view;
};
/** Kvartal 1 of Quba Bağı as the Maya names it. */
const K1 = 'Alma bağı · Kvartal 1';
const fruitRow = (product: string) =>
  screen.findByRole('button', { name: new RegExp(`^${product}.*sort`) });

/** A `MayaResponseDTO` of the Quba Bağı «Alma» season with two varieties. */
const ALMA = {
  season: {
    id: 'sz-f1-alma',
    productId: 'prd-f1-alma',
    startOn: '2026-01-01',
    endOn: null,
    status: 'OPEN',
  },
  lines: [
    {
      parcelId: 'f1k1',
      varietyId: 'var-f1-golden',
      young: false,
      harvestGram: 3_000_000,
      directAmount: 40_000,
      sharedAmount: 20_000,
      carriedAmount: 0,
      totalAmount: 60_000,
      costPerKgE4: 2000,
      unpriced: false,
    },
    {
      parcelId: 'f1k1',
      varietyId: 'var-f1-fuji',
      young: false,
      harvestGram: 1_000_000,
      directAmount: 10_000,
      sharedAmount: 3_000,
      carriedAmount: 0,
      totalAmount: 13_000,
      costPerKgE4: 1300,
      unpriced: false,
    },
  ],
  fruit: { harvestGram: 4_000_000, totalAmount: 73_000, costPerKgE4: 1825, unpriced: false },
  varieties: [
    {
      varietyId: 'var-f1-golden',
      harvestGram: 3_000_000,
      totalAmount: 60_000,
      costPerKgE4: 2000,
      unpriced: false,
      deviationBp: 2600,
      deviates: true,
    },
    {
      varietyId: 'var-f1-fuji',
      harvestGram: 1_000_000,
      totalAmount: 13_000,
      costPerKgE4: 1300,
      unpriced: false,
      deviationBp: -1500,
      deviates: false,
    },
  ],
  youngCapitalAmount: 50_000,
  unassignedAmount: 12_300,
  incomplete: true,
};
/** The Alma season answers `body`, every other season the mock. */
function almaAnswers(body: unknown) {
  server.use(
    http.get(`${v1}/finance/maya`, ({ request }) =>
      new URL(request.url).searchParams.get('seasonId') === 'sz-f1-alma'
        ? HttpResponse.json({ data: body })
        : undefined,
    ),
  );
}

afterEach(() => {
  useMayaSeasonViewStore.setState({ views: {} });
});

describe('BW8j5 Maya', () => {
  test('J5-1', async () => {
    const seasons = sent('GET', /\/v1\/seasons$/);
    const maya = sent('GET', /\/v1\/finance\/maya$/);
    await openMaya();
    await waitFor(() =>
      expect(seasonIds(maya).toSorted()).toEqual(['sz-f1-alma', 'sz-f1-saftali']),
    );
    for (const call of maya)
      expect(Object.keys(queryOf(call.url)).toSorted()).toEqual(['farmId', 'seasonId']);
    expect(maya.every((call) => call.url.searchParams.get('farmId') === 'f1')).toBe(true);
    expect(seasons.some((call) => call.url.searchParams.get('farmId') === 'f1')).toBe(true);
  });

  test('J5-2 the fruit row from `fruit`, the overview missing', async () => {
    server.use(http.get(`${v1}/finance/maya/overview`, missing));
    almaAnswers(ALMA);
    await openMaya();
    const row = await fruitRow('Alma');
    const text = plain(row.textContent);
    expect(text).toContain(plain(formatKg(4_000_000)));
    expect(text).toContain(plain(formatManat(73_000)));
    expect(text).toContain(plain(formatPerKg(1825)));
    // The sale price and the margin are the pending overview's (BR-64): «—».
    expect(text).toContain('—');
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  test('J5-3 the variety rows: names by id, the deviation from `deviationBp` when it `deviates`', async () => {
    almaAnswers(ALMA);
    const { user } = await openMaya();
    await user.click(await fruitRow('Alma'));
    expect(screen.getByText(t('finance.maya.deviation', { sign: '+', percent: 26 }))).toBeVisible();
    expect(screen.queryByText(t('finance.maya.deviation', { sign: '−', percent: 15 }))).toBeNull();
    expect(screen.getAllByText('Fuji').length).toBeGreaterThan(0);
  });

  test('J5-4 incomplete, unassigned and young capital as sent', async () => {
    // The overview words these per kvartal; without it (the real backend) the season says them.
    server.use(http.get(`${v1}/finance/maya/overview`, missing));
    almaAnswers(ALMA);
    await openMaya();
    expect(
      await screen.findByText(
        plain(t('finance.maya.seasonUnassigned', { season: 'Alma', amount: formatMoney(12_300) })),
        { normalizer: plain },
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        plain(t('finance.maya.seasonYoung', { season: 'Alma', amount: formatMoney(50_000) })),
        { normalizer: plain },
      ),
    ).toBeVisible();
    expect(screen.getByText(t('finance.maya.seasonIncomplete', { season: 'Alma' }))).toBeVisible();
  });

  test('J5-17 no harvest: the maya «—»', async () => {
    almaAnswers({
      ...ALMA,
      fruit: { ...ALMA.fruit, harvestGram: 0, costPerKgE4: null },
    });
    await openMaya();
    const row = await fruitRow('Alma');
    expect(plain(row.textContent)).not.toContain(plain(formatPerKg(1825)));
  });

  test('J5-5 a closed season viewed: its id as `seasonId`, no `season` key', async () => {
    useMayaSeasonViewStore.getState().view('f1|prd-f1-alma', 'sz-f1-alma-2025');
    const maya = sent('GET', /\/v1\/finance\/maya$/);
    const explain = sent('GET', /\/v1\/finance\/maya\/explain$/);
    const bars = sent('GET', /\/v1\/finance\/maya\/categories$/);
    await openMaya();
    await waitFor(() => expect(seasonIds(maya)).toContain('sz-f1-alma-2025'));
    expect(seasonIds(maya)).not.toContain('sz-f1-alma');
    await waitFor(() => expect(explain.length).toBeGreaterThan(0));
    await waitFor(() => expect(bars.length).toBeGreaterThan(0));
    for (const call of [...explain, ...bars])
      expect(call.url.searchParams.has('season')).toBe(false);
  });

  test('J5-6 Xərc-izahat of a variety: one season, pages of 100', async () => {
    const explain = sent('GET', /\/v1\/finance\/maya\/explain$/);
    const { user } = await openMaya();
    await user.click(await fruitRow('Alma'));
    await user.click(screen.getAllByRole('button', { name: /^Golden/ })[0]!);
    await waitFor(() =>
      expect(explain.map((call) => queryOf(call.url))).toContainEqual({
        farmId: 'f1',
        seasonId: 'sz-f1-alma',
        varietyId: 'var-f1-golden',
        page: '1',
        limit: '100',
      }),
    );
  });

  test('J5-7 the type, search and category filters stay and are sent (pending BR-64)', async () => {
    const explain = sent('GET', /\/v1\/finance\/maya\/explain$/);
    const { user } = await openMaya();
    const search = await screen.findByRole('textbox', { name: t('finance.maya.explain.search') });
    await user.type(search, 'Əmək');
    await waitFor(() =>
      expect(explain.some((call) => call.url.searchParams.get('q') === 'Əmək')).toBe(true),
    );
    expect(search).toBeEnabled();
    for (const key of ['q', 'categoryId', 'type'])
      expectPending(/BR-64/, 'GET /v1/finance/maya/explain', key);
    for (const key of ['q', 'type']) expectPending(/BR-64/, 'GET /v1/finance/maya/categories', key);
  });

  test('J5-8 the explain head: the figure it belongs to', async () => {
    almaAnswers(ALMA);
    const { user } = await openMaya();
    await user.click(await fruitRow('Alma'));
    await user.click(screen.getAllByRole('button', { name: /^Golden/ })[0]!);
    const head = await screen.findByText(t('finance.maya.explain.sum'));
    await waitFor(() =>
      expect(plain(head.parentElement?.textContent)).toContain(plain(formatMoney(60_000))),
    );
    expect(
      screen.getAllByText(plain(formatPerKg(2000)), { normalizer: plain }).length,
    ).toBeGreaterThan(0);
  });

  test('J5-9 «PUL HARA GEDİB»: `seasonId`, names by `categoryId`, percent «—»', async () => {
    const bars = sent('GET', /\/v1\/finance\/maya\/categories$/);
    server.use(
      http.get(`${v1}/finance/maya/categories`, () =>
        HttpResponse.json({
          data: [
            { source: 'EVENT', categoryId: 'fc-f1-operations', amount: 30_000 },
            { source: 'MATERIAL', categoryId: null, amount: 12_000 },
          ],
        }),
      ),
    );
    await openMaya();
    await waitFor(() => expect(bars.length).toBeGreaterThan(0));
    expect(Object.keys(queryOf(bars[0]!.url)).toSorted()).toEqual(['farmId', 'seasonId']);
    const material = await screen.findByRole('button', {
      name: new RegExp(t('finance.maya.source.MATERIAL')),
    });
    expect(plain(material.textContent)).toContain(plain(formatMoney(12_000)));
    expect(plain(material.textContent)).toContain('—');
  });
});

describe('BW8j5 forecast', () => {
  const openForecast = async (email?: string) => {
    const view = await openMaya(email);
    await view.user.click(
      await screen.findByRole('button', { name: new RegExp(t('finance.maya.forecast')) }),
    );
    return view;
  };

  test('J5-12 the figures per parcel from `GET /maya/forecast`', async () => {
    const reads = sent('GET', /\/v1\/finance\/maya\/forecast$/);
    server.use(
      http.get(`${v1}/finance/maya/forecast`, ({ request }) =>
        new URL(request.url).searchParams.get('seasonId') === 'sz-f1-alma'
          ? HttpResponse.json({
              data: {
                parcels: [
                  {
                    parcelId: 'f1k1',
                    expectedGram: 10_000_000,
                    expectedPrice: 90,
                    expectedRevenue: 900_000,
                    seasonCost: 120_000,
                    margin: 780_000,
                    harvestedGram: 4_000_000,
                    harvestedBp: 4000,
                    forecastCostPerKgE4: 120,
                  },
                ],
                expectedRevenue: 900_000,
                actualRevenue: 300_000,
                actualBp: 3333,
              },
            })
          : undefined,
      ),
    );
    await openForecast();
    await waitFor(() =>
      expect(seasonIds(reads).toSorted()).toEqual(['sz-f1-alma', 'sz-f1-saftali']),
    );
    expect(await screen.findByText(t('finance.maya.fc.harvested', { percent: 40 }))).toBeVisible();
    expect(screen.getByText(plain(formatMoney(900_000)), { normalizer: plain })).toBeVisible();
  });

  test('J5-13 save and clear: the openapi body; a 422 is a toast', async () => {
    const puts = sent('PUT', /\/v1\/finance\/maya\/forecast$/);
    const { user } = await openForecast();
    const tons = await screen.findByRole('textbox', {
      name: t('finance.maya.fc.tons', { parcel: K1 }),
    });
    await user.type(tons, '12');
    await user.type(
      screen.getByRole('textbox', { name: t('finance.maya.fc.price', { parcel: K1 }) }),
      '0,80',
    );
    await user.click(screen.getByRole('button', { name: t('finance.maya.fc.save') }));
    expect(await screen.findByText(t('finance.maya.fc.saved'))).toBeVisible();
    await waitFor(() => expect(puts[0]?.body).not.toBeNull());
    expect(puts[0]!.body).toEqual({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
      parcelId: 'f1k1',
      expectedGram: 12_000_000,
      expectedPrice: 80,
    });
    // Emptied: asked first, then `expectedGram: null` clears it with its price.
    await user.clear(tons);
    await user.click(await screen.findByRole('button', { name: t('finance.maya.fc.save') }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: t('finance.maya.fc.clearConfirm'),
      }),
    );
    await waitFor(() => expect(puts[1]?.body).not.toBeNull());
    expect(puts[1]!.body).toEqual({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
      parcelId: 'f1k1',
      expectedGram: null,
    });
    // 422 `3.8.5-forecast`: a toast, the drawer state kept.
    server.use(
      http.put(
        `${v1}/finance/maya/forecast`,
        () =>
          HttpResponse.json(
            { error: { code: 'VALIDATION', message: 'x', requestId: 'r', rule: '3.8.5-forecast' } },
            { status: 422 },
          ),
        { once: true },
      ),
    );
    await user.type(tons, '5');
    await user.click(await screen.findByRole('button', { name: t('finance.maya.fc.save') }));
    expect(await screen.findByText(t('common.errors.generic'))).toBeVisible();
  });

  test('J5-14 the preview stays called (pending BR-08): a 404 is «—»', async () => {
    const previews = sent('POST', /\/v1\/finance\/maya\/forecast\/preview$/);
    server.use(http.post(`${v1}/finance/maya/forecast/preview`, missing));
    const { user } = await openForecast();
    await user.type(
      await screen.findByRole('textbox', { name: t('finance.maya.fc.tons', { parcel: K1 }) }),
      '7',
    );
    await waitFor(() => expect(previews.length).toBeGreaterThan(0));
    expect(await screen.findByText(t('finance.maya.fc.previewError'))).toBeVisible();
    expectPending(/BR-08/, 'POST /v1/finance/maya/forecast/preview');
  });

  // FINAL-2026-12 FF-g-3 (docs/inventory/drafts/ff-frontend-fixes.md FF-g3): the preview names the row's season.
  test('FF-g-3: the forecast preview body carries the kvartal farm and season, as the save', async () => {
    const previews = sent('POST', /\/v1\/finance\/maya\/forecast\/preview$/);
    const { user } = await openForecast();
    await user.type(
      await screen.findByRole('textbox', { name: t('finance.maya.fc.tons', { parcel: K1 }) }),
      '7',
    );
    await waitFor(() => expect(previews.length).toBeGreaterThan(0));
    expect(await previews.at(-1)!.body).toMatchObject({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
      parcelId: 'f1k1',
      expectedGram: 7_000_000,
    });
  });

  test('J5-19 Manager: no write, the mock refuses (403 FORBIDDEN_SCOPE)', async () => {
    await openForecast('menecer@shoomla.az');
    expect(
      await screen.findByRole('textbox', { name: t('finance.maya.fc.tons', { parcel: K1 }) }),
    ).toBeDisabled();
    const token = issueSession('u-man').accessToken;
    const answer = await fetch(`${v1}/finance/maya/forecast`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmId: 'f1',
        seasonId: 'sz-f1-alma',
        parcelId: 'f1k1',
        expectedGram: 1_000_000,
      }),
    });
    expect(answer.status).toBe(403);
    expect(((await answer.json()) as { error: { code: string } }).error.code).toBe(
      'FORBIDDEN_SCOPE',
    );
  });
});

describe('BW8j5 Gəlir', () => {
  const openIncome = async () => {
    const view = openTab('income');
    await screen.findByText(t('finance.income.summaryTitle'));
    return view;
  };

  test('J5-10 one income summary per open season; the farm totals pending', async () => {
    const reads = sent('GET', /\/v1\/finance\/income-summary$/);
    const seen = answers(/\/v1\/finance\/income-summary$/);
    server.use(
      http.get(`${v1}/finance/income-summary`, ({ request }) =>
        new URL(request.url).searchParams.has('seasonId') ? undefined : missing(),
      ),
    );
    await openIncome();
    await waitFor(() =>
      expect(
        seasonIds(reads.filter((call) => call.url.searchParams.has('seasonId'))).toSorted(),
      ).toEqual(['sz-f1-alma', 'sz-f1-saftali']),
    );
    // The farm totals (pending BR-64, AN-100): «—», not an error box.
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    await waitFor(() => expect(seen.get('sz-f1-alma')).toBeDefined());
    const alma = seen.get('sz-f1-alma') as {
      varieties: { varietyId: string; revenue: number }[];
      saleTypes: { saleType: string }[];
    };
    const sold = alma.varieties.find((row) => row.revenue > 0);
    expect(sold).toBeDefined();
    // LT3: one line per sold variety in a list named after the season's product.
    const block = await screen.findByRole('list', { name: 'Alma' });
    expect(plain(block.textContent)).toContain(plain(formatMoney(sold!.revenue)));
    expect(expectedDrift('GET /v1/finance/income-summary', 'seasonId')).toBeUndefined();
  });

  test('J5-11 the product balance per season, rows by `varietyId`', async () => {
    const reads = sent('GET', /\/v1\/finance\/product-balance$/);
    server.use(
      http.get(`${v1}/finance/product-balance`, ({ request }) =>
        new URL(request.url).searchParams.get('seasonId') === 'sz-f1-alma'
          ? HttpResponse.json({
              data: {
                season: ALMA.season,
                varieties: [
                  {
                    varietyId: 'var-f1-golden',
                    harvestGram: 3_000_000,
                    soldGram: 3_500_000,
                    balanceGram: -500_000,
                  },
                ],
              },
            })
          : undefined,
      ),
    );
    await openIncome();
    await waitFor(() =>
      expect(seasonIds(reads).toSorted()).toEqual(['sz-f1-alma', 'sz-f1-saftali']),
    );
    expect(
      await screen.findByText(plain(t('finance.income.stockOver', { value: formatKg(500_000) })), {
        normalizer: plain,
      }),
    ).toBeVisible();
    expect(screen.getByText('Quba Bağı · Golden')).toBeVisible();
  });

  test('the sale drawer joins the stock text by `varietyId`', async () => {
    server.use(
      http.get(`${v1}/finance/product-balance`, ({ request }) =>
        new URL(request.url).searchParams.get('seasonId') === 'sz-f1-alma'
          ? HttpResponse.json({
              data: {
                season: ALMA.season,
                varieties: [
                  {
                    varietyId: 'var-f1-fuji',
                    harvestGram: 2_000_000,
                    soldGram: 500_000,
                    balanceGram: 1_500_000,
                  },
                ],
              },
            })
          : undefined,
      ),
    );
    const { user } = await openIncome();
    await user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }),
    );
    await user.type(drawer.getByRole('combobox', { name: /^Məhsul & sort/ }), 'Fuji');
    expect(
      await drawer.findByRole('option', {
        name: `Fuji — Alma${t('finance.incomeForm.productStock', {
          harvested: formatKg(2_000_000),
          left: formatKg(1_500_000),
        })}`,
      }),
    ).toBeVisible();
  });
});

const expectedDrift = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key && entry.slice === 'BW8j');

describe('BW8j5 other readers', () => {
  test('J5-15 the plantings season panel reads the same `/finance/maya`: `totalAmount`, `costPerKgE4`', async () => {
    const seen = answers(/\/v1\/finance\/maya$/);
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.plantings);
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
    await waitFor(() => expect(seen.get('sz-f1-alma')).toBeDefined());
    const alma = seen.get('sz-f1-alma') as {
      fruit: { totalAmount: number };
      varieties: { costPerKgE4: number | null }[];
    };
    const rate = alma.varieties.find((row) => row.costPerKgE4 !== null)?.costPerKgE4;
    expect(rate).toBeDefined();
    expect(
      await within(panel).findAllByText(plain(formatPerKg(rate!)), { normalizer: plain }),
    ).not.toHaveLength(0);
    expect(plain(panel.textContent)).toContain(plain(formatManat(alma.fruit.totalAmount)));
  });

  test('J5-16 «Bütün bağlar»: one read per farm × open season, each with its own `farmId`', async () => {
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const maya = sent('GET', /\/v1\/finance\/maya$/);
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
    await screen.findByText(t('finance.maya.title'));
    await waitFor(() =>
      expect(maya.map((call) => queryOf(call.url))).toEqual(
        expect.arrayContaining([
          { farmId: 'f1', seasonId: 'sz-f1-alma' },
          { farmId: 'f1', seasonId: 'sz-f1-saftali' },
          { farmId: 'f2', seasonId: 'sz-f2-uzum' },
          { farmId: 'f2', seasonId: 'sz-f2-alma' },
        ]),
      ),
    );
    expect(maya.some((call) => call.url.searchParams.get('farmId') === 'all')).toBe(false);
  });
});

test('BW8j5 drift', () => {
  const j5 = contractDrift.filter(
    (entry) =>
      entry.slice === 'BW8j' &&
      /^(GET \/v1\/finance\/(maya|income-summary|product-balance)|(PUT|POST) \/v1\/finance\/maya)/.test(
        entry.op,
      ),
  );
  expect(j5).toEqual([]);
  expectPending(/BR-64/, 'GET /v1/finance/maya/overview');
  expectPending(/BR-64/, 'GET /v1/finance/income-summary', 'seasonId');
  expect(driftOf('PUT /v1/finance/maya/forecast', 'price')).toBeUndefined();
  for (const key of ['season', 'limit', 'seasonId'])
    expect(driftOf('GET /v1/finance/maya/explain', key)).toBeUndefined();
  expect(driftOf('GET /v1/finance/product-balance', 'seasonId')).toBeUndefined();
});
