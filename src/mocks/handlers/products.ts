import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { ProductCategory } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS, type ProductRecord } from '../fixtures';
import { VARIETIES } from '../plantings';
import { apiError, noContent, ok, page } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › Məhsullar» and its product categories (AN-214 .. AN-217), planned on the «Tövsiyəm» line of owner
// Q216 .. Q224 and Q274. `GET /v1/products` is the one product list: the registry tab and every picker read it.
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

const fieldsSchema = z.object({
  name: z.string(),
  categoryId: z.string().nullable(),
  newCategory: z.string().nullable(),
  unit: z.string().nullable(),
});
const createSchema = fieldsSchema.extend({ farmId: z.string() });
const updateSchema = fieldsSchema
  .partial()
  .extend({ active: z.boolean().optional(), updatedAt: z.string() });
const categorySchema = z.object({ name: z.string() });
const categoryUpdateSchema = categorySchema.extend({ updatedAt: z.string() });

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const tooShort = (name: string) =>
  name.length < 2 ? apiError(422, 'VALIDATION', 'Name too short') : null;
const clashDetails = (existing: { name: string; active: boolean }) => ({
  details: { field: 'name', existing: { name: existing.name, active: existing.active } },
});
// A product name clash is 422 rule 3.10.5-unique (3.10-registry.md:93, owner Q219 a / Q220 a). A category keeps 409
// DUPLICATE: the vault answers «422 yox — mövcuda yönəlir» there (:93), its form is an open question (MORNING_QUESTIONS).
const duplicateError = (existing: { name: string; active: boolean }) =>
  apiError(422, 'VALIDATION', 'Name exists', { rule: '3.10.5-unique', ...clashDetails(existing) });
const categoryDuplicateError = (existing: { name: string; active: boolean }) =>
  apiError(409, 'DUPLICATE', 'Name exists', clashDetails(existing));

/** Live sorts of a product (P:7973): its varieties in their order, switched-off ones left out. */
const varietyNamesOf = (productId: string) =>
  VARIETIES.filter((item) => item.productId === productId && item.active).map((item) => item.name);

const categoryOf = (id: string) => db.productCategories.find((item) => item.id === id);

const view = (product: ProductRecord) => ({
  id: product.id,
  farmId: product.farmId,
  name: product.name,
  lifespanYears: product.lifespanYears,
  active: product.active,
  category: { id: product.categoryId, name: categoryOf(product.categoryId)?.name ?? '' },
  unit: product.unit,
  systemKey: product.systemKey,
  updatedAt: product.updatedAt,
  varietyNames: varietyNamesOf(product.id),
});

/** Base rows first, then user rows by creation (P:9809). */
const ordered = (rows: ProductRecord[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));

/**
 * «Bütün bağlar» (AN-5): the orchards' rows merged by name (P:7642); sorts joined without repeats; active while any
 * orchard has it on (as the loss reasons, owner Q273 a, planned).
 */
function merged(rows: ProductRecord[]) {
  const byName = new Map<string, ReturnType<typeof view>>();
  for (const row of ordered(rows)) {
    const seen = byName.get(row.name);
    const next = view(row);
    byName.set(
      row.name,
      seen
        ? {
            ...seen,
            active: seen.active || next.active,
            varietyNames: [...new Set([...seen.varietyNames, ...next.varietyNames])],
          }
        : next,
    );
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

/**
 * A product whose folded name (`_nrmNm`, P:7747) is taken in this orchard: any of its products, on or off (owner
 * Q220 a), or a base product of any orchard (the prototype's `sortsByProduct` keys, P:16578; Q216 a); a rename skips
 * its own row (Q219 a).
 */
const productMatch = (farmId: string, name: string, exceptId?: string) =>
  PRODUCTS.find(
    (product) =>
      product.id !== exceptId &&
      isLive(product) &&
      (product.farmId === farmId || product.systemKey !== null) &&
      nameKey(product.name) === nameKey(name),
  );

/** Any category, base or user, with the folded name (P:16576; a rename skips its own row, Q219 a). */
const categoryMatch = (name: string, exceptId?: string) =>
  db.productCategories.find(
    (item) => item.id !== exceptId && isLive(item) && nameKey(item.name) === nameKey(name),
  );

/**
 * The category of a product write: a picked id, or a typed name matched by the folded name (owner Q218 a, planned;
 * the prototype matched the case only, P:16581) or created as a user category.
 */
function categoryFor(body: {
  categoryId?: string | null | undefined;
  newCategory?: string | null | undefined;
}): { id: string; error?: never } | { id?: never; error: Response } {
  if (body.newCategory != null) {
    const name = body.newCategory.trim();
    const bad = tooShort(name);
    if (bad) return { error: bad };
    const existing = categoryMatch(name);
    if (existing) return { id: existing.id };
    const created: ProductCategory = {
      id: `pc-${crypto.randomUUID()}`,
      name,
      systemKey: null,
      active: true,
      updatedAt: new Date().toISOString(),
    };
    db.productCategories = [...db.productCategories, created];
    return { id: created.id };
  }
  const picked = body.categoryId == null ? undefined : categoryOf(body.categoryId);
  if (picked && isLive(picked)) return { id: picked.id };
  return { error: apiError(422, 'VALIDATION', 'Category required') };
}

const findProduct = (request: Request, id: unknown) =>
  PRODUCTS.find(
    (product) => product.id === id && isLive(product) && holdsFarm(request, product.farmId),
  );

const heldIds = (request: Request) => new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));

