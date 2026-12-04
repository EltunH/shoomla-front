import { z } from 'zod';
import type { ApiSchemas } from '@/shared/api';

// Contract for the «Yanacaq» reads (TX6): `GET /v1/fuel-tanks`, `/v1/fuel-moves`, `/v1/fuel-moves/{id}`,
// `/v1/fuel/external-debts` (backend `src/modules/machinery/`, probe scripts/parity/tx/out/tx0-backend.txt). Kept apart
// from ./schemas.ts so the fuel code stays out of the finance chunk (the ExpenseDrawer imports the machinery barrel).
// Every figure is the backend's (fuel_tank_figures, FIFO takes); the app formats only.

const int = z.number().int();

/** One open batch of a tank (mock-only, AN-373 / BR-144: the backend has no batches read). */
const fuelBatchSchema = z.object({
  businessDate: z.string(),
  docNo: z.string(),
  litresLeftMilli: int,
  unitPrice: int,
});

/** `FuelTankListItemResponseDTO`: the tank with what it holds. */
export const fuelTankSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  capacityMilli: int.nullable(),
  minMilli: int.nullable(),
  leftMilli: int,
  leftValue: int,
  fillPct: int.nullable(),
  low: z.boolean(),
  /** AN-373 / BR-144 (TX6-18): absent on the real backend, the batch box then does not show. */
  batches: z.array(fuelBatchSchema).optional(),
  batchCount: int.optional(),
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
  unitPrice: int.nullable(),
  amount: int.nullable(),
  payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']).nullable(),
  partyId: z.string().nullable(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  paidByUser: z.boolean(),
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
  takenValue: int,
  /** AN-374 / BR-145 (TX6-43): the author; absent on the real backend, «Yazan» then shows the time only. */
  createdByName: z.string().optional(),
}) satisfies z.ZodType<Partial<ApiSchemas['FuelMoveResponseDTO']>>;

/** `FuelExternalDebtResponseDTO`: what one party of the farm owes in litres. */
export const fuelDebtSchema = z.object({
  partyId: z.string(),
  partyName: z.string(),
  openMilli: int,
  openValue: int,
});

export type FuelTank = z.infer<typeof fuelTankSchema>;
export type FuelMove = z.infer<typeof fuelMoveSchema>;
export type FuelMoveKind = z.infer<typeof fuelMoveKindSchema>;
export type FuelDebt = z.infer<typeof fuelDebtSchema>;
