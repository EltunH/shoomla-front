import { z } from 'zod';
import { pageMetaSchema, type ApiSchemas } from '@/shared/api';

// `AgroTaskResponseDTO` (BE src/modules/agronomy/models/agro-task/agro-task-response.dto.ts).
/** The prototype's four dose units (P:3575-3579). */
const doseUnitSchema = z.enum(['L_PER_HA', 'KG_PER_HA', 'ML_PER_100L', 'G_PER_100L']);

export const agroTaskSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  // Null: the whole orchard.
  parcelId: z.string().nullable(),
  text: z.string(),
  priority: z.enum(['NORMAL', 'IMPORTANT', 'URGENT']),
  status: z.enum(['OPEN', 'DONE']),
  taskDate: z.string(),
  authorName: z.string().nullable(),
  doneByName: z.string().nullable(),
  doneAt: z.string().nullable(),
  doneNote: z.string().nullable(),
  /** «AQ-nnn»; null on a row written before the numbers. */
  docNo: z.string().nullable(),
  /** The structured recommendation: target, preparations with the dose in thousandths, method, sorts. */
  target: z.string().nullable(),
  materials: z.array(
    z.object({
      materialId: z.string(),
      name: z.string(),
      doseMilli: z.number().int().nullable(),
      doseUnit: doseUnitSchema,
    }),
  ),
  method: z.enum(['SPRAY', 'FERTIGATION', 'ROOT']).nullable(),
  varieties: z.array(z.object({ id: z.string(), name: z.string() })),
  dueDate: z.string().nullable(),
  /** From the linked work entries. */
  state: z.enum(['OPEN', 'IN_WORK', 'EXECUTED', 'DONE']),
  isLate: z.boolean(),
  lateDays: z.number().int().nullable(),
  /** The work entries made from it, cancelled ones left out; no key for a reader without the field-work right. */
  links: z
    .array(
      z.object({
        workEntryId: z.string(),
        docNo: z.string(),
        workDate: z.string(),
        status: z.enum(['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED']),
      }),
    )
    .optional(),
  /** What the completed / partial links used, left out like `links`; the card formats the figures. */
  fact: z
    .array(
      z.object({
        workEntryId: z.string(),
        docNo: z.string(),
        materials: z.array(
          z.object({
            name: z.string(),
            usedMilli: z.number().int(),
            unit: z.string(),
            unitKey: z.string().nullable(),
            actualDoseMilli: z.number().int().nullable(),
            doseUnit: doseUnitSchema.nullable(),
            deviationPct: z.number().nullable(),
          }),
        ),
        diffReason: z.string().nullable(),
        doseReason: z.string().nullable(),
      }),
    )
    .optional(),
  evaluation: z
    .object({
      result: z.enum(['EFFECTIVE', 'REPEAT']),
      byName: z.string().nullable(),
      at: z.string(),
      repeatDocNo: z.string().nullable(),
    })
    .nullable(),
  /** Days since the execution while not evaluated, 0 below five. */
  evaluationDueDays: z.number().int(),
});

/**
 * A preparation of the orchard's catalogue, `GET /v1/materials/catalog?farmId&isPreparation=true` (`MaterialResponseDTO`):
 * the keys the form reads, its dose prefill and its safety line (map §6, P:11888-11898).
 */
export const preparationSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  active: z.boolean(),
  phiDays: z.number().int().nullable(),
  doseNormMilli: z.number().int().nullable(),
  doseUnit: doseUnitSchema.nullable(),
  reiHandDays: z.number().int().nullable(),
  reiMachineDays: z.number().int().nullable(),
  washHours: z.number().int().nullable(),
} satisfies Partial<Record<keyof ApiSchemas['MaterialResponseDTO'], z.ZodType>>);

/** `GET /v1/agro-targets` (BR-135): the farm's targets, the nine base ones (`systemKey`) and its additions (null). */
export const agroTargetSchema = z.object({
  systemKey: z.string().nullable(),
  name: z.string(),
}) satisfies z.ZodType<ApiSchemas['AgroTargetResponseDTO']>;

/** The page's `meta` with the orchard's counts, whatever the page («Açıq: N», «N gecikmiş»). */
export const agroTaskMetaSchema = pageMetaSchema.extend({
  openCount: z.number().int(),
  lateCount: z.number().int(),
});

export type AgroTask = z.infer<typeof agroTaskSchema>;
export type DoseUnit = z.infer<typeof doseUnitSchema>;
export type Preparation = z.infer<typeof preparationSchema>;
