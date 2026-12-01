import { z } from 'zod';
import type { ApiSchemas } from '@/shared/api';

// «Suvarma & Göllər» answers (openapi, backend main cdf4568): thin runtime checks typed by the generated DTOs.

const factSource = z.enum(['LOG', 'WORK']);

/**
 * NOT IN BACKEND YET (AN-325, BR-81; owner Q450 a, Q463 b): the names the row keeps as written, the responsible person
 * and a work row's task type, so a deleted person or task type still reads by name (gate BG3 G-12).
 */
type JournalRowNames = { responsibleName?: string | null; taskTypeName?: string | null };

/** One journal row: a module log (`LOG`, cancelled ones struck through) or a completed water work (`WORK`). */
export const journalRowSchema: z.ZodType<ApiSchemas['IrrigationJournalRowDTO'] & JournalRowNames> =
  z.object({
    source: factSource,
    id: z.string(),
    farmId: z.string(),
    day: z.string(),
    parcelId: z.string(),
    parcelNo: z.number().int().nullable(),
    lakeId: z.string().nullable(),
    hoursMilli: z.number().int(),
    responsibleUserId: z.string().nullable(),
    responsibleEmployeeId: z.string().nullable(),
    responsibleName: z.string().nullish(),
    docNo: z.string().nullable(),
    taskTypeId: z.string().nullable(),
    taskTypeName: z.string().nullish(),
    note: z.string().nullable(),
    cancelledAt: z.string().nullable(),
    cancelReason: z.string().nullable(),
  });

const waterSum = z.object({ count: z.number().int(), hoursMilli: z.number().int() });

/** `filtered`: the facts the filter keeps; `year`: this calendar year's (cancelled logs in neither). */
export const journalSummarySchema: z.ZodType<ApiSchemas['IrrigationJournalSummaryDTO']> = z.object({
  filtered: waterSum,
  year: waterSum.extend({ year: z.number().int().nullable() }),
});

/** The created or cancelled log; `sameDay`: the other facts of its parcel on its day. */
export const logSchema: z.ZodType<ApiSchemas['IrrigationLogResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  parcelId: z.string(),
  parcelNo: z.number().int().nullable(),
  irrigatedOn: z.string(),
  hoursMilli: z.number().int(),
  lakeId: z.string().nullable(),
  responsibleUserId: z.string().nullable(),
  responsibleEmployeeId: z.string().nullable(),
  note: z.string().nullable(),
  createdById: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  cancelledById: z.string().nullable(),
  cancelReason: z.string().nullable(),
  sameDay: z.array(
    z.object({ source: factSource, docNo: z.string().nullable(), hoursMilli: z.number().int() }),
  ),
});

/**
 * One schedule with its state on its farm's today (`irrigation_plan_states`): the chip, the next day and the missed day
 * are the backend's (P:10331-10335); the frontend only formats them.
 */
export const planSchema: z.ZodType<ApiSchemas['IrrigationPlanResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  parcelId: z.string(),
  parcelNo: z.number().int().nullable(),
  everyDays: z.number().int(),
  hoursMilli: z.number().int(),
  startOn: z.string(),
  endOn: z.string().nullable(),
  note: z.string().nullable(),
  status: z.enum(['ACTIVE', 'ENDED']),
  state: z.enum(['FUTURE', 'WAIT', 'DUE', 'DONE', 'EXPIRED', 'ENDED']),
  nextOn: z.string().nullable(),
  overdueSince: z.string().nullable(),
  createdById: z.string().nullable(),
  endedOn: z.string().nullable(),
  endedAt: z.string().nullable(),
  endedById: z.string().nullable(),
  endReason: z.string().nullable(),
});

/** The scope's counts (no filters, AN-316): running, finished, due today and not watered, running and late. */
export const planSummarySchema: z.ZodType<ApiSchemas['IrrigationPlanSummaryDTO']> = z.object({
  active: z.number().int(),
  finished: z.number().int(),
  dueToday: z.number().int(),
  overdue: z.number().int(),
});

/** A lake's water this calendar year and the parcels it waters (bound, a fact drew from it; AN-321 adds the served). */
export const lakeWaterSchema: z.ZodType<ApiSchemas['LakeWaterDTO']> = z.object({
  lakeId: z.string(),
  yearHoursMilli: z.number().int(),
  parcelIds: z.array(z.string()),
});

/** The kinds of «Necə dolur» (P:10311 `_lkSrcL`) as AN-320 asks them, in the prototype's order. */
export const LAKE_SOURCES = ['CANAL', 'WELL', 'RAIN', 'PUMP_FROM_LAKE'] as const;
export type LakeSource = (typeof LAKE_SOURCES)[number];
export const LAKE_STATUSES = ['ACTIVE', 'UNDER_CONSTRUCTION', 'PLANNED'] as const;

export type LakeWater = ApiSchemas['LakeWaterDTO'];
export type JournalRow = ApiSchemas['IrrigationJournalRowDTO'] & JournalRowNames;
export type Plan = ApiSchemas['IrrigationPlanResponseDTO'];
export type JournalSummary = ApiSchemas['IrrigationJournalSummaryDTO'];
