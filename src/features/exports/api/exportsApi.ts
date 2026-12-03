import { z } from 'zod';
import { ALL_FARMS_ID, apiFile, apiRequest, type ApiQuery } from '@/shared/api';
import type { ModuleId } from '@/shared/config/routes';

/**
 * The export drawer's types (P:14232); `money` types are left out for a role without finance money (R-63). A type is
 * only for the roles that read its `module` (owner Q131 b, replaces gate B10a G-1): the Ziyan journal is a Maliyyə tab,
 * the money types stay with the finance readers; `cilame` lists completed spraying works (AN-175), so Sahə işləri.
 */
export const EXPORT_TYPES = [
  { type: 'ziyan', money: false, need: 'AN-115', module: 'finance' },
  { type: 'fin', money: true, need: 'AN-115', module: 'finance' },
  { type: 'fw', money: false, need: 'AN-144', module: 'fieldWork' },
  { type: 'maya', money: true, need: 'AN-115', module: 'finance' },
  { type: 'mayaiz', money: true, need: 'AN-115', module: 'finance' },
  // The journal readers (Q131 b, LG4-32); the money gate stays (P:14231).
  { type: 'audit', money: true, need: 'AN-174', module: 'audit' },
  { type: 'anbar', money: false, need: 'AN-89', module: 'materials' },
  { type: 'cilame', money: false, need: 'AN-175', module: 'fieldWork' },
  { type: 'kvartal', money: false, need: 'AN-156', module: 'orchards' },
  { type: 'tabel', money: false, need: 'AN-164', module: 'fieldWork' },
] as const satisfies readonly { type: string; money: boolean; need: string; module: ModuleId }[];
export type ExportType = (typeof EXPORT_TYPES)[number]['type'];
/**
 * Types whose file the backend builds today (mocked): the rest show their need (S3 B3 `ziyan`, S3 B10a `anbar`, S3
 * B20a `fw`, S3 B20b `tabel`, S3 B20c `kvartal`, S3 FC3 `fin` / `maya` / `mayaiz`, LG4 `audit`).
 */
export const BUILT_EXPORTS: readonly ExportType[] = [
  'ziyan',
  'fin',
  'fw',
  'maya',
  'mayaiz',
  'audit',
  'anbar',
  'kvartal',
  'tabel',
];

/** `rowCountCapped`: the window holds more rows than the file may (the audit file, BR-124 proposal, 10 000). */
const previewSchema = z.object({
  rowCount: z.number().int(),
  rowCountCapped: z.boolean().optional(),
});
const fileSchema = z.object({
  fileName: z.string(),
  content: z.string(),
  rowCount: z.number().int(),
});

/**
 * The filters of the screen the drawer was opened from, sent as they are (the Ziyan journal: category, q, from, to); a
 * list repeats its key (the audit search codes, BR-123).
 */
export type ExportQuery = Record<string, string | readonly string[]>;

export const exportKeys = {
  preview: (type: ExportType, query: ExportQuery) => ['exports', 'preview', type, query] as const,
};

/**
 * The row count for the hint and the file itself, both built by the backend. The kvartal list is the backend's CSV
 * `GET /v1/parcels/export?farmId` (BW8j9); every other type, and every count, stays on the frontend routes
 * `/exports?type=` (AN-115, pending BR-09; the tabel sheet owner Q571 b, the count owner rule «frontend logic first»).
 */
export const exportsApi = {
  preview: (type: ExportType, query: ExportQuery, signal?: AbortSignal) =>
    apiRequest('/exports/preview', previewSchema, {
      query: { type, ...query },
      ...(signal ? { signal } : {}),
    }),
  file: async (
    type: ExportType,
    query: ExportQuery,
  ): Promise<{ fileName: string; content: string | ArrayBuffer }> => {
    if (type !== 'kvartal')
      return apiRequest('/exports', fileSchema, { query: { type, ...query } });
    const file = await apiFile('/parcels/export', {
      query: {
        farmId: typeof query.farmId === 'string' ? query.farmId : ALL_FARMS_ID,
      } satisfies ApiQuery<'/v1/parcels/export', 'get'>,
    });
    return { fileName: file.fileName ?? `${type}.csv`, content: file.content };
  },
};
