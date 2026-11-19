import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS } from '../fixtures';
import { BASE_VARIETIES, VARIETIES, userVariety, type VarietyRecord } from '../plantings';
import { apiError, noContent, ok, page } from '../respond';
import { guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › Sortlar» (AN-218 .. AN-222), planned on the «Tövsiyəm» line of owner Q225 .. Q235. `GET
// /v1/varieties` is the one variety list: the registry tab and every planting picker read it (by id, owner Q230 a).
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

const text = z.string().nullable().optional();
const createSchema = z.object({
  farmId: z.string(),
  productId: z.string(),
  name: z.string(),
  ripen: text,
  keep: text,
  reuseExisting: z.boolean().optional(),
});
const updateSchema = z.object({
  updatedAt: z.string(),
  active: z.boolean().optional(),
  name: z.string().optional(),
  productId: z.string().optional(),
  ripen: text,
  keep: text,
});
const colorSchema = z.object({ color: z.enum(VARIETY_PALETTE) });

const baseOf = (variety: VarietyRecord) =>
  BASE_VARIETIES.find((item) => item.key === variety.systemKey);
const productOf = (id: string) => PRODUCTS.find((product) => product.id === id);
const trimmed = (value: string | null | undefined) => value?.trim() || null;
const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

/** The registry row: the reader fields, the registry name, the product, this orchard's ripen / keep over the base. */
function view(variety: VarietyRecord) {
  const seed = baseOf(variety);
  const product = productOf(variety.productId);
  return {
    ...variety,
    product: { id: variety.productId, name: product?.name ?? '' },
    ripen: variety.ripen ?? seed?.ripen ?? null,
    keep: variety.keep ?? seed?.keep ?? null,
    overridden: Boolean(seed) && (variety.ripen !== null || variety.keep !== null),
  };
}

/** Base sorts in their seed order (P:7095-7110), then user sorts by creation (P:9931). */
const rank = (variety: VarietyRecord) => {
  const index = BASE_VARIETIES.findIndex((item) => item.key === variety.systemKey);
  return index < 0 ? BASE_VARIETIES.length : index;
};
const ordered = (rows: VarietyRecord[]) => rows.toSorted((a, b) => rank(a) - rank(b));
const shownName = (variety: VarietyRecord) => variety.fullName ?? variety.name;

/** «Bütün bağlar» (AN-5): the orchards' rows merged by name, active while any orchard has it on (as AN-210). */
function merged(rows: VarietyRecord[]) {
  const byName = new Map<string, ReturnType<typeof view>>();
  for (const row of ordered(rows)) {
    const seen = byName.get(shownName(row));
    byName.set(shownName(row), seen ? { ...seen, active: seen.active || row.active } : view(row));
  }
  return [...byName.values()];
}

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

/** The folded names a variety answers to: its chip name and its registry name (`_nrmNm`, P:7747). */
const keysOf = (variety: { name: string; fullName: string | null }) =>
  [variety.name, variety.fullName].flatMap((name) => (name ? [nameKey(name)] : []));

/**
 * The variety a name is taken by under one product of the orchard (P:16601): any of its sorts, on or off (as Q220 a),
 * or a base sort of that product (`sortsByProduct` and the base rows, both names); an edit skips its own row.
 */
function sameProductMatch(farmId: string, productId: string, name: string, except?: VarietyRecord) {
  const key = nameKey(name);
  const own = VARIETIES.find(
    (item) =>
      item.id !== except?.id &&
      isLive(item) &&
      item.farmId === farmId &&
      item.productId === productId &&
      keysOf(item).includes(key),
  );
  if (own) return { name: shownName(own), active: own.active };
  const productKey = productOf(productId)?.systemKey;
  const seed = BASE_VARIETIES.find(
    (item) =>
      item.key !== except?.systemKey &&
      item.product === productKey &&
      keysOf({ name: item.chip, fullName: item.fullName }).includes(key),
  );
  return seed ? { name: seed.fullName ?? seed.chip, active: true } : null;
}

/** The name is taken under another product: a sort of this orchard or a base sort (P:16602, owner QS-005 a). */
function otherProductTaken(farmId: string, productId: string, name: string) {
  const key = nameKey(name);
  const productKey = productOf(productId)?.systemKey;
  return (
    VARIETIES.some(
      (item) =>
        item.farmId === farmId &&
        item.productId !== productId &&
        isLive(item) &&
        keysOf(item).includes(key),
    ) ||
    BASE_VARIETIES.some(
      (item) =>
        item.product !== productKey &&
        keysOf({ name: item.chip, fullName: item.fullName }).includes(key),
    )
  );
}

const tooShort = (name: string) =>
  name.length < 2
    ? apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } })
    : null;
const duplicateError = (existing: { name: string; active: boolean }, attempted: string) =>
  apiError(422, 'VALIDATION', 'Variety name exists for this product', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing, attempted },
  });

