import type { z } from 'zod';
import type { ApiBody } from '@/shared/api/contract';
import type {
  attendanceDaySchema,
  attendanceFormSchema,
  attendanceReportSchema,
  cancelFormSchema,
  completeFormSchema,
  completePreviewSchema,
  crewLineSchema,
  doseRowSchema,
  doseUnitSchema,
  employeeSchema,
  fuelTankOptionSchema,
  machineOptionSchema,
  planFormSchema,
  planPreviewSchema,
  stockBatchSchema,
  stockCategorySchema,
  taskTypeSchema,
  waterFormSchema,
  workEntrySchema,
  workerCategorySchema,
  workPlanSchema,
  workStatusSchema,
} from './schemas';

/**
 * A task type of field work: the parsed row, its unit's stored text (`unit`: the language-independent text the lines
 * store and the rules compare, `unitStoredText`; null = observation) and its label (`unitLabel`: the unit row's short in
 * the UI language, owner Q449 a), the base row's name by its label (`useTaskTypesQuery`).
 */
export type TaskType = z.output<typeof taskTypeSchema> & {
  unit: string | null;
  unitLabel: string | null;
  /** The name the backend keeps (a base row in English); `name` is the shown one. */
  storedName: string;
};
export type WorkerCategory = z.infer<typeof workerCategorySchema>;
export type Employee = z.infer<typeof employeeSchema>;
export type CrewLine = z.infer<typeof crewLineSchema>;
export type WorkEntry = z.infer<typeof workEntrySchema>;
export type WorkStatus = z.infer<typeof workStatusSchema>;
export type PlanPreview = z.infer<typeof planPreviewSchema>;
export type CompletePreview = z.infer<typeof completePreviewSchema>;
/** The complete preview as the backend sends it (before the app's words, e.g. a piece unit TASK; the mock builds it). */
export type CompletePreviewDto = z.input<typeof completePreviewSchema>;
export type PlanFormValues = z.infer<typeof planFormSchema>;
export type CompleteFormValues = z.infer<typeof completeFormSchema>;
export type CancelFormValues = z.infer<typeof cancelFormSchema>;
export type StockBatch = z.infer<typeof stockBatchSchema> & {
  category: z.infer<typeof stockCategorySchema>['category'] | null;
};
export type DoseRow = z.infer<typeof doseRowSchema>;
export type DoseUnit = z.infer<typeof doseUnitSchema>;
export type AttendanceDay = z.infer<typeof attendanceDaySchema>;
export type AttendanceReport = z.infer<typeof attendanceReportSchema>;
export type AttendanceFormValues = z.infer<typeof attendanceFormSchema>;
export type MachineOption = z.infer<typeof machineOptionSchema>;
export type FuelTankOption = z.infer<typeof fuelTankOptionSchema>;
/** A lake the water fact may name: a row of `GET /v1/lakes?farmId&active=true` (B §3.4). */
export type LakeOption = { id: string; name: string };
export type WaterFormValues = z.infer<typeof waterFormSchema>;

/**
 * PUT /v1/attendance-days/{day} (openapi `PutAttendanceDayRequestDTO`, PF F-t): an empty note and a missing gender are
 * left out; `updatedAt` is the optimistic lock of a correction (left out on a first write).
 */
export type AttendanceRequest = ApiBody<'/v1/attendance-days/{day}', 'put'>;

/** Journal filters (GET /v1/work-entries). Status `BELOW_NORM` / `DOSE_DEVIATION` / `PHI` map to the flag filters. */
export type JournalFilters = {
  from: string;
  to: string;
  parcelId: string;
  status: '' | WorkStatus | 'BELOW_NORM' | 'DOSE_DEVIATION' | 'PHI';
  group: '' | TaskType['group'];
  /** Untouched default range: old pending lines stay listed (`fwIsDefault0`, P:10998-11004; FW-01 gate G-7, AN-50). */
  keepPending?: boolean;
};

/**
 * `POST /v1/work-entries` (openapi `CreateWorkPlanRequestDTO`, BW8g2): `varietyId` for one variety, `varietyIds` for
 * two or more, `rowRanges` / `planText` left out when empty, piece rates in ten-thousandths of a manat (`rateE4`) per
 * TASK / TREE; no fertigation tick (owner Q537 a). The day-over reason is sent only at the save (P:14185, FW-12).
 */
export type CreatePlanRequest = ApiBody<'/v1/work-entries', 'post'>;
/** The same body without the retry key and the reason: the preview's (AN-52, `pending` BR-08). */
export type PlanRequest = Omit<CreatePlanRequest, 'clientUuid' | 'dayOverReason'>;

/**
 * `POST /v1/work-entries/{id}/complete` (openapi `CompleteWorkEntryRequestDTO`, BW8g3): the piece pay as `pieceSplit` /
 * `pieceRowRanges` / `pieceTrees`, the re-entry reason as `reiReason`; no fertigation tick (owner Q537 a); a WATER work
 * carries `waterHoursMilli` and the `waterLakeId` key (null = no lake; owner Q538 b, backend `cdf4568`).
 * `agronomyReason` is the mock's only (owner Q541 b, `pending` AN-75).
 */
export type CompleteRequest = Omit<ApiBody<'/v1/work-entries/{id}/complete', 'post'>, 'isCapex'> & {
  /** openapi `default: false` (generated as required): left out with no wage. */
  isCapex?: boolean;
  agronomyReason?: string;
};

/** `POST /v1/work-entries/{id}/phi-resolution` (openapi `ResolvePhiRequestDTO`): the lot marked handled; reason ≥ 5. */
export type PhiResolutionRequest = ApiBody<'/v1/work-entries/{id}/phi-resolution', 'post'>;

/**
 * `PUT /v1/work-entries/{id}/water` (openapi `PutWorkEntryWaterRequestDTO`): the detail's first fact or correction of a
 * completed WATER line, the Sahib's and the Menecer's (owner Q30 b); `waterLakeId` always sent, `reason` only when the
 * line already has hours.
 */
export type WaterRequest = ApiBody<'/v1/work-entries/{id}/water', 'put'>;

/**
 * POST /v1/work-entries/{id}/complete-preview (AN-57, AN-61, AN-64, AN-66; `pending` BR-08): the completion's own
 * keys; `tankCount` feeds the per-tank hint, `machineHoursMilli` the hourly driver pay.
 */
export type CompletePreviewRequest = Pick<
  CompleteRequest,
  | 'farmId'
  | 'actualMilli'
  | 'harvest'
  | 'materials'
  | 'solutionMilli'
  | 'tankCount'
  | 'pieceSplit'
  | 'pieceRowRanges'
  | 'pieceTrees'
  | 'fuel'
  | 'machineHoursMilli'
>;
export type PlanDayOver = NonNullable<z.infer<typeof planPreviewSchema>['dayOver']>;
export type WorkPlan = z.infer<typeof workPlanSchema>;
