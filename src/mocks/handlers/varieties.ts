import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS } from '../fixtures';
import {
  BASE_VARIETIES,
  VARIETIES,
  userVariety,
  varietyApiName,
  type VarietyRecord,
} from '../plantings';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › Sortlar» as openapi `/v1/varieties` at 82533ed (BW8b3): DTOs `VarietyResponseDTO`,
// `CreateVarietyRequestDTO`, `UpdateVarietyRequestDTO`. `GET /v1/varieties` is the one variety list: the registry tab and
// every planting picker read it (by id, owner Q230 a). The colour, usage and delete impact are not in the backend
// (BR-34, BR-30, BR-25): the mock keeps serving them (contractDrift `pending`, owner Q494 a) and keeps `color` in the
// row as a BR-34 extra and `overridesBase` as a BR-75 extra (owner Q499 b).
const v1 = `${env.apiBaseUrl}/v1`;
const ALL_ROLES: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'VIEWER',
  'AGRONOMIST',
  'OPERATOR',
];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md:58, footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];
/** The registry palette (P:9589): a colour write takes one of these. */
export const VARIETY_PALETTE = [
  '#16a34a',
  '#65a30d',
  '#0d9488',
  '#0ea5e9',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#475569',
] as const;

const ripening = z.enum(['SUMMER', 'LATE_SUMMER', 'AUTUMN']).nullable().optional();
const months = z.number().int().min(0).max(32767).nullable().optional();
const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  productId: z.string(),
  name: z.string(),
  ripening,
  storageMonthsMin: months,
  storageMonthsMax: months,
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  active: z.boolean().optional(),
  name: z.string().optional(),
  productId: z.string().optional(),
  ripening,
  storageMonthsMin: months,
  storageMonthsMax: months,
});
const colorSchema = z.object({ color: z.enum(VARIETY_PALETTE) });

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

/**
 * BR-75 (owner Q499 b, Q229 a): a base sort whose ripening or storage months differ from its seed (P:7095-7110); a
 * value equal to the seed is no override (vault 3.10-registry.md:76).
 */
function overridesBase(variety: VarietyRecord) {
  const seed = BASE_VARIETIES.find((item) => item.key === variety.systemKey);
  return (
    seed !== undefined &&
    (variety.ripening !== seed.ripening ||
      variety.storageMonthsMin !== (seed.storage?.[0] ?? null) ||
      variety.storageMonthsMax !== (seed.storage?.[1] ?? null))
  );
}

/** The row as openapi `VarietyResponseDTO` (+ the BR-34 `color`, the BR-75 `overridesBase`): a base sort by its English name. */
const view = (variety: VarietyRecord) => ({
  id: variety.id,
  createdAt: variety.createdAt,
  updatedAt: variety.updatedAt,
  farmId: variety.farmId,
  systemKey: variety.systemKey,
  name: varietyApiName(variety),
  productId: variety.productId,
  ripening: variety.ripening,
  storageMonthsMin: variety.storageMonthsMin,
  storageMonthsMax: variety.storageMonthsMax,
  active: variety.active,
  color: variety.color,
  overridesBase: overridesBase(variety),
});

/** Base sorts in their seed order (P:7095-7110), then user sorts by creation (P:9931). */
const rank = (variety: VarietyRecord) => {
  const index = BASE_VARIETIES.findIndex((item) => item.key === variety.systemKey);
  return index < 0 ? BASE_VARIETIES.length : index;
};
const ordered = (rows: VarietyRecord[]) => rows.toSorted((a, b) => rank(a) - rank(b));

/**
 * «Bütün bağlar» (AN-5): the orchards' rows merged by product and name, active while any orchard has it on (as AN-210).
 * The product is matched across orchards by its system key, else its name (each orchard has its own product rows), so a
 * same-named sort of another product stays its own row (owner Q232 b, gate BG1a G-11).
 */
function merged(rows: VarietyRecord[]) {
  const byKey = new Map<string, ReturnType<typeof view>>();
  for (const row of rows) {
    const product = PRODUCTS.find((item) => item.id === row.productId);
    const key = `${product?.systemKey ?? product?.name ?? row.productId}|${varietyApiName(row)}`;
    const seen = byKey.get(key);
    byKey.set(key, seen ? { ...seen, active: seen.active || row.active } : view(row));
  }
  return [...byKey.values()];
}

/**
 * «A name the product already has, in any case» (openapi, rule 3.10.5-unique): a live sort of the product, on or off,
 * by its stored name (a base sort's English one: its az label is the app's check, owner Q498 a); an edit skips its own
 * row. Another product's sort of that name does not count (owner Q232 b: no suffix).
 */
const sameProductMatch = (farmId: string, productId: string, name: string, exceptId?: string) =>
  VARIETIES.find(
    (item) =>
      item.id !== exceptId &&
      isLive(item) &&
      item.farmId === farmId &&
      item.productId === productId &&
      nameKey(varietyApiName(item)) === nameKey(name),
  );

const tooShort = (name: string) =>
  name.length < 2
    ? apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } })
    : null;
// 3.10.5-unique; the backend sends no `details` yet (BR-26), the mock keeps the field and the row as a BR-26 extra.
const duplicateError = (existing: VarietyRecord) =>
  apiError(422, 'VALIDATION', 'Variety name exists for this product', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: { name: varietyApiName(existing), active: existing.active },
    },
  });
