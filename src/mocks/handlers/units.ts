import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Unit } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, listed } from '../db';
import { MATERIALS } from '../materials';
import { apiError, noContent, ok } from '../respond';
import { guard } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › Vahidlər» (AN-203 .. AN-207, planned on owner Q201 / Q205 / Q207 / Q208 / Q209 «Tövsiyəm»).
const base = `${env.apiBaseUrl}/v1/units`;
// The Operator reads the list for the field-work and stock forms (3.10-registry.md:56, footnote ² :68).
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER', 'OPERATOR'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md:56, footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const createSchema = z.object({ name: z.string(), short: z.string() });
const updateSchema = createSchema.partial().extend({
  active: z.boolean().optional(),
  updatedAt: z.string(),
});

/** Stock lines of every orchard whose unit is the name or the short (AN-205, owner Q205 a, planned). */
const stockLinesOf = (unit: Unit) =>
  MATERIALS.filter((material) => material.unit === unit.name || material.unit === unit.short)
    .length;

/** Any unit, base or user, on or off, with the same folded name (`_nrmNm`, P:7747; AN-206, owner Q207 a / Q208 a). */
const duplicateOf = (name: string, exceptId?: string) =>
  db.units.find((unit) => unit.id !== exceptId && nameKey(unit.name) === nameKey(name));

const duplicateError = (existing: Unit) =>
  apiError(422, 'VALIDATION', 'Unit name exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing: { name: existing.name, active: existing.active } },
  });

/** Name ≥ 2 and short ≥ 1 after the trim (P:16429-16430). */
const invalid = (name: string, short: string) =>
  name.length < 2 || short.length < 1
    ? apiError(422, 'VALIDATION', 'Name or short too short')
    : null;

const findUnit = (id: unknown) => db.units.find((unit) => unit.id === id);

export const unitsHandlers = [
  http.get(base, ({ request }) => guard(request, READERS) ?? ok(listed(request, db.units))),

  http.post(base, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const name = body.data.name.trim();
    const short = body.data.short.trim();
    const bad = invalid(name, short);
    if (bad) return bad;
    const existing = duplicateOf(name);
    if (existing) return duplicateError(existing);
    const created: Unit = {
      id: `unit-${crypto.randomUUID()}`,
      name,
      kind: null,
      short,
      systemKey: null,
      active: true,
      updatedAt: new Date().toISOString(),
    };
    db.units = [...db.units, created];
    return ok(created, 201);
  }),

  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    // A base unit is fixed: no rename, no switch, no delete (P:10048; owner Q206 b, planned).
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base unit');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Unit was changed by someone else');
    }
    const name = body.data.name?.trim() ?? current.name;
    const short = body.data.short?.trim() ?? current.short ?? '';
    const bad = invalid(name, short);
    if (bad) return bad;
    const existing = duplicateOf(name, current.id);
    if (existing) return duplicateError(existing);
    const next: Unit = {
      ...current,
      name,
      short,
      active: body.data.active ?? current.active,
      updatedAt: new Date(Math.max(Date.now(), Date.parse(current.updatedAt) + 1)).toISOString(),
    };
    db.units = db.units.map((unit) => (unit.id === next.id ? next : unit));
    return ok(next);
  }),

  http.delete(`${base}/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base unit');
    db.units = db.units.filter((unit) => unit.id !== current.id);
    return noContent();
  }),

  http.get(`${base}/:id/usage`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    return ok({ stockLines: stockLinesOf(current) });
  }),

  // Never blocked: records keep the unit as text (P:9697; owner Q209 a, planned).
  http.get(`${base}/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findUnit(params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Unit not found');
    return ok({ linkedCount: stockLinesOf(current) });
  }),
];
