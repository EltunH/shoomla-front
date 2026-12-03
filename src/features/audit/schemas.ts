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
}) satisfies z.ZodType<ApiSchemas['AuditEntryResponseDTO']>;

export type AuditEntry = z.infer<typeof auditEntrySchema>;

/** The page window + the unfiltered total of the reader's journal the count needs (BR-119, AN-347); without it «—». */
export const auditMetaSchema = pageMetaSchema.extend({ totalAll: z.number().int().optional() });
