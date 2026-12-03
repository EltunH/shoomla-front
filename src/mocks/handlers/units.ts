import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Unit } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, listed } from '../db';
import { MATERIALS } from '../materials';
import { apiError, ok, paged } from '../respond';
import { guard, userFromRequest } from '../session';
import { nameKey } from '../names';
import { unitTexts } from '../units';

// Mock of «Reyestr › Vahidlər» as openapi `/v1/units` at 82533ed (BW8b1): organisation-wide, no `farmId`; DTOs
// `UnitResponseDTO`, `CreateUnitRequestDTO`, `UpdateUnitRequestDTO`. The usage and impact routes are not in the backend
// (BR-25 / BR-30); the mock keeps serving them (contractDrift `pending`, owner Q494 a).
const base = `${env.apiBaseUrl}/v1/units`;
// The Operator reads the list for the field-work and stock forms (3.10-registry.md:56, footnote ² :68). The Agronomist
// reads it for the task types' units of «Sahə işləri» (BW8b4 join): a BR-14 extra like the task types, worker
// categories, varieties and products (BE rbac-matrix.ts RBAC_PENDING form-select gap; owner Q573 a, AU-units).
const READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'VIEWER',
  'OPERATOR',
  'AGRONOMIST',
];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md:56, footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const createSchema = z.object({ clientUuid: z.string(), name: z.string(), shortName: z.string() });
const updateSchema = z.object({
  updatedAt: z.string(),
  name: z.string().optional(),
  shortName: z.string().optional(),
  active: z.boolean().optional(),
});

/** Stock lines of every orchard whose unit text is the unit's name or short (AN-205, owner Q205 a). */
const stockLinesOf = (unit: Unit) => {
  const texts = unitTexts(unit);
  return MATERIALS.filter((material) => texts.includes(material.unit)).length;
};

/** Any unit, system or user, on or off, with the same folded name (owner Q207 a / Q208 a). */
const duplicateOf = (name: string, exceptId?: string) =>
  db.units.find((unit) => unit.id !== exceptId && nameKey(unit.name) === nameKey(name));

/** The backend's `nameTaken()`: 422 rule 3.10.5-unique with no `details` (BE unit.service.ts:254-258; BR-26 asks one). */
const nameTaken = () => apiError(422, 'VALIDATION', 'Unit name taken', { rule: '3.10.5-unique' });

/** Name ≥ 2 and short ≥ 1 after the trim (P:16429-16430). */
const invalid = (name: string, short: string) =>
  name.length < 2 || short.length < 1
    ? apiError(422, 'VALIDATION', 'Name or short too short')
    : null;

/** Unit writes need a caller who covers every orchard of the organisation (openapi `/v1/units`, D20). */
const outOfScope = (request: Request) =>
  (userFromRequest(request)?.farmIds.length ?? 0) > 0
    ? apiError(403, 'FORBIDDEN_SCOPE', 'Units are written by a caller who covers every farm')
    : null;

const findUnit = (id: unknown) => db.units.find((unit) => unit.id === id);
const stamp = (current: Unit) =>
  new Date(Math.max(Date.now(), Date.parse(current.updatedAt) + 1)).toISOString();

export const unitsHandlers = [
  // «Ordered by name» (openapi); `?active=true` leaves the switched-off rows out.
  http.get(base, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const active = new URL(request.url).searchParams.get('active');
    const rows = listed(request, db.units)
      .filter((unit) => active !== 'true' || unit.active)
      .toSorted((a, b) => a.name.localeCompare(b.name));
    return paged(rows, request);
  }),

  http.post(base, async ({ request }) => {
    const denied = (await guard(request, WRITERS)) ?? outOfScope(request);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // «Sending the same clientUuid again returns the unit it created» (openapi).
    const retry = findUnit(db.createdByClient.get(body.data.clientUuid));
    if (retry) return ok(retry, 201);
    const name = body.data.name.trim();
    const shortName = body.data.shortName.trim();
    const bad = invalid(name, shortName);
    if (bad) return bad;
    if (duplicateOf(name)) return nameTaken();
    const now = new Date().toISOString();
    const created: Unit = {
      id: `unit-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
      systemKey: null,
      name,
      shortName,
      active: true,
    };
    db.units = [...db.units, created];
    db.createdByClient.set(body.data.clientUuid, created.id);
    return ok(created, 201);
  }),

  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = (await guard(request, WRITERS)) ?? outOfScope(request);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    // A system unit keeps its name and short; it may be switched off (openapi PATCH, 422 3.10.5-system).
    if (current.systemKey && (body.data.name !== undefined || body.data.shortName !== undefined)) {
      return apiError(422, 'VALIDATION', 'System unit', { rule: '3.10.5-system' });
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Unit was changed by someone else');
    }
    const name = body.data.name?.trim() ?? current.name;
    const shortName = body.data.shortName?.trim() ?? current.shortName;
    const bad = invalid(name, shortName);
    if (bad) return bad;
    if (duplicateOf(name, current.id)) return nameTaken();
    const next: Unit = {
      ...current,
      name,
      shortName,
      active: body.data.active ?? current.active,
      updatedAt: stamp(current),
    };
    db.units = db.units.map((unit) => (unit.id === next.id ? next : unit));
    return ok(next);
  }),

  // 200 with the row as it was deleted (openapi); a system row is never deleted (422 R-33).
  http.delete(`${base}/:id`, async ({ request, params }) => {
    const denied = (await guard(request, DELETERS)) ?? outOfScope(request);
    if (denied) return denied;
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'System unit', { rule: 'R-33' });
    db.units = db.units.filter((unit) => unit.id !== current.id);
    return ok(current);
  }),

  http.get(`${base}/:id/usage`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    return ok({ stockLines: stockLinesOf(current) });
  }),

  // Never blocked: records keep the unit (P:9697; owner Q209 a).
  http.get(`${base}/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    return ok({ linkedCount: stockLinesOf(current) });
  }),
];
