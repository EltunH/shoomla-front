import { z } from 'zod';
import type { ApiSchemas } from '@/shared/api';

// Contract for the «Yanacaq» reads (TX6): `GET /v1/fuel-tanks`, `/v1/fuel-moves`, `/v1/fuel-moves/{id}`,
// `/v1/fuel/external-debts` (backend `src/modules/machinery/`, probe scripts/parity/tx/out/tx0-backend.txt). Kept apart
// from ./schemas.ts so the fuel code stays out of the finance chunk (the ExpenseDrawer imports the machinery barrel).
// Every figure is the backend's (fuel_tank_figures, FIFO takes); the app formats only. The money keys are left out for a
// caller without the farm's «Pul görmək» (never null or 0): they are optional here and the screens say «—».

const int = z.number().int();

/** `FuelTankBatchResponseDTO`: one open batch of a tank, oldest first. */
const fuelBatchSchema = z.object({
  businessDate: z.string(),
  docNo: z.string(),
  litresLeftMilli: int,
  unitPrice: int.optional(),
}) satisfies z.ZodType<Partial<ApiSchemas['FuelTankBatchResponseDTO']>>;

/** `FuelTankListItemResponseDTO`: the tank with what it holds. */
export const fuelTankSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  capacityMilli: int.nullable(),
  minMilli: int.nullable(),
  /** The edit's optimistic lock (3.0.4, TX7-18). */
  updatedAt: z.string(),
  leftMilli: int,
  leftValue: int.optional(),
  fillPct: int.nullable(),
  low: z.boolean(),
  /** A purchase a count had counted was voided after it: the tank must be counted again. */
  recountDue: z.boolean(),
  /** The oldest open batches (at most 4) and how many there are (TX6-18). */
  batches: z.array(fuelBatchSchema),
  batchCount: int,
}) satisfies z.ZodType<Partial<ApiSchemas['FuelTankListItemResponseDTO']>>;

export const fuelMoveKindSchema = z.enum(['PURCHASE', 'ISSUE', 'COUNT', 'RETURN']);

/** `FuelMoveResponseDTO` (fuel-move-response.dto.ts:21-139): the fields the journal and the detail read. */
export const fuelMoveSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  createdAt: z.string(),
  tankId: z.string(),
  kind: fuelMoveKindSchema,
  litresMilli: int.nullable(),
  unitPrice: int.nullable().optional(),
  amount: int.nullable().optional(),
  payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']).nullable().optional(),
  isRetro: z.boolean(),
  partyId: z.string().nullable(),
  dueDate: z.string().nullable().optional(),
  assignedById: z.string().nullable().optional(),
  paidById: z.string().nullable().optional(),
  paidByUser: z.boolean().optional(),
  target: z.enum(['MACHINE', 'OBJECT', 'EXTERNAL']).nullable(),
  machineId: z.string().nullable(),
  driverId: z.string().nullable(),
  objectName: z.string().nullable(),
  workEntryId: z.string().nullable(),
  parcelId: z.string().nullable(),
  viaWorkEntry: z.boolean(),
  expectedMilli: int.nullable(),
  countedMilli: int.nullable(),
  reason: z.string().nullable(),
  batchMilli: int.nullable(),
  takenMilli: int,
  takenValue: int.optional(),
  lateReason: z.string().nullable(),
  /** Only a purchase is voided (F-17); it stays in the journal. */
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullable(),
  /** The author (TX6-43): null with no writer stored, absent on the answer of a write. */
  createdByName: z.string().nullable().optional(),
}) satisfies z.ZodType<Partial<ApiSchemas['FuelMoveResponseDTO']>>;

/** `FuelExternalDebtResponseDTO`: what one party of the farm owes in litres. */
export const fuelDebtSchema = z.object({
  partyId: z.string(),
  partyName: z.string(),
  openMilli: int,
  openValue: int.optional(),
}) satisfies z.ZodType<Partial<ApiSchemas['FuelExternalDebtResponseDTO']>>;

/** `FuelTankResponseDTO`: what the tank writes answer (TX7). */
export const fuelTankSavedSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
}) satisfies z.ZodType<Partial<ApiSchemas['FuelTankResponseDTO']>>;

/** `FuelPurchasePreviewResponseDTO`: the purchase's amount, the farm's cash box and the overdraft of a cash purchase. */
export const fuelPurchasePreviewSchema = z.object({
  amount: int.nullable(),
  cashBalance: int.optional(),
  overdraft: z
    .object({ kind: z.enum(['BALANCE', 'PAST_DATE']), balance: int.optional() })
    .nullable(),
}) satisfies z.ZodType<Partial<ApiSchemas['FuelPurchasePreviewResponseDTO']>>;

/**
 * NOT IN BACKEND YET (AN-376 / BR-147, TX8-29; as AN-85): `POST /v1/fuel-moves/counts/preview`, what the tank holds and
 * the count's difference, so the form shows «Fərq» from the backend.
 */
export const fuelCountPreviewSchema = z.object({
  expectedMilli: int,
  differenceMilli: int.nullable(),
});

/** `CreateFuelIssueRequestDTO` / `CreateFuelCountRequestDTO` / `CreateFuelReturnRequestDTO` (TX8). */
export type CreateFuelIssueBody = ApiSchemas['CreateFuelIssueRequestDTO'];
export type CreateFuelCountBody = ApiSchemas['CreateFuelCountRequestDTO'];
export type CreateFuelReturnBody = ApiSchemas['CreateFuelReturnRequestDTO'];
export type FuelCountPreviewBody = { farmId: string; tankId: string; countedMilli: number };

/** `CreateFuelTankRequestDTO` / `UpdateFuelTankRequestDTO` (create / update-fuel-tank-request.dto.ts). */
export type CreateFuelTankBody = ApiSchemas['CreateFuelTankRequestDTO'];
export type UpdateFuelTankBody = ApiSchemas['UpdateFuelTankRequestDTO'];
/** `CreateFuelPurchaseRequestDTO` (create-fuel-purchase-request.dto.ts:12-72); `retro` is optional there (`?? false`). */
export type CreateFuelPurchaseBody = Omit<ApiSchemas['CreateFuelPurchaseRequestDTO'], 'retro'> & {
  retro?: boolean;
};
export type FuelPurchasePreviewBody = Partial<
  Pick<
    CreateFuelPurchaseBody,
    'tankId' | 'businessDate' | 'litresMilli' | 'unitPrice' | 'payMethod'
  >
> & { farmId: string };

export type FuelTank = z.infer<typeof fuelTankSchema>;
export type FuelMove = z.infer<typeof fuelMoveSchema>;
export type FuelMoveKind = z.infer<typeof fuelMoveKindSchema>;
export type FuelDebt = z.infer<typeof fuelDebtSchema>;
