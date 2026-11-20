import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS, productApiName, type ProductRecord } from '../fixtures';
import type { ProductCategoryRecord } from '../productCategories';
import { VARIETIES } from '../plantings';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › Məhsullar» and its product categories as openapi `/v1/products`, `/v1/product-categories` at
// 82533ed (BW8b2): DTOs `ProductResponseDTO`, `Create/UpdateProductRequestDTO`, `ProductCategoryResponseDTO`,
// `CreateProductCategoryRequestDTO`; both per orchard (owner Q223 b). `GET /v1/products` is the one product list: the
// registry tab and every picker read it. Not in the backend (BR-25, BR-30, BR-33): the product usage and delete impact,
// the category rename, delete and impact; the mock keeps serving them (contractDrift `pending`, owner Q494 a).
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
// Only the Owner deletes a product or a category: the vault rule of the other catalogue tabs (3.10-registry.md
// footnote ¹: Menecer S = YOX, owner 2026-09-24 §10; ³: the Accountant writes no other catalogue tab).
const DELETERS: readonly Role[] = ['OWNER'];

const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
  categoryId: z.string(),
  unitId: z.string().nullable().optional(),
  lifespanYears: z.number().int().nullable().optional(),
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  categoryId: z.string().optional(),
  unitId: z.string().nullable().optional(),
  active: z.boolean().optional(),
  lifespanYears: z.number().int().nullable().optional(),
});
const categoryCreateSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
});
const categoryUpdateSchema = z.object({ name: z.string(), updatedAt: z.string() });

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const tooShort = (name: string) =>
  name.length < 2 ? apiError(422, 'VALIDATION', 'Name too short') : null;
// A product name clash is 422 rule 3.10.5-unique (openapi); the backend sends no `details` yet (BR-26), the mock keeps
// the row as a BR-pending extra. A category rename (BR-33, not in the backend) keeps the mock's 409 DUPLICATE.
const duplicateError = (existing: { name: string; active: boolean }) =>
  apiError(422, 'VALIDATION', 'Name exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing: { name: existing.name, active: existing.active } },
  });
const categoryDuplicateError = (existing: { name: string }) =>
  apiError(409, 'DUPLICATE', 'Name exists', {
    details: { field: 'name', existing: { name: existing.name, active: true } },
  });
/** A category or unit that is not a live, active row of the farm (openapi rule 3.10.5-fk, `details.field`). */
const notOfFarm = (field: string) =>
  apiError(422, 'VALIDATION', `${field} is not a live row of the farm`, {
    rule: '3.10.5-fk',
    details: { field },
  });

const view = (product: ProductRecord) => ({
  id: product.id,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  farmId: product.farmId,
  systemKey: product.systemKey,
  name: productApiName(product),
  categoryId: product.categoryId,
  unitId: product.unitId,
  lifespanYears: product.lifespanYears,
  active: product.active,
});

const categoryView = (category: ProductCategoryRecord): ProductCategoryRecord => ({
  id: category.id,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
  farmId: category.farmId,
  systemKey: category.systemKey,
  name: category.name,
});

/** Base rows first, then user rows by creation (P:9809). */
const ordered = (rows: ProductRecord[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));

/**
 * «Bütün bağlar» (AN-5; the backend refuses `farmId=all` until BR-05): the orchards' rows merged by name (P:7642);
 * active while any orchard has it on (as the loss reasons, owner Q273 a).
 */
function merged(rows: ProductRecord[]) {
  const byName = new Map<string, ReturnType<typeof view>>();
  for (const row of ordered(rows)) {
    const seen = byName.get(row.name);
    const next = view(row);
    byName.set(row.name, seen ? { ...seen, active: seen.active || next.active } : next);
  }
  return [...byName.values()];
}

/**
 * A product of the orchard with the same folded name, on or off (the backend's unique key, owner Q220 a, Q451 b), or
 * a system product of any orchard (the backend seeds the five on every farm, Q216 a; the mock's owner data does not);
 * a rename skips its own row (Q219 a). The answered name only, as the backend (a system label is the app's check,
 * Q498 a).
 */
