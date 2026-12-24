import { z } from 'zod';
import { pageMetaSchema, type ApiSchemas } from '@/shared/api';

// `GET /v1/audit` (openapi `AuditEntryResponseDTO`, backend `audit-entry-response.dto.ts:15-70`). The backend stores
// raw values in `diff` (uuids, qəpik, cm, enum codes) and sends codes, not texts: the app words them.

const roleSchema = z.enum(['OWNER', 'ACCOUNTANT', 'MANAGER', 'AGRONOMIST', 'OPERATOR', 'VIEWER']);

export const auditEntrySchema = z.object({
  id: z.string(),
  occurredAt: z.string(),
  actorKind: z.enum(['USER', 'SYSTEM', 'PLATFORM']),
  actorId: z.string().nullable(),
  actorName: z.string().nullable(),
  /** Stamped when the row was written; null for SYSTEM / PLATFORM. */
  actorRole: roleSchema.nullable(),
  farmId: z.string().nullable(),
  /** A code the app does not know yet still lists (a newer backend). */
  sourceModule: z.string(),
  sourceEntityId: z.string().nullable(),
  operation: z.string(),
  diff: z.array(z.object({ field: z.string(), old: z.unknown(), new: z.unknown() })),
  reason: z.string().nullable(),
  docNo: z.string().nullable(),
  errorCode: z.string().nullable(),
  rule: z.string().nullable(),
  /** BR-122: the name of each id in `diff`; a base row's `systemKey` is worded by the app. */
  names: z.record(z.string(), z.object({ name: z.string(), systemKey: z.string().nullable() })),
  /** The row is older than the kept names: they are read now. */
  namesApproximate: z.boolean(),
}) satisfies z.ZodType<ApiSchemas['AuditEntryResponseDTO']>;

export type AuditEntry = z.infer<typeof auditEntrySchema>;

/**
 * The page window + the unfiltered total of the reader's journal the count needs, capped at 10 000 like `total`
 * (BR-119, AN-347); without it «—».
 */
export const auditMetaSchema = pageMetaSchema.extend({
  totalAll: z.number().int().optional(),
  totalAllCapped: z.boolean().optional(),
});

/**
 * The form of a value (`GET /v1/audit/fields`, BR-125): its kind; `unit` of a milli, `values` of an enum, `of` the object
 * an id names, `element` of a list, `shape` the members of an object (each with its `field`), `forms` of a oneOf.
 */
export type AuditForm = {
  field?: string | undefined;
  kind: string;
  unit?: string | undefined;
  values?: string[] | undefined;
  of?: string | undefined;
  element?: AuditForm | undefined;
  shape?: AuditForm[] | undefined;
  forms?: AuditForm[] | undefined;
};
const formShape = {
  // Open texts: a kind the app does not know yet shows the value as sent.
  kind: z.string(),
  unit: z.string().optional(),
  values: z.array(z.string()).optional(),
  of: z.string().optional(),
};
const auditFormSchema: z.ZodType<AuditForm> = z.lazy(() =>
  z.object({
    ...formShape,
    field: z.string().optional(),
    element: auditFormSchema.optional(),
    shape: z.array(auditFormSchema).optional(),
    forms: z.array(auditFormSchema).optional(),
  }),
);

/**
 * A field of the catalogue: per module and diff field its form, no words (the app writes them). A name built at run time
 * is a template («batch:{batch}», «{holder}.{toggle}»); `keys` limits its parts.
 */
export const auditFieldSchema = z.object({
  ...formShape,
  module: z.string(),
  field: z.string(),
  element: auditFormSchema.optional(),
  shape: z.array(auditFormSchema).optional(),
  forms: z.array(auditFormSchema).optional(),
  keys: z.record(z.string(), z.object({ values: z.array(z.string()).optional() })).optional(),
});
export type AuditField = z.infer<typeof auditFieldSchema>;
