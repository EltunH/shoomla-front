import { z } from 'zod';
import { apiRequest } from '@/shared/api';

/** The export drawer's types (P:14232); `money` types are left out for a role without finance money (R-63). */
export const EXPORT_TYPES = [
  { type: 'ziyan', money: false, need: 'AN-115' },
  { type: 'fin', money: true, need: 'AN-115' },
  { type: 'fw', money: false, need: 'AN-144' },
  { type: 'maya', money: true, need: 'AN-115' },
  { type: 'mayaiz', money: true, need: 'AN-115' },
  { type: 'audit', money: true, need: 'AN-174' },
  { type: 'anbar', money: false, need: 'AN-89' },
  { type: 'cilame', money: false, need: 'AN-175' },
  { type: 'kvartal', money: false, need: 'AN-156' },
  { type: 'tabel', money: false, need: 'AN-164' },
] as const;
export type ExportType = (typeof EXPORT_TYPES)[number]['type'];
/** Types whose file the backend builds today (mocked): the rest show their need (S3 B3 `ziyan`, S3 B10a `anbar`). */
export const BUILT_EXPORTS: readonly ExportType[] = ['ziyan', 'anbar'];

const previewSchema = z.object({ rowCount: z.number().int() });
const fileSchema = z.object({
  fileName: z.string(),
  content: z.string(),
  rowCount: z.number().int(),
});

/** The filters of the screen the drawer was opened from, sent as they are (the Ziyan journal: category, q, from, to). */
export type ExportQuery = Record<string, string>;

export const exportKeys = {
  preview: (type: ExportType, query: ExportQuery) => ['exports', 'preview', type, query] as const,
};

/** AN-115 (inferred paths): the row count for the hint and the file itself, both built by the backend. */
export const exportsApi = {
  preview: (type: ExportType, query: ExportQuery, signal?: AbortSignal) =>
    apiRequest('/exports/preview', previewSchema, {
      query: { type, ...query },
      ...(signal ? { signal } : {}),
    }),
  file: (type: ExportType, query: ExportQuery) =>
    apiRequest('/exports', fileSchema, { query: { type, ...query } }),
};