/** «Give both ends or neither, low <= high» (openapi, rule 3.10.5-storage). */
const storageError = (low: number | null, high: number | null) =>
  (low === null) !== (high === null) || (low !== null && high !== null && low > high)
    ? apiError(422, 'VALIDATION', 'Storage range', { rule: '3.10.5-storage' })
    : null;
const liveProduct = (farmId: string, productId: string) =>
  PRODUCTS.some((item) => item.id === productId && item.farmId === farmId && item.active);
const fkError = () => apiError(422, 'VALIDATION', 'Unknown product', { rule: '3.10.5-fk' });

const findVariety = (request: Request, id: unknown) =>
  VARIETIES.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));
const plantingsOf = (variety: VarietyRecord) =>
  db.plantings.filter((planting) => planting.varietyId === variety.id);

export const varietiesHandlers = [
  // The orchard's sorts (S10:57); `farmId=all` = the merge of the held orchards. The mock keeps its seed order (base
  // sorts as P:7095-7110, then user sorts by creation): the planting pickers read it as sent (D-1); the backend orders
  // by name and the registry tab orders itself.
  http.get(`${v1}/varieties`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const asked = askedFarmId(request);
    if (asked) {
      const rows = ordered(VARIETIES.filter((item) => item.farmId === asked));
      return paged(listed(request, rows, varietyApiName).map(view), request);
    }
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    return paged(
      merged(ordered(VARIETIES.filter((item) => held.has(item.farmId) && isLive(item)))),
      request,
    );
  }),

  // From «Yeni sort» and the planting drawer «Digər sort…» (AN-33): the name as typed (owner Q232 b).
  http.post(`${v1}/varieties`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, productId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the variety it created» (openapi).
    const retry = VARIETIES.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry), 201);
    if (!liveProduct(farmId, productId)) return fkError();
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const low = body.data.storageMonthsMin ?? null;
    const high = body.data.storageMonthsMax ?? null;
    const storage = storageError(low, high);
    if (storage) return storage;
    const existing = sameProductMatch(farmId, productId, name);
    if (existing) return duplicateError(existing);
    const created: VarietyRecord = {
      ...userVariety(farmId, productId, name),
      ripening: body.data.ripening ?? null,
      storageMonthsMin: low,
      storageMonthsMax: high,
    };
    VARIETIES.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created), 201);
  }),

  // A base sort keeps its name and product (422 3.10.5-system); storage is checked with the stored other end.
  http.patch(`${v1}/varieties/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findVariety(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Variety not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Variety was changed by someone else');
    }
    const { active, name: typedName, productId } = body.data;
    if (current.systemKey && (typedName !== undefined || productId !== undefined)) {
      return apiError(422, 'VALIDATION', 'Base variety', { rule: '3.10.5-system' });
    }
    const name = typedName?.trim() ?? current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    const product = productId ?? current.productId;
    if (productId !== undefined && !liveProduct(current.farmId, product)) return fkError();
    const low =
      body.data.storageMonthsMin === undefined
        ? current.storageMonthsMin
        : body.data.storageMonthsMin;
    const high =
      body.data.storageMonthsMax === undefined
        ? current.storageMonthsMax
        : body.data.storageMonthsMax;
    const storage = storageError(low, high);
    if (storage) return storage;
    if (typedName !== undefined || productId !== undefined) {
      const existing = sameProductMatch(current.farmId, product, name, current.id);
      if (existing) return duplicateError(existing);
    }
    Object.assign(current, {
      name,
      productId: product,
      ripening: body.data.ripening === undefined ? current.ripening : body.data.ripening,
      storageMonthsMin: low,
      storageMonthsMax: high,
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current));
  }),

  // One colour per sort name for the organisation (owner Q228 a, planned): every held orchard's sort of that name.
  http.put(`${v1}/varieties/:id/color`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = colorSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    for (const item of VARIETIES) {
      if (held.has(item.farmId) && item.name === current.name) {
        Object.assign(item, { color: body.data.color, updatedAt: nextStamp(item.updatedAt) });
      }
    }
    return ok(view(current));
  }),

  // B3 (owner Q230 b): a sort plantings hold is soft-deleted (they keep its id and name), a free one removed. 200 with
  // the row as it was deleted (openapi); a base sort is never deleted (422 R-33).
  http.delete(`${v1}/varieties/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Variety not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base variety', { rule: 'R-33' });
    const deleted = view(current);
    if (plantingsOf(current).length > 0) softDelete(current);
    else VARIETIES.splice(VARIETIES.indexOf(current), 1);
    return ok(deleted);
  }),

  http.get(`${v1}/varieties/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    return ok({ linkedCount: plantingsOf(current).length, blocked: false });
  }),

  // «Əkmə qeydləri» of the detail (P:9879-9881): plantings of this sort and their kvartals, by id (Q230 a).
  http.get(`${v1}/varieties/:id/usage`, async ({ request, params }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    const plantings = plantingsOf(current);
    return ok({
      plantings: plantings.length,
      parcels: new Set(plantings.map((planting) => planting.parcelId)).size,
    });
  }),
];