const productMatch = (farmId: string, name: string, exceptId?: string) =>
  PRODUCTS.find(
    (product) =>
      product.id !== exceptId &&
      isLive(product) &&
      (product.farmId === farmId || product.systemKey !== null) &&
      nameKey(productApiName(product)) === nameKey(name),
  );

/** The 422 of a taken name: a switched-off row only counts as off in this orchard. */
const takenBy = (farmId: string, existing: ProductRecord) =>
  duplicateError({
    name: productApiName(existing),
    active: existing.farmId === farmId ? existing.active : true,
  });

/** A category of the orchard with the same folded name (a rename skips its own row, Q219 a). */
const categoryMatch = (farmId: string, name: string, exceptId?: string) =>
  db.productCategories.find(
    (item) =>
      item.farmId === farmId &&
      item.id !== exceptId &&
      isLive(item) &&
      nameKey(item.name) === nameKey(name),
  );

const findProduct = (request: Request, id: unknown) =>
  PRODUCTS.find(
    (product) => product.id === id && isLive(product) && holdsFarm(request, product.farmId),
  );
const findCategory = (id: unknown) =>
  db.productCategories.find((item) => item.id === id && isLive(item));

/** A live category of the farm, and an active unit (units are organisation-wide, BW8b1). */
const categoryOfFarm = (farmId: string, id: string) => findCategory(id)?.farmId === farmId;
const activeUnit = (id: string | null | undefined) =>
  id == null || db.units.some((unit) => unit.id === id && unit.active);

const heldIds = (request: Request) => new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));

/** Records that hold the product's id: kvartals and sorts (owner Q274 b, B3: they warn, the delete is soft). */
const linkedToProduct = (product: ProductRecord) =>
  db.parcels.filter((parcel) => parcel.productId === product.id).length +
  VARIETIES.filter((item) => item.productId === product.id && isLive(item)).length;

const productsOfCategory = (id: string) =>
  PRODUCTS.filter((product) => product.categoryId === id && isLive(product)).length;

