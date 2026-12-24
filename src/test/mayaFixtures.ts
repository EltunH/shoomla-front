import { http, HttpResponse } from 'msw';
import { mayaOverviewSchema } from '@/features/finance/schemas';
import { db } from '@/mocks/db';
import { FARMS, PRODUCTS } from '@/mocks/fixtures';
import { mayaOverview, mayaViews } from '@/mocks/handlers/finance';
import { VARIETIES } from '@/mocks/plantings';
import { env } from '@/shared/config/env';

/**
 * The mock's own Maya model behind `GET /v1/finance/maya/overview` (the answer has the backend's keys alone), over the
 * Sahib's two orchards for null: the tests check it on all of its figures.
 */
export const mockMayaOverview = (farmId: string | null, seasons: readonly string[] = []) => {
  const farmIds = farmId ? [farmId] : ['f1', 'f2'];
  const query = new URLSearchParams(seasons.length ? { season: seasons.join(',') } : {});
  return Promise.resolve(mayaOverview(farmIds, mayaViews(farmIds, query)));
};

// BW8j5 test adapter: the Maya fixtures written for the overview (`/finance/maya/overview`, now pending BR-64) and the
// grouped Xərc-izahat are also served as the openapi reads the screen builds its blocks from (owner Q565 / Q566
// re-decided): `GET /v1/finance/maya` per season (the fixture's fruit and kvartal cells of that orchard · product),
// `GET /v1/finance/maya/forecast` (the kvartal forecasts) and the `MayaShareResponseDTO` page.
const v1 = `${env.apiBaseUrl}/v1`;

type Variety = {
  id: string;
  name: string;
  harvestGram: number;
  cost?: number;
  direct?: number;
  share?: number;
  total?: number;
  deferred?: number;
  costPerKgE4: number | null;
  deviationPercent?: number | null;
};
type Forecast = {
  expectedGram: number;
  price: number | null;
  costPerKgE4: number | null;
  revenue: number | null;
  margin: number | null;
  harvestPercent: number | null;
};
type Parcel = {
  parcelId: string;
  farmId: string;
  productName: string;
  harvestGram: number;
  cost: number;
  varieties: Variety[];
  forecast?: Forecast | null;
};
type Fruit = {
  farmName: string;
  productName: string;
  harvestGram: number;
  cost: number;
  costPerKgE4: number | null;
  varieties: Variety[];
};
export type OverviewFixture = { fruits: Fruit[]; parcels: Parcel[] };

const farmIdOf = (name: string) => FARMS.find((farm) => farm.name === name)?.id ?? '';
/**
 * A fixture variety by its catalogue id when the orchard has one of that name (names are joined by id now); one the
 * catalogue lacks is added to it under the fixture's id (the mock reset drops it).
 */
function varietyIdOf(farmId: string, variety: { id: string; name?: string | undefined }) {
  const found = VARIETIES.find((item) => item.farmId === farmId && item.name === variety.name);
  if (found) return found.id;
  const seed = VARIETIES.find((item) => item.farmId === farmId) ?? VARIETIES[0]!;
  if (variety.name && !VARIETIES.some((item) => item.id === variety.id)) {
    VARIETIES.push({ ...seed, id: variety.id, name: variety.name, systemKey: null });
  }
  return variety.id;
}
const productIdOf = (farmId: string, name: string) =>
  PRODUCTS.find((item) => item.farmId === farmId && item.name === name)?.id ??
  `prd-${farmId}-${name}`;

/** Every orchard · product of the fixture gets an open season (the seed has some). */
function seasonsFor(body: OverviewFixture) {
  const pairs = [
    ...body.parcels.map((row) => [row.farmId, row.productName] as const),
    ...body.fruits.map((row) => [farmIdOf(row.farmName), row.productName] as const),
  ];
  for (const [farmId, productName] of pairs) {
    const productId = productIdOf(farmId, productName);
    const has = db.seasons.some(
      (season) =>
        season.farmId === farmId && season.productId === productId && season.status === 'OPEN',
    );
    if (!has) {
      const seed = db.seasons[0]!;
      db.seasons.push({
        ...structuredClone(seed),
        id: `sz-${farmId}-${productId}`,
        farmId,
        productId,
        productName,
        startOn: '2026-01-01',
        endOn: null,
        status: 'OPEN',
      });
    }
  }
}

function seasonBody(body: OverviewFixture, seasonId: string) {
  const season = db.seasons.find((item) => item.id === seasonId)!;
  const product = (name: string, farmId: string) =>
    farmId === season.farmId && productIdOf(farmId, name) === season.productId;
  const fruit = body.fruits.find((row) => product(row.productName, farmIdOf(row.farmName)));
  const parcels = body.parcels.filter((row) => product(row.productName, row.farmId));
  return {
    season: {
      id: season.id,
      productId: season.productId,
      startOn: season.startOn,
      endOn: season.endOn,
      status: season.status,
    },
    lines: parcels.flatMap((row) =>
      row.varieties.length
        ? row.varieties.map((variety) => ({
            parcelId: row.parcelId,
            varietyId: varietyIdOf(row.farmId, variety) as string | null,
            young: false,
            harvestGram: variety.harvestGram,
            directAmount: variety.direct ?? 0,
            sharedAmount: variety.share ?? 0,
            carriedAmount: variety.deferred ?? 0,
            totalAmount: variety.total ?? 0,
            costPerKgE4: variety.costPerKgE4,
            unpriced: false,
          }))
        : [
            {
              parcelId: row.parcelId,
              varietyId: null,
              young: false,
              harvestGram: 0,
              directAmount: 0,
              sharedAmount: row.cost,
              carriedAmount: 0,
              totalAmount: row.cost,
              costPerKgE4: null,
              unpriced: false,
            },
          ],
    ),
    fruit: {
      harvestGram: fruit?.harvestGram ?? 0,
      totalAmount: fruit?.cost ?? 0,
      costPerKgE4: fruit?.costPerKgE4 ?? null,
      unpriced: false,
      youngHarvestGram: 0,
    },
    varieties: (fruit?.varieties ?? []).map((variety) => ({
      varietyId: varietyIdOf(season.farmId, variety),
      harvestGram: variety.harvestGram,
      totalAmount: variety.cost ?? 0,
      costPerKgE4: variety.costPerKgE4,
      unpriced: false,
      deviationBp: variety.deviationPercent == null ? null : variety.deviationPercent * 100,
      deviates: variety.deviationPercent != null,
      youngHarvestGram: 0,
      deferredAmount: variety.deferred ?? 0,
      carriedInAmount: 0,
    })),
    youngCapitalAmount: 0,
    unassignedAmount: 0,
    incomplete: false,
  };
}

