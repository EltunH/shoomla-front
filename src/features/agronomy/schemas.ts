import { z } from 'zod';
import { pageMetaSchema } from '@/shared/api';

// `AgroTaskResponseDTO` of backend `main` cdf4568 (src/modules/agronomy/models/agro-task/agro-task-response.dto.ts:9-39).
// The optional keys are the prototype's that the backend lacks (owner Q686 a, Q687 a): the mock fills them, the real
// backend does not send them yet and the screen shows «—» (BR-126 .. BR-129).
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
  /** BR-127. */
  dueDate: z.string().nullable().optional(),
  /** From the linked work entries (BR-128). */
  state: z.enum(['OPEN', 'IN_WORK', 'EXECUTED', 'DONE']).optional(),
  isLate: z.boolean().optional(),
  lateDays: z.number().int().nullable().optional(),
});

/** The page's `meta` with the orchard's counts the backend is asked for (BR-126 «Açıq: N», BR-127 «N gecikmiş»). */
export const agroTaskMetaSchema = pageMetaSchema.extend({
  openCount: z.number().int().optional(),
  lateCount: z.number().int().optional(),
});

export type AgroTask = z.infer<typeof agroTaskSchema>;
