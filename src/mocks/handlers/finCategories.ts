import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { isLive, softDelete } from '../db';
import { FINANCE_CATEGORIES, type FinanceCategoryRecord } from '../finance';
import { apiError, noContent, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { categoryUsage } from './finance';
import { nameKey, similarTo } from '../names';

// Mock of «Reyestr › Maliyyə kateqoriyaları» (AN-239 .. AN-244), planned on owner Q261 .. Q270 «Tövsiyəm» and the
// backend vault 3.10-registry.md: rights :59-60 (Sahib Y D S, Mühasib Y D S³, Menecer Y D; no screen for Aqronom /
// Operator), system rows :33, one name per orchard across the tips :93.
const base = `${env.apiBaseUrl}/v1/fin-categories`;
const READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];
/** The tab's tips: «Kanal» is hidden since 12.A (owner Q263 a), system rows are the backend's own. */
const TAB_KINDS = new Set(['INCOME', 'EXPENSE', 'CAPEX']);

const kindSchema = z.enum(['INCOME', 'EXPENSE', 'CAPEX']);
const createSchema = z.object({ farmId: z.string(), kind: kindSchema, name: z.string() });
const updateSchema = z.object({
  name: z.string().optional(),
  active: z.boolean().optional(),
  updatedAt: z.string(),
});

const tabRows = (farmIds: Set<string>) =>
  FINANCE_CATEGORIES.filter(
    (row) => farmIds.has(row.farmId) && TAB_KINDS.has(row.kind) && isLive(row),
  );

/** Base rows first in their seed order, then the user rows by creation (P:9767). */
const ordered = (rows: FinanceCategoryRecord[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));

/**
 * «Bütün bağlar» (AN-5): the orchards' rows merged by name + tip; a merged row is active while any orchard has it on (the
 * switch stays per orchard, as the loss reasons, Q273 a); `farmId` null.
 */
function merged(rows: FinanceCategoryRecord[]) {
  const seen = new Map<string, FinanceCategoryRecord>();
  for (const row of ordered(rows)) {
    const key = `${row.kind}|${row.name}`;
    const first = seen.get(key);
    seen.set(key, first ? { ...first, active: first.active || row.active } : row);
  }
  return [...seen.values()].map((row) => ({ ...row, farmId: null }));
}

/**
 * A row of the orchard with the same folded name (`_nrmNm`, P:7747), of any tip, on or off (vault 3.10-registry.md:93:
 * one name per orchard across the tips; owner Q264 a); a rename skips its own row.
 */
const duplicateOf = (farmId: string, name: string, exceptId?: string) =>
  FINANCE_CATEGORIES.find(
    (row) =>
      row.farmId === farmId &&
      row.id !== exceptId &&
      isLive(row) &&
      nameKey(row.name) === nameKey(name),
  );

const duplicateError = (existing: FinanceCategoryRecord) =>
  apiError(422, 'VALIDATION', 'Finance category exists', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: {
        id: existing.id,
        name: existing.name,
        kind: existing.kind,
        active: existing.active,
      },
    },
  });

const tooShort = (name: string) =>
  name.length < 2 ? apiError(422, 'VALIDATION', 'Name too short') : null;

/** A row of an orchard the user holds. */
const findRow = (request: Request, id: unknown) => {
  const row = FINANCE_CATEGORIES.find(
    (item) => item.id === id && TAB_KINDS.has(item.kind) && isLive(item),
  );
  return row && holdsFarm(request, row.farmId) ? row : undefined;
};

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

export const finCategoriesHandlers = [
  http.get(base, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const rows = tabRows(new Set(farms.map((farm) => farm.id)));
    const params = new URL(request.url).searchParams;
    const asked = askedFarmId(request);
    const typed = params.get('similarTo');
    if (typed !== null) {
      const own = rows.filter((row) => row.farmId === asked);
      return paged(
        similarTo(own, typed, (row) => row.name),
        request,
      );
    }
    // A paged list (openapi), as every catalogue list the shared frame reads (BW8b1).
    return paged(asked ? ordered(rows) : merged(rows), request);
  }),

  // From the registry tab and the drawers' quick / full add (AN-240, AN-242: every finance category writer).
  http.post(base, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = duplicateOf(body.data.farmId, name);
    if (existing) return duplicateError(existing);
    const created: FinanceCategoryRecord = {
      id: `fc-${body.data.farmId}-u-${crypto.randomUUID()}`,
      farmId: body.data.farmId,
      name,
      kind: body.data.kind,
      systemKey: null,
      statusLocked: false,
      active: true,
      updatedAt: new Date().toISOString(),
    };
    FINANCE_CATEGORIES.push(created);
    return ok(created, 201);
  }),

  // A rename of a user row of any tip (owner Q261 a), or the switch; a base row keeps its name, a system row its status.
  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findRow(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Finance category not found');
    const renames = body.data.name !== undefined && body.data.name.trim() !== current.name;
    if (renames && current.systemKey) return apiError(422, 'VALIDATION', 'Base category');
    if (body.data.active === false && current.statusLocked) {
      return apiError(422, 'VALIDATION', 'System category');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Finance category was changed by someone else');
    }
    const name = body.data.name?.trim() ?? current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = duplicateOf(current.farmId, name, current.id);
    if (existing) return duplicateError(existing);
    Object.assign(current, {
      name,
      active: body.data.active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(current);
  }),

  // B3 (owner Q282 b): a user row records use is soft-deleted (they keep its id and name), a free one removed.
  http.delete(`${base}/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findRow(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Finance category not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base category');
    if (categoryUsage(current.id, current.farmId).recordCount > 0) softDelete(current);
    else FINANCE_CATEGORIES.splice(FINANCE_CATEGORIES.indexOf(current), 1);
    return noContent();
  }),

  // «Qeydlər» of the detail (P:9911-9913): the orchard's live records of the category (AN-243, Q269 a).
  http.get(`${base}/:id/usage`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const current = findRow(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Finance category not found');
    return ok(categoryUsage(current.id, current.farmId));
  }),

  // The same count as the detail (Q269 a); a used row warns, never blocks (Q282 b, B3).
  http.get(`${base}/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findRow(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Finance category not found');
    return ok({
      linkedCount: categoryUsage(current.id, current.farmId).recordCount,
      blocked: false,
    });
  }),
];
