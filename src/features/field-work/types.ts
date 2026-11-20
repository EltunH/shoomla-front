import type { z } from 'zod';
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
  lakeOptionSchema,
  machineOptionSchema,
  planFormSchema,
  planPreviewSchema,
  stockBatchSchema,
  taskTypeSchema,
  waterFormSchema,
  workEntrySchema,
  workerCategorySchema,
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
};
export type WorkerCategory = z.infer<typeof workerCategorySchema>;
export type Employee = z.infer<typeof employeeSchema>;
export type CrewLine = z.infer<typeof crewLineSchema>;
export type WorkEntry = z.infer<typeof workEntrySchema>;
export type WorkStatus = z.infer<typeof workStatusSchema>;
export type PlanPreview = z.infer<typeof planPreviewSchema>;
export type CompletePreview = z.infer<typeof completePreviewSchema>;
export type PlanFormValues = z.infer<typeof planFormSchema>;
export type CompleteFormValues = z.infer<typeof completeFormSchema>;
export type CancelFormValues = z.infer<typeof cancelFormSchema>;
export type StockBatch = z.infer<typeof stockBatchSchema>;
export type DoseRow = z.infer<typeof doseRowSchema>;
export type DoseUnit = z.infer<typeof doseUnitSchema>;
export type AttendanceDay = z.infer<typeof attendanceDaySchema>;
export type AttendanceReport = z.infer<typeof attendanceReportSchema>;
export type AttendanceFormValues = z.infer<typeof attendanceFormSchema>;
export type MachineOption = z.infer<typeof machineOptionSchema>;
export type FuelTankOption = z.infer<typeof fuelTankOptionSchema>;
export type LakeOption = z.infer<typeof lakeOptionSchema>;
export type WaterFormValues = z.infer<typeof waterFormSchema>;

/** PUT /v1/attendance-days/{day} (PF F-t); `updatedAt` is the optimistic lock of a correction. */
export type AttendanceRequest = {
  farmId: string;
  staffIds: string[];
  crews: { categoryId: string; gender: 'MALE' | 'FEMALE'; count: number }[];
  note: string | null;
  updatedAt?: string;
};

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

/** Plan body as the API takes it (PF F-a..F-g); without `clientUuid` it is also the preview body (AN-52). */
export type PlanRequest = {
  farmId: string;
  businessDate: string;
  responsibleId: string;
  workers: { categoryId: string; headcount: number; gender: 'MALE' | 'FEMALE'; rate?: number }[];
  staffIds: string[];
  payMode?: 'DAILY' | 'PIECE';
  /** Piece pay: one rate per task type of the lines (qepik per unit, AN-53). */
  pieceRates?: { taskTypeId: string; rate: number; unit: 'WORK' | 'TREE' }[];
  entries: {
    parcelId: string;
    taskTypeId: string;
    varietyIds: string[];
    rowRanges: { fromRow: number; toRow: number }[] | null;
    planText: string;
    fertigation: boolean;
    /** The plan's machine / implement, the same on every line (F-39, S6:193). */
    machineId?: string;
    implementId?: string;
    /** The machine's driver, only with a machine; never one of `staffIds` (AN-63). */
    driverId?: string;
  }[];
};

export type CreatePlanRequest = PlanRequest & {
  clientUuid: string;
  /** The day-over reason (P:14185, FW-12). */
  dayOverReason?: string;
};

/** POST /v1/work-entries/{id}/complete (PF F-h..F-m). */
export type CompleteRequest = {
  farmId: string;
  /** The evening fertigation fact of an irrigation line (FW-07, P:15242 `fert`; AN-142, inferred). */
  fertigation?: boolean;
  actualMilli?: number;
  outcome?: 'COMPLETED' | 'PARTIAL';
  harvest?: { varietyId: string; quantityGram: number }[];
  /** `batchId` given = that batch (specific identification), else FIFO (PF F-i). */
  materials?: { materialId: string; batchId?: string; quantityMilli: number }[];
  noMaterialReason?: string;
  /** Piece pay split (AN-53): whole brigade or per worker; rows / trees refine a tree-paid line. */
  piece?: {
    mode: 'CREW' | 'EACH';
    rows?: { name: string; quantityMilli: number }[];
    rowRanges?: { fromRow: number; toRow: number }[];
    treesOverride?: number;
  };
  solutionMilli?: number;
  /** Tanks of the spray: the per-tank hint, and stored for the detail's dose line (P:15242 `tankN`, AN-163). */
  tankCount?: number;
  doseReason?: string;
  belowNormReason?: string;
  /** A split variety is marked «yığım bitdi» (AN-76): reason ≥ 3. */
  harvestDoneReason?: string;
  /** Harvest before the PHI waiting time ended (R-30, AN-72): reason ≥ 3. */
  phiReason?: string;
  /** Work before a spray's re-entry / wash time ended (AN-74): reason ≥ 3. */
  reEntryReason?: string;
  /** Material use differs from the linked recommendation (AN-75): reason ≥ 3. */
  agronomyReason?: string;
  /** The work date falls into a closed season (R-07f): reason ≥ 3, the note text (Q35). */
  lateReason?: string;
  attendeeIds: string[];
  wageStatus?: 'PAID' | 'PAYABLE';
  isCapex?: boolean;
  assignedById?: string;
  paidById?: string;
  note?: string;
  /** Only on a line with a machine: hours × 1000, at most 24 000 (S12:264). */
  machineHoursMilli?: number;
  /** Auto fuel issue `YN-` on the plan day, linked to the line and parcel (S12:278-280). */
  fuel?: { tankId: string; litresMilli: number };
  /** Irrigation water fact, required for the IRRIGATION group (AN-68): lake or null («göl yoxdur»), hours × 1000. */
  water?: { lakeId: string | null; hoursMilli: number };
};

/** PUT /v1/work-entries/{id}/phi-resolution (AN-73): the Sahib marks a PHI harvest lot handled; reason ≥ 5. */
export type PhiResolutionRequest = { farmId: string; reason: string };

/** PUT /v1/work-entries/{id}/water (AN-68): write or correct the fact of a completed line; `reason` when replacing. */
export type WaterRequest = {
  farmId: string;
  lakeId: string | null;
  hoursMilli: number;
  reason?: string;
};

/**
 * POST /v1/work-entries/{id}/complete-preview (AN-57, AN-61, AN-64, AN-66); `tankCount` feeds the per-tank hint,
 * `machineHoursMilli` the hourly driver pay.
 */
export type CompletePreviewRequest = Pick<
  CompleteRequest,
  | 'farmId'
  | 'actualMilli'
  | 'harvest'
  | 'materials'
  | 'solutionMilli'
  | 'tankCount'
  | 'piece'
  | 'fuel'
  | 'machineHoursMilli'
>;
export type PlanDayOver = NonNullable<z.infer<typeof planPreviewSchema>['dayOver']>;
