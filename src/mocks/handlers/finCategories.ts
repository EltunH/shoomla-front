import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db, isLive, keepWrittenName, softDelete } from '../db';
import { FINANCE_CATEGORIES, type FinanceCategoryRecord } from '../finance';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, guardFinanceRead, heldFarmsOf, holdsFarm } from '../session';
import { categoryUsage } from './finance';
import { nameKey, similarTo } from '../names';

// Mock of «Reyestr › Maliyyə kateqoriyaları» as openapi `/v1/fin-categories` at 82533ed (BW8b3): DTOs
// `FinCategoryResponseDTO`, `CreateFinCategoryRequestDTO`, `UpdateFinCategoryRequestDTO`. Rights: vault
// 3.10-registry.md:59-60 (Sahib Y D S, Mühasib Y D S³, Menecer Y D; no screen for Aqronom / Operator). The records keep
// the az names and kinds the finance mock reads (`/finance/categories`, decision D-1, BW8j); this endpoint answers a
// base row's backend key and English name. Usage and delete impact are not in the backend (BR-30, BR-25): the mock keeps
// serving them (contractDrift `pending`, owner Q494 a).
const base = `${env.apiBaseUrl}/v1/fin-categories`;
const READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

/**
 * The backend's English names of its base rows (BE registry-seed.constant.ts:127-151; verified for LABOUR «Labour»,
 * openapi example, only), by the mock's key; `TRADE_GOODS` is the backend's `PURCHASED_GOODS`.
 */
const API_NAMES: Record<string, string> = {
  CROP_SALES: 'Crop sales',
  SERVICES: 'Services',
  OPERATIONS: 'Operations',
  UTILITIES: 'Utilities',
  LABOUR: 'Labour',
  REPAIRS: 'Repairs',
  TRANSPORT: 'Transport',
  PACKAGING: 'Packaging',
  LOGISTICS: 'Logistics',
  MATERIAL_PURCHASE: 'Material purchase',
  WELL_WATER: 'Well / water infrastructure',
  EARTHWORKS: 'Earthworks (levelling, roads)',
  TRELLIS_INSTALL: 'Trellis installation — contractor',
  ORCHARD_PLANTING_LABOUR: 'Orchard planting labour — contractor',
  MACHINERY: 'Machinery (tractor, sprayer…)',
  BUILDINGS: 'Buildings (store, fence…)',
  FUEL: 'Fuel',
  MONTHLY_SALARY: 'Monthly salary',
  TRADE_GOODS: 'Purchased goods (for resale)',
};
const API_KEYS: Record<string, string> = { TRADE_GOODS: 'PURCHASED_GOODS' };
/** «A locked system row: it cannot be deactivated either» (BE registry.constant.ts:57-60). */
const LOCKED = new Set(['LABOUR', 'ORCHARD_PLANTING_LABOUR', 'MONTHLY_SALARY']);

const apiName = (row: FinanceCategoryRecord) =>
  (row.systemKey && API_NAMES[row.systemKey]) || row.name;
const apiKey = (row: FinanceCategoryRecord) =>
  row.systemKey && (API_KEYS[row.systemKey] ?? row.systemKey);
const isLocked = (row: FinanceCategoryRecord) => LOCKED.has(apiKey(row) ?? '');

/** The row as openapi `FinCategoryResponseDTO`: a base row by its English name; a SYSTEM row is an expense. */
const view = (row: FinanceCategoryRecord) => ({
  id: row.id,
  createdAt: row.createdAt ?? row.updatedAt,
  updatedAt: row.updatedAt,
  farmId: row.farmId,
  systemKey: apiKey(row),
  name: apiName(row),
  type: row.kind === 'SYSTEM' ? 'EXPENSE' : row.kind,
  active: row.active,
  locked: isLocked(row),
  machineCostClass: null,
});

const typeSchema = z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CHANNEL']);
const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
  type: typeSchema,
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  type: typeSchema.optional(),
  active: z.boolean().optional(),
  machineCostClass: z.enum(['FUEL', 'REPAIR']).nullable().optional(),
});

/**
 * The tab's rows of the orchards: every live row the backend has (a SYSTEM row as an expense) but the tara mock's own
 * per-type rows (`Tara — {type}`, handlers/tara.ts: the backend has one TARA row, D-1).
 */
const listedRows = (farmIds: Set<string>) =>
  FINANCE_CATEGORIES.filter(
    (row) => farmIds.has(row.farmId) && row.systemKey !== 'TARA' && isLive(row),
  );

/** Base rows first in their seed order, then the user rows by creation (P:9767). */
const ordered = (rows: FinanceCategoryRecord[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === null) - Number(b.systemKey === null));

/**
 * «Bütün bağlar» (AN-5): the orchards' rows merged by name + type; a merged row is active while any orchard has it on
 * (the switch stays per orchard, as the loss reasons, Q273 a).
 */
function merged(rows: FinanceCategoryRecord[]) {
  const seen = new Map<string, ReturnType<typeof view>>();
  for (const row of ordered(rows)) {
    const shown = view(row);
    const key = `${shown.type}|${shown.name}`;
    const first = seen.get(key);
    seen.set(key, first ? { ...first, active: first.active || row.active } : shown);
  }
  return [...seen.values()];
}

/**
 * A row of the orchard with the same folded stored name (the backend's unique key, owner Q451 b), of any type, on or
 * off («a name the farm already has, in any case and of any type», openapi; only a sales channel does not hold its
 * name); a rename skips its own row. A base row's az label is the app's check (owner Q498 a).
 */