function forecastBody(body: OverviewFixture, seasonId: string) {
  const season = db.seasons.find((item) => item.id === seasonId)!;
  const parcels = body.parcels.filter(
    (row) =>
      row.forecast &&
      row.farmId === season.farmId &&
      productIdOf(row.farmId, row.productName) === season.productId,
  );
  return {
    parcels: parcels.map((row) => ({
      parcelId: row.parcelId,
      expectedGram: row.forecast!.expectedGram,
      expectedPrice: row.forecast!.price,
      expectedRevenue: row.forecast!.revenue,
      seasonCost: row.cost,
      margin: row.forecast!.margin,
      harvestedGram: row.harvestGram,
      harvestedBp: (row.forecast!.harvestPercent ?? 0) * 100,
      forecastCostPerKgE4: row.forecast!.costPerKgE4 ?? 0,
    })),
    expectedRevenue: 0,
    actualRevenue: 0,
    actualBp: null,
  };
}

/** The overview fixture as the pending overview and as the season and forecast reads built from it. */
export function mayaHandlers(body: OverviewFixture | (() => OverviewFixture)) {
  const read = () => (typeof body === 'function' ? body() : body);
  seasonsFor(read());
  // The catalogue knows the fixture's varieties before the screen reads it.
  for (const row of read().parcels) for (const item of row.varieties) varietyIdOf(row.farmId, item);
  for (const row of read().fruits)
    for (const item of row.varieties) varietyIdOf(farmIdOf(row.farmName), item);
  const seasonOf = (request: Request) => new URL(request.url).searchParams.get('seasonId') ?? '';
  return [
    http.get(`${v1}/finance/maya/overview`, () =>
      // The backend's keys alone.
      HttpResponse.json({ data: mayaOverviewSchema.parse(read()) }),
    ),
    http.get(`${v1}/finance/maya`, ({ request }) =>
      HttpResponse.json({ data: seasonBody(read(), seasonOf(request)) }),
    ),
    http.get(`${v1}/finance/maya/forecast`, ({ request }) =>
      HttpResponse.json({ data: forecastBody(read(), seasonOf(request)) }),
    ),
  ];
}

type Line = {
  farmId: string;
  parcelId: string;
  parcelName?: string;
  varietyId: string;
  varietyName?: string;
  type: string;
  sharePercent: number;
  amount: number;
  crew?: string[];
  materialText?: string | null;
};
type Record_ = {
  key: string;
  eventId: string | null;
  businessDate: string;
  docNo: string;
  description: string;
  partyName: string | null;
  assignedByName: string | null;
  paidByName: string | null;
  fullAmount: number;
  amount: number;
  lines: Line[];
};
type ExplainFixture = {
  summary: { recordCount: number; noHarvestCost?: number };
  records: Record_[];
};
const BASIS: Record<string, string> = { TARGETED: 'VARIETY', SHARED: 'PARCEL', FARM: 'FARM' };
const SOURCE: Record<string, string> = { MATERIAL: 'MATERIAL', FUEL: 'FUEL', PACKAGING: 'TARA' };

/** A grouped Xərc-izahat fixture as the `MayaShareResponseDTO` page with the pending record keys (BR-64). */
export function sharePage(body: ExplainFixture) {
  const data = body.records.flatMap((record) =>
    record.lines.map((line) => ({
      source: SOURCE[line.type] ?? 'EVENT',
      eventId: record.eventId,
      workEntryId: null,
      materialId: null,
      docNo: record.docNo,
      businessDate: record.businessDate,
      categoryId: null,
      basis: BASIS[line.type] ?? 'PARCEL',
      overNorm: line.type === 'OVER_NORM',
      unpriced: false,
      amount: line.amount,
      itemAmount: record.fullAmount,
      recordKey: record.key,
      recordAmount: record.amount,
      description: record.description,
      descriptionEn: null,
      partyName: record.partyName,
      assignedByName: record.assignedByName,
      paidByName: record.paidByName,
      farmId: line.farmId,
      parcelId: line.parcelId,
      parcelName: line.parcelName ?? null,
      varietyId: varietyIdOf(line.farmId, { id: line.varietyId, name: line.varietyName }),
      sharePercent: line.sharePercent,
      crew: line.crew ?? [],
      crewEn: line.crew ?? [],
      materialText: line.materialText ?? null,
      carrySeasonId: null,
    })),
  );
  return HttpResponse.json({
    data,
    meta: {
      page: 1,
      limit: 100,
      total: data.length,
      totalCapped: false,
      sum: {
        recordCount: body.summary.recordCount,
        noHarvestCost: body.summary.noHarvestCost ?? 0,
      },
    },
  });
}
