import { z } from 'zod';
import { leasePaySchema, tenureTypeSchema, type ParcelTenure } from '@/features/land';
import { db } from './db';
import type { TenureSeed } from './fixtures';
import { apiError } from './respond';

// Backend 3.04 rules for the tenure segment (S4:53, S4:67-75, S4:125, PM:159-161), reproduced for the mock only.

const MAX_FEE = 45_000_000;
const EXPIRING_DAYS = 180;
const DAY_MS = 86_400_000;

export const tenureBodySchema = z.object({
  tenure: tenureTypeSchema,
  ownerPartyId: z.string().nullable(),
  leaseFee: z.number().int().min(0).max(MAX_FEE).nullable(),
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
  if (body.tenure === 'SHARE_LEASE' && hasMoney) {
    return fieldError('leaseFee', 'A share lease is paid in kind, not money');
  }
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
  const banner = remainingDays < 0 ? 'EXPIRED' : remainingDays < EXPIRING_DAYS ? 'EXPIRING' : null;
  return { ...row, remainingDays, banner };
}

/** Annual amount: div(leaseFee × areaM2 + 5000, 10000) qəpik; null without fee, start or pay (PM:159). */
export function leaseAnnualAmount(tenure: TenureSeed, areaM2: number) {
  if (tenure.leaseFee === null || !tenure.leaseStart || !tenure.leasePay) return null;
  return Math.floor((tenure.leaseFee * areaM2 + 5000) / 10_000);
}
