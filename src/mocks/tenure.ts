import { z } from 'zod';
import { leasePaySchema, tenureTypeSchema, type ParcelTenure } from '@/features/land';
import type { ApiSchemas } from '@/shared/api';
import { db } from './db';
import { settingOf, type TenureSeed } from './fixtures';
import { apiError } from './respond';

// Backend 3.04 rules for the tenure segment, reproduced for the mock only (BW8e2; BE:src/modules/tenure/utils/
// parcel-tenure.helper.ts, lease-schedule.helper.ts, services/tenure.service.ts at 82533ed).

const MAX_FEE = 45_000_000;
const MAX_CONTRACT_AREA_M2 = 1_990_000_000_000;
const DAY_MS = 86_400_000;

/** `ParcelTenureFieldsDTO`: only `tenure` required; a key left out, null or blank is empty. */
export const tenureBodySchema = z.object({
  tenure: tenureTypeSchema,
  ownerPartyId: z.string().nullish(),
  leaseFee: z.number().int().min(0).max(MAX_FEE).nullish(),
  leasePay: leasePaySchema.nullish(),
  contractNo: z.string().max(200).nullish(),
  leaseStart: z.iso.date().nullish(),
  leaseEnd: z.iso.date().nullish(),
  contractAreaM2: z.number().int().min(1).max(MAX_CONTRACT_AREA_M2).nullish(),
});

type TenureBody = z.infer<typeof tenureBodySchema>;
/** A stored segment without its lock token. */
type Segment = Omit<TenureSeed, 'updatedAt'>;

const OWNED: Segment = {
  tenure: 'OWNED',
  ownerPartyId: null,
  leaseFee: null,
  leasePay: null,
  contractNo: null,
  leaseStart: null,
  leaseEnd: null,
  contractAreaM2: null,
};

/** The segment as the backend stores it: a key left out, null or blank is empty (`tenureValuesOf`). */
export function segmentOf(body: TenureBody): Segment {
  const contractNo = body.contractNo?.trim() ?? '';
  return {
    tenure: body.tenure,
    ownerPartyId: body.ownerPartyId ?? null,
    leaseFee: body.leaseFee ?? null,
    leasePay: body.leasePay ?? null,
    contractNo: contractNo === '' ? null : contractNo,
    leaseStart: body.leaseStart ?? null,
    leaseEnd: body.leaseEnd ?? null,
    contractAreaM2: body.contractAreaM2 ?? null,
  };
}

/** The stored segment of a parcel; none = OWNED. */
export const segmentOfParcel = (parcelId: string): Segment => db.tenures.get(parcelId) ?? OWNED;

/** A DTO validation failure (BE app.module.ts:51-57): no rule, `details[{field, constraints}]`. */
export function dtoRefusal(error: z.ZodError) {
  return apiError(422, 'VALIDATION', 'Validation failed', {
    details: error.issues.map((issue) => ({
      field: String(issue.path[0] ?? ''),
      constraints: [issue.message],
    })),
  });
}

const fieldError = (field: string, message: string, rule: string) =>
  apiError(422, 'VALIDATION', message, { rule, details: { field } });

/** The lease fields, in the order a refusal names the first one sent (`LEASE_FIELDS`). */
const LEASE_FIELDS = [
  'ownerPartyId',
  'leaseFee',
  'leasePay',
  'contractNo',
  'leaseStart',
  'leaseEnd',
  'contractAreaM2',
] as const;

/**
 * The 422 the backend would answer for this segment, or null when it holds: OWNED carries no lease field (3.4.4-1),
 * every other tenure names its landowner (3.4.5-owner), the start is on or before the end (3.4.5-period), and a newly
 * chosen landowner is a live, active LANDOWNER of the farm (3.10.5-fk; one kept from `before` is not checked again).
 * The backend refuses a share lease's fee and pay too (3.4.4-1); owner OQ-8 a / Q523 a keep them, so the mock accepts
 * them (BR-38). 3.4.5-amount (a contract's yearly sum past 2^53 − 1 qəpik) cannot happen here with the mock's areas; a
 * geometry PATCH can reach it (`geometryAmountViolation`).
 */
export function tenureViolation(next: Segment, farmId: string, before: Segment = OWNED) {
  if (next.tenure === 'OWNED') {
    const sent = LEASE_FIELDS.find((field) => next[field] !== null);
    return sent
      ? fieldError(sent, `${sent} must be empty when the tenure is OWNED`, '3.4.4-1')
      : null;
  }
  if (next.ownerPartyId === null) {
    return fieldError('ownerPartyId', `A ${next.tenure} parcel names its landowner`, '3.4.5-owner');
  }
  if (next.leaseStart !== null && next.leaseEnd !== null && next.leaseStart > next.leaseEnd) {
    return fieldError('leaseEnd', 'The lease cannot end before it starts', '3.4.5-period');
  }
  if (next.ownerPartyId === before.ownerPartyId) return null;
  const owner = db.parties.find((party) => party.id === next.ownerPartyId);
  if (owner?.type !== 'LANDOWNER' || owner.farmId !== farmId || !owner.active) {
    return fieldError(
      'ownerPartyId',
      'ownerPartyId must name a live, active landowner of this farm',
      '3.10.5-fk',
    );
  }
  return null;
}

/**
 * `GET /v1/parcels/{id}/tenure` (`ParcelTenureResponseDTO`): the stored segment, the landowner's name as the registry
 * has it now, the parcel's area and the backend's derived values: the area basis, the contract / system difference
 * over 2 % (`50 × |contract − system| > system`), the days left and the expiry banner.
 */