const duplicateOf = (farmId: string, name: string, exceptId?: string) =>
  FINANCE_CATEGORIES.find(
    (row) =>
      row.farmId === farmId &&
      row.id !== exceptId &&
      row.kind !== 'CHANNEL' &&
      isLive(row) &&
      nameKey(apiName(row)) === nameKey(name),
  );

// 3.10.5-unique; the backend sends no `details` yet (BR-26), the mock keeps the row as a BR-26 extra.
const duplicateError = (existing: FinanceCategoryRecord) =>
  apiError(422, 'VALIDATION', 'Finance category exists', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: {
        id: existing.id,
        name: existing.name,
        // The row's `type`, as `view` answers it (a SYSTEM row is an expense; FF-b-2).
        kind: view(existing).type,
        active: existing.active,
      },
    },
  });

const tooShort = (name: string) =>
  name.length < 2 ? apiError(422, 'VALIDATION', 'Name too short') : null;
const channelError = () =>
  apiError(422, 'VALIDATION', 'The sales channel is gone', { rule: '3.10.5-channel' });

/** A listed row of an orchard the user holds. */
const findRow = (request: Request, id: unknown) => {
  const row = FINANCE_CATEGORIES.find(
    (item) => item.id === id && item.systemKey !== 'TARA' && isLive(item),
  );
  return row && holdsFarm(request, row.farmId) ? row : undefined;
};

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

export const finCategoriesHandlers = [
  // `type` narrows to one type; a sales channel is listed only when asked for (hidden since 12.A, owner Q263 a).
  http.get(base, async ({ request }) => {
    // A role raised to Maliyyə «Baxır» reads them for that screen (BG1b G-28).
    const denied = await guardFinanceRead(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    const params = new URL(request.url).searchParams;
    const type = params.get('type');
    // openapi `active`: the finance pickers read the switched-on rows only (BW8j3).
    const active = params.get('active');
    const rows = listedRows(new Set(farms.map((farm) => farm.id))).filter(
      (row) =>
        (type ? view(row).type === type : row.kind !== 'CHANNEL') &&
        (active === null || row.active === (active === 'true')),
    );
    const asked = askedFarmId(request);
    const typed = params.get('similarTo');
    if (typed !== null) {
      const own = rows.filter((row) => row.farmId === asked);
      return paged(similarTo(own, typed, apiName).map(view), request);
    }
    // A paged list (openapi), as every catalogue list the shared frame reads (BW8b1).
    return paged(asked ? ordered(rows).map(view) : merged(rows), request);
  }),

  // From the registry tab and the drawers' quick / full add (AN-240, AN-242: every finance category writer).
  http.post(base, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId))
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the category it created» (openapi).
    const retry = FINANCE_CATEGORIES.find(
      (row) => row.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (retry) return ok(view(retry), 201);
    if (body.data.type === 'CHANNEL') return channelError();
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = duplicateOf(body.data.farmId, name);
    if (existing) return duplicateError(existing);
    const now = new Date().toISOString();
    const created: FinanceCategoryRecord = {
      id: `fc-${body.data.farmId}-u-${crypto.randomUUID()}`,
      farmId: body.data.farmId,
      name,
      kind: body.data.type,
      systemKey: null,
      statusLocked: false,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    FINANCE_CATEGORIES.push(created);
    db.createdByClient.set(body.data.clientUuid, created.id);
    return ok(view(created), 201);
  }),

  // A rename of a user row of any tip (owner Q261 a), or the switch; a base row keeps its name (422 3.10.5-system), a
  // locked row its status.
  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findRow(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Finance category not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Finance category was changed by someone else');
    }
    if (body.data.type === 'CHANNEL') return channelError();
    const renames = body.data.name !== undefined && body.data.name.trim() !== apiName(current);
    if ((renames || body.data.type !== undefined) && current.systemKey) {
      return apiError(422, 'VALIDATION', 'Base category', { rule: '3.10.5-system' });
    }
    if (body.data.active === false && isLocked(current)) {
      return apiError(422, 'VALIDATION', 'Locked category', { rule: 'R-c' });
    }
    const name = renames ? (body.data.name ?? '').trim() : current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    if (renames) {
      const existing = duplicateOf(current.farmId, name, current.id);
      if (existing) return duplicateError(existing);
    }
    if (name !== current.name) keepWrittenName(current.id, current.name);
    Object.assign(current, {
      name,
      kind: body.data.type ?? current.kind,
      active: body.data.active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current));
  }),

  // B3 (owner Q282 b): a user row records use is soft-deleted (they keep its id and name), a free one removed. 200 with
  // the row as it was deleted (openapi); a base row is never deleted (422 R-33).
  http.delete(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS, { toggle: 'registry.DELETE' });
    if (denied) return denied;
    const current = findRow(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Finance category not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base category', { rule: 'R-33' });
    const deleted = view(current);
    if (categoryUsage(current.id, current.farmId).recordCount > 0) softDelete(current);
    else FINANCE_CATEGORIES.splice(FINANCE_CATEGORIES.indexOf(current), 1);
    return ok(deleted);
  }),

  // «Qeydlər» of the detail (P:9911-9913): the orchard's live records of the category (AN-243, Q269 a).
  http.get(`${base}/:id/usage`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const current = findRow(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Finance category not found');
    return ok(categoryUsage(current.id, current.farmId));
  }),

  // The same count as the detail (Q269 a); a used row warns, never blocks (Q282 b, B3).
  http.get(`${base}/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS, { toggle: 'registry.DELETE' });
    if (denied) return denied;
    const current = findRow(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Finance category not found');
    return ok({
      linkedCount: categoryUsage(current.id, current.farmId).recordCount,
      blocked: false,
    });
  }),
];
