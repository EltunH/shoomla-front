import { z } from 'zod';

// `GET /v1/alerts` rows and `/summary` (openapi `AlertResponseDTO` :53917, `AlertSummaryResponseDTO` :54535). The
// backend derives every alert and sends no text: the app words the row from `code` and the figures. Extras the contract
// lacks are optional, so today's backend parses and the text shows «—» where one is missing: the names (AN-326), the
// figures of the texts (AN-327 .. AN-329), the seen key (BR-90) and the codes of BR-93 .. BR-95.

export const ALERT_CATEGORIES = [
  'FINANCE',
  'FIELD',
  'LAND',
  'STOCK',
  'MACHINERY',
  'IRRIGATION',
] as const;
export type AlertCategory = (typeof ALERT_CATEGORIES)[number];

const id = z.string().nullable();
const whole = z.number().int().nullable();
const day = z.string().nullable();
const extraText = z.string().nullish();
const extraWhole = z.number().int().nullish();

export const alertSchema = z.object({
  /** A code the app does not know yet still lists, worded «—» (a newer backend). */
  code: z.string(),
  category: z.enum(ALERT_CATEGORIES),
  severity: z.enum(['RED', 'AMBER']),
  farmId: z.string(),
  partyId: id,
  workEntryId: id,
  saleId: id,
  docNo: z.string().nullable(),
  businessDate: day,
  dueDate: day,
  salaryMonth: z.string().nullable(),
  overdueDays: whole,
  amountOpen: whole,
  seasonId: id,
  varietyId: id,
  balanceGram: whole,
  parcelId: id,
  safeOn: day,
  employeeIds: z.array(z.string()).nullable(),
  leaseEnd: day,
  remainingDays: whole,
  rowsUnplanted: whole,
  materialId: id,
  inStockMilli: whole,
  minMilli: whole,
  machineId: id,
  counterMilli: whole,
  targetMilli: whole,
  inspectionDays: whole,
  tankId: id,
  leftMilli: whole,
  expectedMilli: whole,
  countedMilli: whole,
  litresMilli: whole,
  hoursMilli: whole,
  normMilli: whole,
  count: whole,
  userId: id,
  lockDateOld: day,
  lockDateNew: day,
  noticeAt: day,
  planId: id,
  /** BR-90: what the «Görüldü» mark is kept under (the kind, the farm, the target; no figures). */
  seenKey: extraText,
  // AN-326: the names the texts need, so a role that cannot read the source module still reads the row.
  partyName: extraText,
  userName: extraText,
  materialName: extraText,
  unitName: extraText,
  machineName: extraText,
  tankName: extraText,
  varietyName: extraText,
  productName: extraText,
  parcelPosition: extraWhole,
  taskName: extraText,
  names: z.array(z.string()).nullish(),
  // AN-327: finance figures.
  balance: extraWhole,
  harvestedGram: extraWhole,
  soldGram: extraWhole,
  ageDays: extraWhole,
  thresholdDays: extraWhole,
  leftGram: extraWhole,
  place: extraText,
  lotId: extraText,
  isPurchase: z.boolean().nullish(),
  // AN-328: field figures.
  reason: extraText,
  doseLines: z.array(z.object({ materialName: z.string(), pct: z.number() })).nullish(),
  everyDays: extraWhole,
  // AN-329: machinery figures.
  diffMilli: extraWhole,
  pctE1: extraWhole,
  tolPct: extraWhole,
  lossAmount: extraWhole,
  lphMilli: extraWhole,
});
export type Alert = z.infer<typeof alertSchema>;

const counts = z.object({
  finance: z.number().int(),
  field: z.number().int(),
  land: z.number().int(),
  stock: z.number().int(),
  machinery: z.number().int(),
  irrigation: z.number().int(),
});

export const alertSummarySchema = z.object({
  total: z.number().int(),
  byCategory: counts,
  bySeverity: z.object({ red: z.number().int(), amber: z.number().int() }),
  /** AN-328: below-norm rows of the scope on any day; absent = unknown (the period row shows with «Sahə»). */
  belowNormRows: extraWhole,
});
export type AlertSummary = z.infer<typeof alertSummarySchema>;

export const seenAnswerSchema = z.object({ key: z.string(), seen: z.boolean() });