/** Records that hold the product's id: kvartals and sorts (owner Q274 b, B3: they warn, the delete is soft). */
const linkedToProduct = (product: ProductRecord) =>
  db.parcels.filter((parcel) => parcel.productId === product.id).length +
  VARIETIES.filter((item) => item.productId === product.id && isLive(item)).length;

const productsOfCategory = (id: string) =>
  PRODUCTS.filter((product) => product.categoryId === id && isLive(product)).length;
const liveCategory = (id: string) => {
  const category = categoryOf(id);
  return category && isLive(category) ? category : undefined;
};

const unitOf = (unit: string | null | undefined) => {
  const text = unit?.trim();
  return text ? text : null;
};

export const productsHandlers = [
  // The orchard's products (PLANTINGS_SPEC 6) with the registry fields; no `farmId` = the merge of the held orchards.
  http.get(`${v1}/products`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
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
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = productMatch(body.data.farmId, name);
    if (existing) {
      return duplicateError({
        name: existing.name,
        active: existing.farmId === body.data.farmId ? existing.active : true,
      });
    }
    const category = categoryFor(body.data);
    if (category.error) return category.error;
    const created: ProductRecord = {
      id: `prd-${crypto.randomUUID()}`,
      farmId: body.data.farmId,
      name,
      lifespanYears: null,
      active: true,
      systemKey: null,
      categoryId: category.id,
      unit: unitOf(body.data.unit),
      updatedAt: new Date().toISOString(),
    };
    PRODUCTS.push(created);
    return ok(view(created), 201);
  }),

  http.patch(`${v1}/products/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findProduct(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Product not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Product was changed by someone else');
    }
    const { active, updatedAt: _stamp, ...fields } = body.data;
    // A base product is switched, never renamed or edited (P:9724, P:10049).
    if (current.systemKey && Object.keys(fields).length > 0) {
      return apiError(422, 'VALIDATION', 'Base product');
    }
    const name = fields.name?.trim() ?? current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    // Only a write that names the product checks the name: a switch alone sends none, and a base product shares its
    // name with the base rows of the other orchards.
    const existing =
      fields.name === undefined ? undefined : productMatch(current.farmId, name, current.id);
    if (existing) return duplicateError(existing);
    const touchesCategory = 'categoryId' in fields || 'newCategory' in fields;
    const category = touchesCategory ? categoryFor(fields) : { id: current.categoryId };
    if (category.error) return category.error;
    Object.assign(current, {
      name,
      categoryId: category.id,
      unit: 'unit' in fields ? unitOf(fields.unit) : current.unit,
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current));
  }),

  // B3 (owner Q274 b): a product records hold is soft-deleted (they keep its id and name), a free one removed.
  http.delete(`${v1}/products/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findProduct(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Product not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base product');
    if (linkedToProduct(current) > 0) softDelete(current);
    else PRODUCTS.splice(PRODUCTS.indexOf(current), 1);
    return noContent();
  }),

  http.get(`${v1}/products/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findProduct(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Product not found');
    return ok({ linkedCount: linkedToProduct(current), blocked: false });
  }),

  // Kvartals of that product name in every held orchard (P:9906).
  http.get(`${v1}/products/:id/usage`, ({ request, params }) => {
    const denied = guard(request, ALL_ROLES);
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

  http.get(`${v1}/product-categories`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
    if (denied) return denied;
    // A paged list (openapi), as every catalogue list the shared frame reads (BW8b1).
    return paged(db.productCategories.filter(isLive), request);
  }),

  http.post(`${v1}/product-categories`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = categorySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = categoryMatch(name);
    if (existing) return categoryDuplicateError(existing);
    const created: ProductCategory = {
      id: `pc-${crypto.randomUUID()}`,
      name,
      systemKey: null,
      active: true,
      updatedAt: new Date().toISOString(),
    };
    db.productCategories = [...db.productCategories, created];
    return ok(created, 201);
  }),

  // A rename reaches every product of the category, in every orchard (they hold its id; owner Q223 a, planned).
  http.patch(`${v1}/product-categories/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = categoryUpdateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = liveCategory(String(params.id));
    if (!current) return apiError(404, 'NOT_FOUND', 'Category not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Category was changed by someone else');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base category');
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = categoryMatch(name, current.id);
    if (existing) return categoryDuplicateError(existing);
    const next = { ...current, name, updatedAt: nextStamp(current.updatedAt) };
    db.productCategories = db.productCategories.map((item) => (item.id === next.id ? next : item));
    return ok(next);
  }),

  // B3 (owner Q222 b; the prototype never blocks, P:9664-9665): products keep the id and the name (soft delete).
  http.delete(`${v1}/product-categories/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = liveCategory(String(params.id));
    if (!current) return apiError(404, 'NOT_FOUND', 'Category not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base category');
    if (productsOfCategory(current.id) > 0) softDelete(current);
    else db.productCategories = db.productCategories.filter((item) => item.id !== current.id);
    return noContent();
  }),

  http.get(`${v1}/product-categories/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = liveCategory(String(params.id));
    if (!current) return apiError(404, 'NOT_FOUND', 'Category not found');
    return ok({ linkedCount: productsOfCategory(current.id), blocked: false });
  }),
];