export const productsHandlers = [
  // The orchard's products (PLANTINGS_SPEC 6); `farmId=all` = the merge of the held orchards (the guard asks a farmId).
  http.get(`${v1}/products`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const asked = askedFarmId(request);
    if (asked) {
      return paged(
        listed(request, ordered(PRODUCTS.filter((product) => product.farmId === asked))).map(view),
        request,
      );
    }
    const held = heldIds(request);
    return paged(merged(PRODUCTS.filter((item) => held.has(item.farmId) && isLive(item))), request);
  }),

  http.post(`${v1}/products`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the product it created» (openapi).
    const retry = findProduct(request, db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry), 201);
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = productMatch(farmId, name);
    if (existing) return takenBy(farmId, existing);
    if (!categoryOfFarm(farmId, body.data.categoryId)) return notOfFarm('categoryId');
    if (!activeUnit(body.data.unitId)) return notOfFarm('unitId');
    const now = new Date().toISOString();
    const created: ProductRecord = {
      id: `prd-${crypto.randomUUID()}`,
      farmId,
      name,
      lifespanYears: body.data.lifespanYears ?? null,
      active: true,
      systemKey: null,
      categoryId: body.data.categoryId,
      unitId: body.data.unitId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    PRODUCTS.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created), 201);
  }),

  http.patch(`${v1}/products/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findProduct(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Product not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Product was changed by someone else');
    }
    const { active, updatedAt: _stamp, farmId: _farm, ...fields } = body.data;
    // A system product is switched, never renamed or edited (P:9724, P:10049; openapi 422 3.10.5-system).
    if (current.systemKey && Object.keys(fields).length > 0) {
      return apiError(422, 'VALIDATION', 'System product', { rule: '3.10.5-system' });
    }
    const name = fields.name?.trim() ?? current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    const existing =
      fields.name === undefined ? undefined : productMatch(current.farmId, name, current.id);
    if (existing) return takenBy(current.farmId, existing);
    if (fields.categoryId !== undefined && !categoryOfFarm(current.farmId, fields.categoryId)) {
      return notOfFarm('categoryId');
    }
    if (fields.unitId !== undefined && !activeUnit(fields.unitId)) return notOfFarm('unitId');
    Object.assign(current, {
      name,
      categoryId: fields.categoryId ?? current.categoryId,
      unitId: fields.unitId === undefined ? current.unitId : fields.unitId,
      lifespanYears:
        fields.lifespanYears === undefined ? current.lifespanYears : fields.lifespanYears,
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current));
  }),

  // B3 (owner Q274 b): a product records hold is soft-deleted (they keep its id and name), a free one removed. 200
  // with the row as it was deleted (openapi); a system product is never deleted (422 R-33).
  http.delete(`${v1}/products/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findProduct(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Product not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'System product', { rule: 'R-33' });
    const gone = view(current);
    if (linkedToProduct(current) > 0) softDelete(current);
    else PRODUCTS.splice(PRODUCTS.indexOf(current), 1);
    return ok(gone);
  }),

  http.get(`${v1}/products/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findProduct(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Product not found');
    return ok({ linkedCount: linkedToProduct(current), blocked: false });
  }),

  // Kvartals of that product in every held orchard (P:9906; the product's own record name, as the seed parcels store it).
  http.get(`${v1}/products/:id/usage`, async ({ request, params }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const current = findProduct(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Product not found');
    const held = heldIds(request);
    const parcels = db.parcels.filter(
      (parcel) =>
        parcel.status === 'ACTIVE' &&
        held.has(parcel.farmId) &&
        PRODUCTS.find((product) => product.id === parcel.productId)?.name === current.name,
    ).length;
    return ok({ parcels });
  }),

  // The orchard's categories, system rows first (P:16329), then the orchard's own by creation; `farmId=all` = every
  // held orchard's rows (not merged: each orchard's products hold their own category ids).
  http.get(`${v1}/product-categories`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const asked = askedFarmId(request);
    const farms = asked ? new Set([asked]) : heldIds(request);
    const rows = db.productCategories
      .filter((item) => farms.has(item.farmId) && isLive(item))
      .toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));
    return paged(rows.map(categoryView), request);
  }),

  // A name the farm already has, in any case, returns that category (openapi, resolved Q345 b).
  http.post(`${v1}/product-categories`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = categoryCreateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    const retry = findCategory(db.createdByClient.get(clientUuid));
    if (retry) return ok(categoryView(retry), 201);
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = categoryMatch(farmId, name);
    if (existing) return ok(categoryView(existing), 201);
    const now = new Date().toISOString();
    const created: ProductCategoryRecord = {
      id: `pc-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
      farmId,
      systemKey: null,
      name,
    };
    db.productCategories = [...db.productCategories, created];
    db.createdByClient.set(clientUuid, created.id);
    return ok(created, 201);
  }),

  // Not in the backend (BR-33). A rename reaches the orchard's products of the category (they hold its id).
  http.patch(`${v1}/product-categories/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = categoryUpdateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findCategory(params.id);
    if (!current || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Category not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Category was changed by someone else');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'System category');
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = categoryMatch(current.farmId, name, current.id);
    if (existing) return categoryDuplicateError(existing);
    const next = { ...current, name, updatedAt: nextStamp(current.updatedAt) };
    db.productCategories = db.productCategories.map((item) => (item.id === next.id ? next : item));
    return ok(categoryView(next));
  }),

  // Not in the backend (BR-33 extension). B3 (owner Q222 b; the prototype never blocks, P:9664-9665): products keep the
  // id and the name (soft delete).
  http.delete(`${v1}/product-categories/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(params.id);
    if (!current || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Category not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'System category', { rule: 'R-33' });
    if (productsOfCategory(current.id) > 0) softDelete(current);
    else db.productCategories = db.productCategories.filter((item) => item.id !== current.id);
    return ok(categoryView(current));
  }),

  http.get(`${v1}/product-categories/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(params.id);
    if (!current || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Category not found');
    }
    return ok({ linkedCount: productsOfCategory(current.id), blocked: false });
  }),
];
