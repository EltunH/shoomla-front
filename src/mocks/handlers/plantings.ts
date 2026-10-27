import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { LIFESPAN_DEFAULTS, plantingViolation, SEASONS, VARIETIES, withCounts } from '../plantings';
import { apiError, ok, page } from '../respond';
import { guard } from '../session';

// Mock of /v1/plantings, /v1/seasons, /v1/varieties following backend 3.05 / PLAN-plantings (PLANTINGS_SPEC section 4).
const v1 = `${env.apiBaseUrl}/v1`;
const ALL_ROLES: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'VIEWER',
  'AGRONOMIST',
  'OPERATOR',
];
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

const rangeBody = z.object({
  fromRow: z.number().int().min(1),
  toRow: z.number().int().min(1),
  treesPerRow: z.number().int().min(1).nullable().optional(),
});
const fieldsBody = z.object({
  farmId: z.string(),
  varietyId: z.string(),
  sectionIndex: z.number().int().min(1).nullable(),
  rowRanges: z.array(rangeBody).min(1),
  plantDate: z.string(),
  treeAge: z.number().int().min(0),
  lifespanYears: z.number().int().min(1).nullable(),
});
const createBody = fieldsBody.extend({
  clientUuid: z.string(),
  parcelId: z.string(),
  mode: z.literal('RETROSPECTIVE'),
});
const updateBody = fieldsBody.extend({ updatedAt: z.string() });
const lossBody = z.object({
  farmId: z.string(),
  qty: z.number().int().min(1),
  reason: z.string().trim().min(3),
  lossDate: z.string(),
  fromRow: z.number().int().min(1).nullable(),
  toRow: z.number().int().min(1).nullable(),
});

const farmIdOf = (request: Request) => new URL(request.url).searchParams.get('farmId');
const today = () => new Date().toISOString().slice(0, 10);

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

const parcelOf = (parcelId: string, farmId: string | null) =>
  db.parcels.find((parcel) => parcel.id === parcelId && parcel.farmId === farmId);

function findPlanting(id: unknown, farmId: string | null) {
  const record = db.plantings.find((planting) => planting.id === id);
  const parcel = record && parcelOf(record.parcelId, farmId);
  return record && parcel ? { record, parcel } : null;
}

const cardOf = (id: string, farmId: string | null) => {
  const found = findPlanting(id, farmId);
  if (!found) return null;
  return {
    ...withCounts(found.record, found.parcel, db.losses),
    losses: db.losses.filter((loss) => loss.plantingId === id),
  };
};

function violationResponse(violation: NonNullable<ReturnType<typeof plantingViolation>>) {
  if (violation.status === 409) {
    return apiError(409, 'OVERLAP_CONFLICT', `Rows ${violation.rows.join(', ')} conflict`, {
      rule: 'R-15',
      details: { rows: violation.rows, kind: violation.kind },
    });
  }
  return apiError(422, 'VALIDATION', violation.message, {
    ...(violation.rule ? { rule: violation.rule } : {}),
    ...(violation.field ? { details: { field: violation.field } } : {}),
  });
}

const varietyOfFarm = (varietyId: string, farmId: string) =>
  VARIETIES.find((item) => item.id === varietyId && item.farmId === farmId && item.active);

export const plantingsHandlers = [
  http.get(`${v1}/plantings`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const parcelId = new URL(request.url).searchParams.get('parcelId');
    const rows = db.plantings.flatMap((record) => {
      const parcel = parcelOf(record.parcelId, farmId);
      if (!parcel || (parcelId && record.parcelId !== parcelId)) return [];
      return [withCounts(record, parcel, db.losses)];
    });
    return paged(rows, request);
  }),

  http.get(`${v1}/plantings/:id`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const card = cardOf(String(params.id), farmIdOf(request));
    return card ? ok(card) : apiError(404, 'NOT_FOUND', 'Planting not found');
  }),

  http.post(`${v1}/plantings`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const existing = db.plantings.find(
      (planting) => planting.id === db.createdByClient.get(body.data.clientUuid),
    );
    const { clientUuid, farmId, ...fields } = body.data;
    if (existing) {
      const parcel = parcelOf(existing.parcelId, farmId);
      if (parcel) return ok(withCounts(existing, parcel, db.losses), 201); // idempotent retry
    }
    const parcel = parcelOf(fields.parcelId, farmId);
    if (!parcel || !varietyOfFarm(fields.varietyId, farmId)) {
      return apiError(422, 'VALIDATION', 'Unknown parcel or variety', { rule: '3.10.5-fk' });
    }
    const violation = plantingViolation(fields, parcel, db.plantings, today());
    if (violation) return violationResponse(violation);
    const now = new Date().toISOString();
    const productId = VARIETIES.find((item) => item.id === fields.varietyId)?.productId ?? '';
    const created = {
      ...fields,
      id: `pl-${crypto.randomUUID()}`,
      lifespanDefault: LIFESPAN_DEFAULTS[productId] ?? null,
      createdAt: now,
      updatedAt: now,
    };
    db.createdByClient.set(clientUuid, created.id);
    db.plantings = [...db.plantings, created];
    return ok(withCounts(created, parcel, db.losses), 201);
  }),

  http.patch(`${v1}/plantings/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findPlanting(params.id, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Planting not found');
    if (found.record.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Planting was changed by someone else');
    }
    const { farmId, updatedAt, ...fields } = body.data;
    if (!varietyOfFarm(fields.varietyId, farmId)) {
      return apiError(422, 'VALIDATION', 'Unknown variety', { rule: '3.10.5-fk' });
    }
    const others = db.plantings.filter((planting) => planting.id !== found.record.id);
    const violation = plantingViolation(fields, found.parcel, others, today());
    if (violation) return violationResponse(violation);
    const next = {
      ...found.record,
      ...fields,
      updatedAt: new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString(),
    };
    db.plantings = db.plantings.map((planting) => (planting.id === next.id ? next : planting));
    return ok(withCounts(next, found.parcel, db.losses));
  }),

  http.post(`${v1}/plantings/:id/losses`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = lossBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const card = cardOf(String(params.id), body.data.farmId);
    if (!card) return apiError(404, 'NOT_FOUND', 'Planting not found');
    if (body.data.qty > card.liveCount) {
      return apiError(422, 'VALIDATION', 'Loss is above the live count', {
        details: { field: 'qty', live: card.liveCount },
      });
    }
    if (body.data.lossDate < card.plantDate) {
      return apiError(422, 'VALIDATION', 'Loss date is before the plant date', {
        details: { field: 'lossDate' },
      });
    }
    const { farmId, ...fields } = body.data;
    db.losses = [
      ...db.losses,
      {
        ...fields,
        id: `ls-${crypto.randomUUID()}`,
        plantingId: card.id,
        createdAt: new Date().toISOString(),
      },
    ];
    return ok(cardOf(card.id, farmId), 201);
  }),

  http.get(`${v1}/seasons`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      SEASONS.filter((season) => season.farmId === farmId),
      request,
    );
  }),

  http.get(`${v1}/varieties`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      VARIETIES.filter((item) => item.farmId === farmId),
      request,
    );
  }),
];
