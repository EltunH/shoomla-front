import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import {
  FULL_ROWS_LOSSES,
  LIFESPAN_DEFAULTS,
  plantingViolation,
  SEASON_MAYA,
  VARIETIES,
  withCounts,
} from '../plantings';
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
/**
 * The plantings list is also the field-work forms' reference read (planted varieties per parcel) for the Operator:
 * 3.03:54 says those forms need it, the Operator cell is still open (3.03:130, docs/API_NEEDS.md AN-59).
 */
const LIST_READERS: readonly Role[] = [...READERS, 'OPERATOR'];
/** Season close / reopen / dates: Sahib only (PM:233). */
const SEASON_ADMINS: readonly Role[] = ['OWNER'];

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

const replantBody = z.object({
  farmId: z.string(),
  qty: z.number().int().min(1),
  plantDate: z.string(),
});
const farmBody = z.object({ farmId: z.string() });
const closeBody = farmBody.extend({ endOn: z.string(), reason: z.string().optional() });
const reopenBody = farmBody.extend({ reason: z.string().trim().min(3) });

const farmIdOf = (request: Request) => new URL(request.url).searchParams.get('farmId');
// The farm's day (Asia/Baku, CONVENTIONS K-16); the browser's local day stands in for it, as in the forms.
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const nextDay = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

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

function findLoss(plantingId: unknown, lossId: unknown, farmId: string) {
  const found = findPlanting(plantingId, farmId);
  const loss = db.losses.find((item) => item.id === lossId && item.plantingId === plantingId);
  return found && loss ? { ...found, loss } : null;
}

const stampLoss = (lossId: string, filledByPlantingId: string | null, filledOn: string) => {
  db.losses = db.losses.map((loss) =>
    loss.id === lossId ? { ...loss, filledByPlantingId, filledOn } : loss,
  );
};

/** `qty` trees over the loss rows, as even as whole trees allow (the backend's split is not specified). */
function replantRanges(fromRow: number, toRow: number, qty: number) {
  const rows = toRow - fromRow + 1;
  const base = Math.floor(qty / rows);
  const extra = qty % rows;
  return [
    ...(extra > 0 ? [{ fromRow, toRow: fromRow + extra - 1, treesPerRow: base + 1 }] : []),
    ...(base > 0 ? [{ fromRow: fromRow + extra, toRow, treesPerRow: base }] : []),
  ];
}

const seasonOf = (id: unknown, farmId: string | null) =>
  db.seasons.find((season) => season.id === id && season.farmId === farmId);

const bumped = (updatedAt: string) =>
  new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString();

/** season_close_checks (PM:239), mock subset: no harvest, and planted varieties without harvest. */
function closeWarnings(seasonId: string, farmId: string, productId: string) {
  const maya = SEASON_MAYA[seasonId];
  const harvested = new Set(
    maya?.varieties.filter((row) => row.harvestGram > 0).map((row) => row.varietyId),
  );
  const planted = new Set(
    db.plantings
      .filter((planting) => parcelOf(planting.parcelId, farmId))
      .map((planting) => planting.varietyId),
  );
  const unfinished = VARIETIES.filter(
    (item) => item.productId === productId && planted.has(item.id) && !harvested.has(item.id),
  );
  return [
    ...(maya && maya.totals.harvestGram > 0
      ? []
      : [{ code: 'NO_HARVEST', message: 'No harvest in this season' }]),
    ...(unfinished.length
      ? [
          {
            code: 'UNFINISHED_VARIETY',
            message: `Varieties without harvest: ${unfinished.map((item) => item.name).join(', ')}`,
          },
        ]
      : []),
  ];
}

