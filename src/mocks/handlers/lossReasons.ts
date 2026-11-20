import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import type { LossReasonRow } from '../lossReasons';
import { apiError, noContent, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › İtki səbəbləri» (AN-210 .. AN-213, planned on owner Q210 .. Q215 «Tövsiyəm»).
const base = `${env.apiBaseUrl}/v1/loss-reasons`;
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const createSchema = z.object({ farmId: z.string(), name: z.string() });
const updateSchema = z.object({
  name: z.string().optional(),
  active: z.boolean().optional(),
  updatedAt: z.string(),
});

const view = ({ farmId: _farmId, ...reason }: LossReasonRow) => reason;

/**
 * «Bütün bağlar» (AN-5): the orchards' rows merged by name, base first in their order, then user rows by creation;
 * a merged row is active while any orchard has it on (the switch stays per orchard, Q210 a).
 */
function merged(rows: LossReasonRow[]) {
  const byName = new Map<string, LossReasonRow>();
  for (const row of rows.toSorted(
    (a, b) => Number(a.systemKey === null) - Number(b.systemKey === null),
  )) {
    const seen = byName.get(row.name);
    byName.set(row.name, seen ? { ...seen, active: seen.active || row.active } : row);
  }
  return [...byName.values()];
}

/**
 * A reason of the orchard whose folded name (`_nrmNm`, P:7747) is the same: base or user, on or off (owner Q211 a);
 * a rename skips its own row (Q212 a). Also used by the tree-loss save (P:13650, Q211 a: no twin).
 */
export const lossReasonMatch = (farmId: string, name: string, exceptId?: string) =>
  db.lossReasons.find(
    (reason) =>
      reason.farmId === farmId && reason.id !== exceptId && nameKey(reason.name) === nameKey(name),
  );

const duplicateError = (existing: LossReasonRow) =>
  apiError(422, 'VALIDATION', 'Loss reason exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing: { name: existing.name, active: existing.active } },
  });

const tooShort = (name: string) =>
  name.length < 2 ? apiError(422, 'VALIDATION', 'Name too short') : null;

const findReason = (id: unknown) => db.lossReasons.find((reason) => reason.id === id);

/** The orchard of a loss record: its planting's parcel. */
const farmOfLoss = (plantingId: string) => {
  const planting = db.plantings.find((item) => item.id === plantingId);
  return db.parcels.find((parcel) => parcel.id === planting?.parcelId)?.farmId;
};

export const lossReasonsHandlers = [
  http.get(base, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const ids = new Set(farms.map((farm) => farm.id));
    const rows = db.lossReasons.filter((reason) => ids.has(reason.farmId));
    const asked = askedFarmId(request);
    // A paged list (openapi), as every catalogue list the shared frame reads (BW8b1).
    return paged((asked ? rows : merged(rows)).map(view), request);
  }),

  http.post(base, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = lossReasonMatch(body.data.farmId, name);
    if (existing) return duplicateError(existing);
    const created: LossReasonRow = {
      id: `lr-${crypto.randomUUID()}`,
      farmId: body.data.farmId,
      name,
      systemKey: null,
      active: true,
      updatedAt: new Date().toISOString(),
    };
    db.lossReasons = [...db.lossReasons, created];
    return ok(view(created), 201);
  }),

  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findReason(params.id);
    if (!current || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Loss reason not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Loss reason was changed by someone else');
    }
    const name = body.data.name?.trim() ?? current.name;
    // A base reason is switched, never renamed (P:9724, P:10049).
    if (current.systemKey && name !== current.name)
      return apiError(422, 'VALIDATION', 'Base reason');
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = lossReasonMatch(current.farmId, name, current.id);
    if (existing) return duplicateError(existing);
    const next: LossReasonRow = {
      ...current,
      name,
      active: body.data.active ?? current.active,
      updatedAt: new Date(Math.max(Date.now(), Date.parse(current.updatedAt) + 1)).toISOString(),
    };
    db.lossReasons = db.lossReasons.map((reason) => (reason.id === next.id ? next : reason));
    return ok(view(next));
  }),

  // Removes this orchard's row only; the loss records keep the text (P:9669, P:13648).
  http.delete(`${base}/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findReason(params.id);
    if (!current || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Loss reason not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base reason');
    db.lossReasons = db.lossReasons.filter((reason) => reason.id !== current.id);
    return noContent();
  }),

  // Loss records of this orchard with that reason (owner Q213 a, planned; P:9698 counts every orchard); never blocks.
  http.get(`${base}/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findReason(params.id);
    if (!current || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Loss reason not found');
    }
    const linkedCount = db.losses.filter(
      (loss) => loss.reason === current.name && farmOfLoss(loss.plantingId) === current.farmId,
    ).length;
    return ok({ linkedCount });
  }),
];
