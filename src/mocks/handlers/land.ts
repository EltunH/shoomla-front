import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { irrigationSchema, parcelStatusSchema, type Parcel } from '@/features/land';
import { env } from '@/shared/config/env';
import { db, withFigures } from '../db';
import { FARMS, LAKES, PRODUCTS } from '../fixtures';
import { parcelRows, parcelRuleViolation } from '../land';
import { apiError, ok, page } from '../respond';
import { guard, userFromRequest } from '../session';
import { tenureBodySchema, tenureCard, tenureViolation } from '../tenure';

// Mock of /v1/farms, /v1/parcels, /v1/products, /v1/lakes following backend 3.03 / PLAN-land (LAND_SPEC section 4).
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

const rowGroupBody = z.object({
  rowCount: z.number().int().min(1),
  lengthCm: z.number().int().min(1),
  treesPerRow: z.number().int().min(1).nullable().optional(),
});
const fieldsBody = z.object({
  rowSpacingCm: z.number().int().min(1),
  treeSpacingCm: z.number().int().min(1),
  irrigation: irrigationSchema.nullable(),
  startPoint: z.string().trim().min(1).max(200),
  lakeId: z.string().nullable(),
  rowGroups: z.array(rowGroupBody).min(1).max(100),
  sectionLengthsCm: z.array(z.number().int().min(1)).min(1).max(100).nullable(),
  sectionGapCm: z.number().int().min(0),
  materialNote: z.string().max(200).nullable(),
});
const createBody = fieldsBody.extend({
  clientUuid: z.string(),
  farmId: z.string(),
  productId: z.string(),
  tenure: tenureBodySchema.optional(),
});
const updateBody = fieldsBody.partial().extend({
  farmId: z.string(),
  updatedAt: z.string(),
  status: parcelStatusSchema.optional(),
});

const ruleError = (rule: string, message: string) => apiError(422, 'VALIDATION', message, { rule });

// AN-24: the list and card carry the tenure type, which the real backend only has on /tenure.
const withTenure = (parcel: Parcel): Parcel => ({
  ...parcel,
  tenure: tenureCard(parcel.id).tenure,
});

function findParcel(id: unknown, farmId: string | null) {
  return db.parcels.find((parcel) => parcel.id === id && parcel.farmId === farmId);
}

function addHistory(parcelId: string, action: string, request: Request) {
  const entry = {
    id: `h-${crypto.randomUUID()}`,
    action,
    at: new Date().toISOString(),
    actorName: userFromRequest(request)?.name ?? '—',
  };
  db.parcelHistory.set(parcelId, [entry, ...(db.parcelHistory.get(parcelId) ?? [])]);
}

const farmIdOf = (request: Request) => new URL(request.url).searchParams.get('farmId');
const pageParams = (request: Request) => {
  const params = new URL(request.url).searchParams;
  return {
    page: Math.max(1, Number(params.get('page') ?? 1)),
    limit: Math.min(100, Math.max(1, Number(params.get('limit') ?? 20))),
  };
};

function paged(rows: unknown[], request: Request) {
  const { page: pageNumber, limit } = pageParams(request);
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

export const landHandlers = [
  http.get(`${v1}/farms/:id`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farm = FARMS.find((candidate) => candidate.id === params.id);
    if (!farm) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const active = db.parcels.filter((p) => p.farmId === farm.id && p.status === 'ACTIVE');
    return ok({
      id: farm.id,
      name: farm.name,
      parcelCount: active.length,
      areaM2: active.reduce((sum, parcel) => sum + parcel.areaM2, 0),
      treeCount: active.reduce((sum, parcel) => sum + parcel.treeCount, 0),
    });
  }),

  http.get(`${v1}/parcels`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const status = new URL(request.url).searchParams.get('status') ?? 'ACTIVE';
    const productOrder = PRODUCTS.map((product) => product.id);
    const rows = db.parcels
      .filter((parcel) => parcel.farmId === farmId && parcel.status === status)
      .sort(
        (a, b) =>
          productOrder.indexOf(a.productId) - productOrder.indexOf(b.productId) ||
          (a.position ?? 0) - (b.position ?? 0),
      );
    return paged(rows.map(withTenure), request);
  }),

  http.get(`${v1}/parcels/:id`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    return parcel ? ok(withTenure(parcel)) : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  http.get(`${v1}/parcels/:id/rows`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    return parcel ? ok(parcelRows(parcel)) : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  http.get(`${v1}/parcels/:id/history`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    return paged(db.parcelHistory.get(parcel.id) ?? [], request);
  }),

  http.post(`${v1}/parcels`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));

    const existing = db.parcels.find(
      (parcel) => parcel.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (existing) return ok(existing, 201); // idempotent retry
    const product = PRODUCTS.find((p) => p.id === body.data.productId);
    if (product?.farmId !== body.data.farmId) {
      return apiError(422, 'VALIDATION', 'Unknown product', {
        rule: '3.10.5-fk',
        details: { field: 'productId' },
      });
    }
    const violation = parcelRuleViolation(body.data);
    if (violation) return ruleError(violation, `Rule ${violation} violated`);

    if (body.data.tenure) {
      const tenureError = tenureViolation(body.data.tenure, body.data.farmId);
      if (tenureError) return tenureError;
    }

    const { clientUuid, tenure, ...fields } = body.data;
    const siblings = db.parcels.filter(
      (parcel) => parcel.farmId === fields.farmId && parcel.productId === fields.productId,
    );
    const now = new Date().toISOString();
    const created = withFigures({
      ...fields,
      id: `prc-${crypto.randomUUID()}`,
      position: Math.max(0, ...siblings.map((parcel) => parcel.position ?? 0)) + 1,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    });
    db.createdByClient.set(clientUuid, created.id);
    db.parcels = [...db.parcels, created];
    if (tenure && tenure.tenure !== 'OWNED') {
      db.tenures.set(created.id, { ...tenure, updatedAt: now });
    }
    addHistory(created.id, 'CREATED', request);
    return ok(created, 201);
  }),

  http.patch(`${v1}/parcels/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findParcel(params.id, body.data.farmId);
    if (!current) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Parcel was changed by someone else');
    }

    // The stale updatedAt in `changes` is replaced by the new stamp below.
    const { farmId, ...changes } = body.data;
    const merged: Parcel = { ...current, ...changes, farmId };
    const violation = parcelRuleViolation(merged);
    if (violation) return ruleError(violation, `Rule ${violation} violated`);
    const next = withFigures({ ...merged, updatedAt: new Date(Date.now() + 1).toISOString() });
    db.parcels = db.parcels.map((parcel) => (parcel.id === next.id ? next : parcel));
    const action = changes.status && changes.status !== current.status ? changes.status : 'UPDATED';
    addHistory(next.id, action === 'ACTIVE' ? 'RESTORED' : action, request);
    return ok(next);
  }),

  http.get(`${v1}/products`, ({ request }) => {
    const denied = guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    return paged(
      PRODUCTS.filter((product) => product.farmId === farmId),
      request,
    );
  }),

  // Lakes are managed in the irrigation module (LAND_SPEC L-52); the seed is the one the water fact uses.
  http.get(`${v1}/lakes`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    return paged(
      LAKES.filter((lake) => lake.farmId === farmIdOf(request)),
      request,
    );
  }),
];
