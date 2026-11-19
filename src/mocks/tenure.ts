import { z } from 'zod';
import { leasePaySchema, tenureTypeSchema, type ParcelTenure } from '@/features/land';
import { db } from './db';
import { settingOf, type TenureSeed } from './fixtures';
import { apiError } from './respond';

// Backend 3.04 rules for the tenure segment (S4:53, S4:67-75, S4:125, PM:159-161), reproduced for the mock only.

const MAX_FEE = 45_000_000;
const DAY_MS = 86_400_000;

export const tenureBodySchema = z.object({
  tenure: tenureTypeSchema,
  ownerPartyId: z.string().nullable(),
  leaseFee: z.number().int().min(0).max(MAX_FEE).nullable(),
  // AN-130: contract area; optional so a body without it stays valid.
  leaseAreaM2: z.number().int().min(0).nullish(),
  leasePay: leasePaySchema.nullable(),
  contractNo: z.string().max(200).nullable(),
  leaseStart: z.iso.date().nullable(),
  leaseEnd: z.iso.date().nullable(),
});

type TenureBody = z.infer<typeof tenureBodySchema>;

const fieldError = (field: string, message: string, rule?: string) =>
  apiError(422, 'VALIDATION', message, { details: { field }, ...(rule ? { rule } : {}) });

/** The 422 the backend would answer for this tenure segment, or null when it is valid. */
export function tenureViolation(body: TenureBody, farmId: string) {
  const hasMoney = body.leaseFee !== null || body.leasePay !== null;
  if (body.tenure === 'OWNED') {
    if (body.ownerPartyId) return fieldError('ownerPartyId', 'Owned land has no landowner');
    if (hasMoney) return fieldError('leaseFee', 'Owned land has no lease money');
    return null;
  }
  if (!body.ownerPartyId) return fieldError('ownerPartyId', 'Landowner is required');
  const owner = db.parties.find((party) => party.id === body.ownerPartyId);
  if (owner?.type !== 'LANDOWNER' || owner.farmId !== farmId || !owner.active) {
    return fieldError('ownerPartyId', 'Unknown landowner', '3.10.5-fk');
  }
  // Backend 3.04 refuses money on a share lease (S4:53); owner OQ-8 a keeps the full fee panel on pai, so the mock
  // accepts it (AN-129).
  if (body.leaseStart && body.leaseEnd && body.leaseStart > body.leaseEnd) {
    return fieldError('leaseEnd', 'Lease end is before its start');
  }
  return null;
}

const OWNED: TenureSeed = {
  tenure: 'OWNED',
  ownerPartyId: null,
  leaseFee: null,
  leasePay: null,
  contractNo: null,
  leaseStart: null,
  leaseEnd: null,
  updatedAt: null,
};

/** Stored row plus what the backend derives: days left and the expiry banner. */
export function tenureCard(parcelId: string, today = new Date()): ParcelTenure {
  const row = db.tenures.get(parcelId) ?? OWNED;
  if (!row.leaseEnd) return row;
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const remainingDays = Math.round((Date.parse(row.leaseEnd) - todayUtc) / DAY_MS);
  // «İcarə bitmə xəbərdarlığı» of the parcel's orchard (owner D-09, `Backlog arxivi.md:281`; AN-272).
  const farmId = db.parcels.find((parcel) => parcel.id === parcelId)?.farmId ?? '';
  const warnDays = settingOf(farmId, 'leaseWarnDays');
  const banner = remainingDays < 0 ? 'EXPIRED' : remainingDays < warnDays ? 'EXPIRING' : null;
  return { ...row, remainingDays, banner };
}

/**
 * Annual amount: div(leaseFee × area + 5000, 10000) qəpik; null without fee, start or pay (PM:159). The contract
 * area replaces the system area when set (LAND_SPEC L-14, AN-130).
 */
export function leaseAnnualAmount(tenure: TenureSeed, areaM2: number) {
  if (tenure.leaseFee === null || !tenure.leaseStart || !tenure.leasePay) return null;
  return Math.floor((tenure.leaseFee * leaseBasisArea(tenure, areaM2) + 5000) / 10_000);
}

/** The contract area when it is above 0, else the system area (P:10689). */
const leaseBasisArea = (tenure: TenureSeed, areaM2: number) =>
  (tenure.leaseAreaM2 ?? 0) > 0 ? (tenure.leaseAreaM2 ?? 0) : areaM2;

/**
 * `GET /v1/parcels/{id}/lease-schedule` (AN-130, AN-179): the annual amount, its basis and both areas; the mismatch
 * flag when the contract area differs from the system area by more than 2 % (P:10690; exactly 2 % is no mismatch).
 */
export function leaseSchedule(tenure: TenureSeed, areaM2: number) {
  const contract = (tenure.leaseAreaM2 ?? 0) > 0;
  return {
    annualAmount: leaseAnnualAmount(tenure, areaM2),
    basis: contract ? ('CONTRACT' as const) : ('SYSTEM' as const),
    basisAreaM2: leaseBasisArea(tenure, areaM2),
    systemAreaM2: areaM2,
    areaMismatch:
      contract && areaM2 > 0 && Math.abs((tenure.leaseAreaM2 ?? 0) - areaM2) / areaM2 > 0.02,
  };
}
