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
 * A field of the catalogue (BR-125 proposal `GET /v1/audit/fields`, AN-352): per module and diff field its kind, no
 * words; an `enum` lists its value codes. The app writes the words.
 */
export const auditFieldSchema = z.object({
  module: z.string(),
  field: z.string(),
  kind: z.string(),
  values: z.array(z.string()).optional(),
});
export type AuditField = z.infer<typeof auditFieldSchema>;