const findVariety = (request: Request, id: unknown) =>
  VARIETIES.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));
const plantingsOf = (variety: VarietyRecord) =>
  db.plantings.filter((planting) => planting.varietyId === variety.id);

export const varietiesHandlers = [
  // The orchard's varieties (S10:57) with the registry fields; no `farmId` = the merge of the held orchards.
  http.get(`${v1}/varieties`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
    if (denied) return denied;
    const asked = new URL(request.url).searchParams.get('farmId');
    if (asked) {
      const rows = ordered(VARIETIES.filter((item) => item.farmId === asked));
      return paged(listed(request, rows, shownName).map(view), request);
    }
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    return paged(
      merged(VARIETIES.filter((item) => held.has(item.farmId) && isLive(item))),
      request,
    );
  }),

  // Registry 3.10: POST /v1/varieties (Sahib, Menecer), from «Yeni sort» and the planting drawer «Digər sort…» (AN-33,
  // AN-219). A name taken under another product is saved as «{name} ({product})» (owner QS-005 a, Q232 a, planned).
  http.post(`${v1}/varieties`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) {
      return apiError(422, 'VALIDATION', z.prettifyError(body.error), {
        details: { field: 'name' },
      });
    }
    const { farmId, productId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const product = PRODUCTS.find((item) => item.id === productId && item.farmId === farmId);
    if (!product) return apiError(422, 'VALIDATION', 'Unknown product', { rule: '3.10.5-fk' });
    const typed = body.data.name.trim();
    const bad = tooShort(typed);
    if (bad) return bad;
    // The planting drawer (Q275 a): a name an active sort of this product answers to (chip or full name) is that sort.
    if (body.data.reuseExisting) {
      const key = nameKey(typed);
      const own = VARIETIES.find(
        (item) =>
          item.farmId === farmId &&
          item.productId === productId &&
          item.active &&
          keysOf(item).includes(key),
      );
      if (own) return ok({ ...view(own), renamedFrom: null, existing: true });
    }
    const same = sameProductMatch(farmId, productId, typed);
    if (same) return duplicateError(same, typed);
    const renamed = otherProductTaken(farmId, productId, typed);
    const name = renamed ? `${typed} (${product.name.toLocaleLowerCase('az')})` : typed;
    if (renamed) {
      const suffixed = sameProductMatch(farmId, productId, name);
      if (suffixed) return duplicateError(suffixed, name);
    }
    const created: VarietyRecord = {
      ...userVariety(farmId, productId, name),
      ripen: trimmed(body.data.ripen),
      keep: trimmed(body.data.keep),
    };
    VARIETIES.push(created);
    return ok({ ...view(created), renamedFrom: renamed ? typed : null }, 201);
  }),

  // A base sort takes ripen / keep only (empty or the seed value = back to the seed, Q229 a); a user sort its four
  // fields with the create's same-product rule (Q231 a: no suffix on a rename); `active` per orchard (Q226 a).
  http.patch(`${v1}/varieties/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Variety was changed by someone else');
    }
    const { active, name: typedName, productId, ripen, keep } = body.data;
    const seed = baseOf(current);
    if (seed && (typedName !== undefined || productId !== undefined)) {
      return apiError(422, 'VALIDATION', 'Base variety');
    }
    const name = typedName?.trim() ?? current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    const product = productId ?? current.productId;
    if (!PRODUCTS.some((item) => item.id === product && item.farmId === current.farmId)) {
      return apiError(422, 'VALIDATION', 'Unknown product', { rule: '3.10.5-fk' });
    }
    const existing = sameProductMatch(current.farmId, product, name, current);
    if (existing) return duplicateError(existing, name);
    const own = (value: string | null | undefined, fallback: string | null | undefined) => {
      const next = trimmed(value);
      return seed && next === (fallback ?? null) ? null : next;
    };
    Object.assign(current, {
      name,
      productId: product,
      ripen: ripen === undefined ? current.ripen : own(ripen, seed?.ripen),
      keep: keep === undefined ? current.keep : own(keep, seed?.keep),
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current));
  }),

  // One colour per sort name for the organisation (owner Q228 a, planned): every held orchard's sort of that name.
  http.put(`${v1}/varieties/:id/color`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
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

  // B3 (owner Q230 b): a sort plantings hold is soft-deleted (they keep its id and name), a free one removed.
  http.delete(`${v1}/varieties/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base variety');
    if (plantingsOf(current).length > 0) softDelete(current);
    else VARIETIES.splice(VARIETIES.indexOf(current), 1);
    return noContent();
  }),

  http.get(`${v1}/varieties/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    return ok({ linkedCount: plantingsOf(current).length, blocked: false });
  }),

  // «Əkmə qeydləri» of the detail (P:9879-9881): plantings of this sort and their kvartals, by id (Q230 a).
  http.get(`${v1}/varieties/:id/usage`, ({ request, params }) => {
    const denied = guard(request, ALL_ROLES);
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
