import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { lossReasonText, type LossReasonRow } from '../lossReasons';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';

// Mock of «Reyestr › İtki səbəbləri» as openapi `/v1/loss-reasons` at 82533ed (BW8b2): DTOs `LossReasonResponseDTO`,
// `CreateLossReasonRequestDTO`, `UpdateLossReasonRequestDTO`. The delete impact is not in the backend (BR-25); the mock
// keeps serving it (contractDrift `pending`, owner Q494 a).
const base = `${env.apiBaseUrl}/v1/loss-reasons`;
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const createSchema = z.object({ clientUuid: z.string(), farmId: z.string(), name: z.string() });
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  active: z.boolean().optional(),
});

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
 * A reason of the orchard with the same folded name (the backend's unique key, owner Q451 b): system or user, on or
 * off (owner Q211 a); a rename skips its own row (Q212 a). The stored name only, as the backend (a system row's az
 * label is the app's check, Q498 a).
 */
const lossReasonMatch = (farmId: string, name: string, exceptId?: string) =>
  db.lossReasons.find(
    (reason) =>
      reason.farmId === farmId && reason.id !== exceptId && nameKey(reason.name) === nameKey(name),
  );

/**
 * (mock) The reason a tree loss names by its stored text (P:13650, Q211 a: no twin): the az text of a system reason,
 * a user reason's name (the tree-loss save until BW8f sends `lossReasonId`).
 */
export const lossReasonByText = (farmId: string, text: string) =>
  db.lossReasons.find(
    (reason) => reason.farmId === farmId && nameKey(lossReasonText(reason)) === nameKey(text),
  );

// 3.10.5-unique; the backend sends no `details` yet (BR-26), the mock keeps the row as a BR-pending extra.
const duplicateError = (existing: LossReasonRow) =>
  apiError(422, 'VALIDATION', 'Loss reason exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing: { name: existing.name, active: existing.active } },
  });

/** «Three letters at least» (openapi `CreateLossReasonRequestDTO.name`, owner Q497 a). */
const tooShort = (name: string) =>
  name.length < 3 ? apiError(422, 'VALIDATION', 'Name too short') : null;

const findReason = (id: unknown) => db.lossReasons.find((reason) => reason.id === id);

/** The orchard of a loss record: its planting's parcel. */
const farmOfLoss = (plantingId: string) => {
  const planting = db.plantings.find((item) => item.id === plantingId);
  return db.parcels.find((parcel) => parcel.id === planting?.parcelId)?.farmId;
};

export const lossReasonsHandlers = [
  http.get(base, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    const ids = new Set(farms.map((farm) => farm.id));
    const rows = db.lossReasons.filter((reason) => ids.has(reason.farmId));
    const asked = askedFarmId(request);
    // A paged list (openapi), as every catalogue list the shared frame reads (BW8b1).
    return paged(asked ? rows : merged(rows), request);
  }),

  http.post(base, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId))
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the reason it created» (openapi).
    const retry = findReason(db.createdByClient.get(body.data.clientUuid));
    if (retry) return ok(retry, 201);
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const existing = lossReasonMatch(body.data.farmId, name);
    if (existing) return duplicateError(existing);
    const now = new Date().toISOString();
    const created: LossReasonRow = {
      id: `lr-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
      farmId: body.data.farmId,
      systemKey: null,
      name,
      active: true,
    };
    db.lossReasons = [...db.lossReasons, created];
    db.createdByClient.set(body.data.clientUuid, created.id);
    return ok(created, 201);
  }),

  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findReason(params.id);
    if (!current || current.farmId !== body.data.farmId || !holdsFarm(request, current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Loss reason not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Loss reason was changed by someone else');
    }
    const name = body.data.name?.trim() ?? current.name;
    // A system reason keeps its name and is (de)activated only (openapi, 422 3.10.5-system).
    if (current.systemKey && name !== current.name) {
      return apiError(422, 'VALIDATION', 'System reason', { rule: '3.10.5-system' });
    }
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
    return ok(next);
  }),

  // Removes this orchard's row only; the loss records keep the text (P:9669, P:13648). 200 with the row as it was
  // deleted (openapi); a system reason is never deleted (422 R-33).
  http.delete(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findReason(params.id);
    if (
      !current ||
      current.farmId !== askedFarmId(request) ||
      !holdsFarm(request, current.farmId)
    ) {
      return apiError(404, 'NOT_FOUND', 'Loss reason not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'System reason', { rule: 'R-33' });
    db.lossReasons = db.lossReasons.filter((reason) => reason.id !== current.id);
    return ok(current);
  }),

  // Loss records of this orchard with that reason (owner Q213 a, planned; P:9698 counts every orchard); never blocks.
  http.get(`${base}/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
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
