import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { apiError, ok } from '../respond';
import { askedFarmId, guard } from '../session';
import {
  dtoRefusal,
  leaseSchedule,
  segmentOf,
  segmentOfParcel,
  tenureBodySchema,
  tenureCard,
  tenureViolation,
} from '../tenure';

// Mock of /v1/parcels/{id}/tenure and /lease-schedule (backend 3.04, PM:149-163).
const v1 = `${env.apiBaseUrl}/v1`;
// OPERATOR gets 403 on tenure (PM:155-156); AGRONOMIST reads it with the land detail (owner LND-27, AN-178).
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER', 'AGRONOMIST'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];

// `UpdateParcelTenureRequestDTO`: the segment + the parcel's farm and the lock token (null / absent before a segment).
const patchBody = tenureBodySchema.extend({ farmId: z.string(), updatedAt: z.string().nullish() });

function parcelOf(id: unknown, farmId: string | null) {
  return db.parcels.find((parcel) => parcel.id === id && parcel.farmId === farmId);
}

const farmIdOf = askedFarmId;

export const tenureHandlers = [
  http.get(`${v1}/parcels/:id/tenure`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = parcelOf(params.id, farmIdOf(request));
    return parcel ? ok(tenureCard(parcel.id)) : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  http.get(`${v1}/parcels/:id/lease-schedule`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = parcelOf(params.id, farmIdOf(request));
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    return ok(leaseSchedule(tenureCard(parcel.id)));
  }),

  http.patch(`${v1}/parcels/:id/tenure`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = patchBody.safeParse(await request.json());
    if (!body.success) return dtoRefusal(body.error);
    const parcel = parcelOf(params.id, body.data.farmId);
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    const fields = segmentOf(body.data);
    const violation = tenureViolation(fields, parcel.farmId, segmentOfParcel(parcel.id));
    if (violation) return violation;
    if (tenureCard(parcel.id).updatedAt !== (body.data.updatedAt ?? null)) {
      return apiError(409, 'STALE_UPDATE', 'Tenure was changed by someone else');
    }

    // The whole segment is replaced; OWNED leaves no row (PM:150, PM:161).
    if (fields.tenure === 'OWNED') db.tenures.delete(parcel.id);
    else db.tenures.set(parcel.id, { ...fields, updatedAt: new Date().toISOString() });
    return ok(tenureCard(parcel.id));
  }),
];
