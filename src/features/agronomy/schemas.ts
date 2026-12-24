import { z } from 'zod';
import { pageMetaSchema, type ApiSchemas } from '@/shared/api';

// `AgroTaskResponseDTO` of backend `main` cdf4568 (src/modules/agronomy/models/agro-task/agro-task-response.dto.ts:9-39).
// The optional keys are the prototype's that the backend lacks (owner Q686 a, Q687 a): the mock fills them, the real
// backend does not send them yet and the screen shows «—» (BR-126 .. BR-133).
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
  /** «AQ-nnn» (BR-129, owner Q687 a). */
  docNo: z.string().optional(),
  /** The structured recommendation (BR-129, owner Q686 a): target, preparations with dose, method, sorts. */
  target: z.string().nullable().optional(),
  materials: z
    .array(
      z.object({
        materialId: z.string(),
        name: z.string(),
        dose: z.number().nullable(),
        doseUnit: doseUnitSchema,
      }),
    )
    .optional(),
  method: z.enum(['SPRAY', 'FERTIGATION', 'ROOT']).nullable().optional(),
  varieties: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
  /** BR-127. */
  dueDate: z.string().nullable().optional(),
  /** From the linked work entries (BR-128). */
  state: z.enum(['OPEN', 'IN_WORK', 'EXECUTED', 'DONE']).optional(),
  isLate: z.boolean().optional(),
  lateDays: z.number().int().nullable().optional(),
  /** The work entries made from it, cancelled ones left out (BR-128, AN-75). */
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
  /** What the completed / partial links used (BR-132): figures of the backend, the card formats them. */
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
  /** BR-131 (owner Q690 a). */
  evaluation: z
    .object({
      result: z.enum(['EFFECTIVE', 'REPEAT']),
      byName: z.string().nullable(),
      at: z.string(),
      repeatDocNo: z.string().nullable(),
    })
    .nullable()
    .optional(),
  /** Days since the execution while not evaluated, 0 below five (BR-133). */
  evaluationDueDays: z.number().int().optional(),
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

/** The page's `meta` with the orchard's counts the backend is asked for (BR-126 «Açıq: N», BR-127 «N gecikmiş»). */
export const agroTaskMetaSchema = pageMetaSchema.extend({
  openCount: z.number().int().optional(),
  lateCount: z.number().int().optional(),
});

export type AgroTask = z.infer<typeof agroTaskSchema>;
export type DoseUnit = z.infer<typeof doseUnitSchema>;
export type Preparation = z.infer<typeof preparationSchema>;