export const plantingsHandlers = [
  http.get(`${v1}/plantings`, ({ request }) => {
    const denied = guard(request, LIST_READERS);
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
        filledByPlantingId: null,
        filledOn: null,
        createdAt: new Date().toISOString(),
      },
    ];
    return ok(cardOf(card.id, farmId), 201);
  }),

  http.post(`${v1}/plantings/:id/losses/:lossId/replant`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = replantBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    const { loss, record, parcel } = found;
    if (loss.filledOn !== null || loss.fromRow === null) {
      return apiError(409, 'STALE_UPDATE', 'Loss is already filled or has no rows');
    }
    if (FULL_ROWS_LOSSES.has(loss.id)) {
      return apiError(409, 'OVERLAP_CONFLICT', 'No free space left on the loss rows', {
        details: { kind: 'NO_FREE_SPACE', rows: [loss.fromRow] },
      });
    }
    if (body.data.qty > loss.qty) {
      return apiError(422, 'VALIDATION', 'Replant is above the free space', {
        details: { field: 'qty', max: loss.qty },
      });
    }
    if (body.data.plantDate > today()) {
      return apiError(422, 'VALIDATION', 'Plant date is in the future', {
        rule: 'R-17',
        details: { field: 'plantDate' },
      });
    }
    const now = new Date().toISOString();
    const created = {
      ...record,
      id: `pl-${crypto.randomUUID()}`,
      rowRanges: replantRanges(loss.fromRow, loss.toRow ?? loss.fromRow, body.data.qty),
      plantDate: body.data.plantDate,
      treeAge: 1,
      lifespanYears: null,
      mode: 'RETROSPECTIVE' as const,
      createdAt: now,
      updatedAt: now,
    };
    db.plantings = [...db.plantings, created];
    stampLoss(loss.id, created.id, body.data.plantDate);
    return ok(withCounts(created, parcel, db.losses), 201);
  }),

  http.post(`${v1}/plantings/:id/losses/:lossId/fill`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = farmBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const found = findLoss(params.id, params.lossId, body.data.farmId);
    if (!found) return apiError(404, 'NOT_FOUND', 'Loss not found');
    if (found.loss.filledOn !== null) {
      return apiError(409, 'STALE_UPDATE', 'Loss is already filled');
    }
    stampLoss(found.loss.id, null, today());
    return ok(cardOf(found.record.id, body.data.farmId));
  }),

  http.get(`${v1}/seasons`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      db.seasons.filter((season) => season.farmId === farmId),
      request,
    );
  }),

  http.post(`${v1}/seasons/:id/close`, async ({ request, params }) => {
    const denied = guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = closeBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, endOn } = body.data;
    const season = seasonOf(params.id, farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    if (season.status !== 'OPEN') return apiError(409, 'STALE_UPDATE', 'Season is not open');
    if (endOn < season.startOn || endOn > today()) {
      return apiError(422, 'VALIDATION', 'End date out of range', {
        rule: 'R-07a',
        details: { field: 'endOn' },
      });
    }
    const warnings = closeWarnings(season.id, farmId, season.productId);
    if (warnings.length && (body.data.reason?.trim().length ?? 0) < 3) {
      return apiError(422, 'VALIDATION', 'A reason is required', {
        rule: 'R-07a-checks',
        details: { warnings },
      });
    }
    const updatedAt = bumped(season.updatedAt);
    const closed = { ...season, endOn, status: 'CLOSED' as const, updatedAt };
    // The next season opens the day after the end (PM:239).
    const next = {
      ...season,
      id: `sz-${crypto.randomUUID()}`,
      startOn: nextDay(endOn),
      endOn: null,
      updatedAt,
    };
    db.seasons = [...db.seasons.map((item) => (item.id === season.id ? closed : item)), next];
    return ok(closed);
  }),

  http.post(`${v1}/seasons/:id/reopen`, async ({ request, params }) => {
    const denied = guard(request, SEASON_ADMINS);
    if (denied) return denied;
    const body = reopenBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const season = seasonOf(params.id, body.data.farmId);
    if (!season) return apiError(404, 'NOT_FOUND', 'Season not found');
    // Only the last closed season, whose follower is the open one (PM:241); the follower is deleted.
    const next = db.seasons.find(
      (item) =>
        item.farmId === season.farmId &&
        item.productId === season.productId &&
        season.endOn !== null &&
        item.startOn === nextDay(season.endOn),
    );
    if (season.status !== 'CLOSED' || next?.status !== 'OPEN') {
      return apiError(409, 'STALE_UPDATE', 'Only the last closed season can be reopened');
    }
    const reopened = {
      ...season,
      endOn: null,
      status: 'OPEN' as const,
      updatedAt: bumped(season.updatedAt),
    };
    db.seasons = db.seasons
      .filter((item) => item.id !== next.id)
      .map((item) => (item.id === season.id ? reopened : item));
    return ok(reopened);
  }),

  http.get(`${v1}/finance/maya`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const seasonId = new URL(request.url).searchParams.get('seasonId') ?? '';
    if (!seasonOf(seasonId, farmIdOf(request))) {
      return apiError(404, 'NOT_FOUND', 'Season not found');
    }
    const empty = { harvestGram: 0, youngHarvestGram: 0, costQepik: 0 };
    return ok(SEASON_MAYA[seasonId] ?? { varieties: [], totals: empty });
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