export function tenureCard(
  parcelId: string,
  today = new Date(),
): ParcelTenure & Pick<Segment, 'leaseFee' | 'leasePay'> {
  const parcel = db.parcels.find((item) => item.id === parcelId);
  const farmId = parcel?.farmId ?? '';
  const areaM2 = parcel?.areaM2 ?? 0;
  const stored = db.tenures.get(parcelId);
  const row = stored ?? OWNED;
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const remainingDays = row.leaseEnd
    ? Math.round((Date.parse(row.leaseEnd) - todayUtc) / DAY_MS)
    : null;
  // «İcarə bitmə xəbərdarlığı» of the parcel's orchard (owner D-09, `Backlog arxivi.md:281`; AN-272).
  const warnDays = settingOf(farmId, 'leaseWarnDays');
  const banner =
    remainingDays === null
      ? null
      : remainingDays < 0
        ? 'EXPIRED'
        : remainingDays < warnDays
          ? 'EXPIRING'
          : null;
  const contract = row.contractAreaM2;
  return {
    parcelId,
    farmId,
    tenure: row.tenure,
    ownerPartyId: row.ownerPartyId,
    ownerName: db.parties.find((party) => party.id === row.ownerPartyId)?.name ?? null,
    leaseFee: row.leaseFee,
    leasePay: row.leasePay,
    contractNo: row.contractNo,
    leaseStart: row.leaseStart,
    leaseEnd: row.leaseEnd,
    areaM2,
    contractAreaM2: contract,
    areaBasis: contract === null ? 'SYSTEM' : 'CONTRACT',
    contractAreaDiff: contract !== null && areaM2 > 0 && 50 * Math.abs(contract - areaM2) > areaM2,
    remainingDays,
    banner,
    updatedAt: stored?.updatedAt ?? null,
  };
}

/** The parcel PATCH's size keys, in the order the refusal names the first one sent (bx1-c:79). */
const GEOMETRY_FIELDS = [
  'rowGroups',
  'rowSpacingCm',
  'treeSpacingCm',
  'sectionLengthsCm',
  'sectionGapCm',
] as const;

/**
 * bx1-c:79 (BE parcel.service.ts:290-298, 055e8ede; not in openapi on this route, BR-106): a parcel PATCH that sends a
 * size re-checks the contract's yearly sum on the new area; past 2^53 − 1 qəpik it is 422 3.4.5-amount naming the
 * first size field sent. The mock's contract is the parcel's own lease (the schedule's amount).
 */
export function geometryAmountViolation(
  parcelId: string,
  areaM2: number,
  sent: Partial<Record<(typeof GEOMETRY_FIELDS)[number], unknown>>,
) {
  const field = GEOMETRY_FIELDS.find((key) => sent[key] !== undefined);
  if (!field) return null;
  const { annualAmount } = leaseSchedule({ ...tenureCard(parcelId), areaM2 });
  if (annualAmount === null || Number.isSafeInteger(annualAmount)) return null;
  return fieldError(
    field,
    'The contract’s yearly amount would pass what can be held',
    '3.4.5-amount',
  );
}

/** A calendar day `months` later, its day cut to the month's last, always from the anchor (BE `addMonths`). */
function addMonths(day: string, months: number) {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const index = year * 12 + (month - 1) + months;
  const y = Math.floor(index / 12);
  const m = index % 12;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return `${String(y).padStart(4, '0')}-${String(m + 1).padStart(2, '0')}-${String(Math.min(date, last)).padStart(2, '0')}`;
}

/**
 * The first contract year's payments from the start: ANNUAL one, QUARTERLY four three months apart with the qəpik left
 * over going one each to the first quarters; none without a start, a schedule or an amount (BE `leaseInstallments`).
 */
function installmentsOf(amount: number | null, pay: Segment['leasePay'], start: string | null) {
  if (amount === null || pay === null || start === null) return [];
  if (pay === 'ANNUAL') return [{ dueDate: start, amount }];
  const base = Math.floor(amount / 4);
  const left = amount - base * 4;
  return [0, 1, 2, 3].map((quarter) => ({
    dueDate: addMonths(start, quarter * 3),
    amount: base + (quarter < left ? 1 : 0),
  }));
}

/**
 * `GET /v1/parcels/{id}/lease-schedule` (`LeaseScheduleResponseDTO`): the annual amount div(leaseFee × the basis area +
 * 5000, 10000) qəpik, null only without a fee (the contract area when set, else the system area, Z-21 3 b), and its
 * installments.
 */
export function leaseSchedule(
  card: ReturnType<typeof tenureCard>,
): ApiSchemas['LeaseScheduleResponseDTO'] {
  const basis = card.contractAreaM2 ?? card.areaM2;
  const annualAmount =
    card.leaseFee === null ? null : Math.floor((card.leaseFee * basis + 5000) / 10_000);
  return {
    parcelId: card.parcelId,
    tenure: card.tenure,
    areaM2: card.areaM2,
    contractAreaM2: card.contractAreaM2,
    areaBasis: card.areaBasis,
    contractAreaDiff: card.contractAreaDiff,
    leaseFee: card.leaseFee,
    leasePay: card.leasePay,
    leaseStart: card.leaseStart,
    annualAmount,
    installments: installmentsOf(annualAmount, card.leasePay, card.leaseStart),
  };
}
