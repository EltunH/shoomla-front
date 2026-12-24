import { http } from '../journal';
import { z } from 'zod';
import { toggleOn, type Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { apiError, ok } from '../respond';
import { accessOn } from '../roles';
import { accountFromRequest, askedFarmId, guard } from '../session';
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

/**
 * Tenure money reaches only a role with «Pul məbləğlərini görür» on the farm, as the kvartal export's «İcarə haqqı»
 * (FINAL-2026-12 «Money read», FF-X-2; Q488 a): not the Aqronom by default (Q608 a).
 */
function readsFinance(request: Request, farmId: string) {
  const user = accountFromRequest(request);
  return user !== null && toggleOn(accessOn(user, farmId), 'finance.SEE_MONEY');
}

/** The card as the caller may read it: without `leaseFee` / `leasePay` for a role without the finance read. */
function cardFor(request: Request, parcelId: string, farmId: string) {
  const { leaseFee, leasePay, ...card } = tenureCard(parcelId);
  return readsFinance(request, farmId) ? { ...card, leaseFee, leasePay } : card;
}

export const tenureHandlers = [
  http.get(`${v1}/parcels/:id/tenure`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = parcelOf(params.id, farmIdOf(request));
    return parcel
      ? ok(cardFor(request, parcel.id, parcel.farmId))
      : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  // Money only: a role without the finance read is refused before anything is read (BE tenure.service.ts:61-63).
  http.get(`${v1}/parcels/:id/lease-schedule`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (farmId && !readsFinance(request, farmId)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed on this farm');
    }
    const parcel = parcelOf(params.id, farmId);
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
    // A writer the money is hidden from keeps the stored fee and schedule by leaving both keys out; sending one, null too,
    // is refused (BE tenure.service.ts).
    const seesMoney = readsFinance(request, parcel.farmId);
    if (!seesMoney && (body.data.leaseFee !== undefined || body.data.leasePay !== undefined)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed on this farm');
    }
    const sent = segmentOf(body.data);
    const { leaseFee, leasePay } = segmentOfParcel(parcel.id);
    const fields = seesMoney || sent.tenure === 'OWNED' ? sent : { ...sent, leaseFee, leasePay };
    const violation = tenureViolation(fields, parcel.farmId, segmentOfParcel(parcel.id));
    if (violation) return violation;
    if (tenureCard(parcel.id).updatedAt !== (body.data.updatedAt ?? null)) {
      return apiError(409, 'STALE_UPDATE', 'Tenure was changed by someone else');
    }

    // The whole segment is replaced; OWNED leaves no row (PM:150, PM:161).
    if (fields.tenure === 'OWNED') db.tenures.delete(parcel.id);
    else db.tenures.set(parcel.id, { ...fields, updatedAt: new Date().toISOString() });
    return ok(cardFor(request, parcel.id, parcel.farmId));
  }),
];
