import { z } from 'zod';
import { isApiError } from '@/shared/api';

/**
 * The backend's import caps (api/openapi.json:53676, :53709 `csv` maxLength 102 400 → 422 VALIDATION; «at most 20000
 * data rows (422 IM-format)», the first line over named, :30862). A request body over 100 KB (UTF-8 bytes) is its 400
 * BAD_REQUEST, before the `csv` rule (the mock's `importBodyTooLarge`; BE all-exceptions.filter.ts:64-71).
 */
export const IMPORT_CSV_MAX = 102_400;
export const IMPORT_ROWS_MAX = 20_000;
export const IMPORT_BODY_MAX = 100 * 1024;

/** A file the backend would refuse for its size, found before it is sent (owner Q654 a). */
export class ImportCapError extends Error {
  constructor(readonly cap: 'size' | 'rows') {
    super(`The import is over the ${cap} cap`);
    this.name = 'ImportCapError';
  }
}

/**
 * Before a CSV import is sent (owner Q654 a): more than 20 000 data rows first (the more exact text: a template row is
 * at least 6 characters, so 20 001 rows are over the size too), then more than 102 400 characters in `csv`, then the
 * JSON body over 100 KB as the backend measures it (UTF-8 bytes: «ə» is 2, a JSON-escaped line break 2; gate FX5 G-4).
 * `body` is the write's body, one byte over the dry run's (`dryRun: false`).
 */
export function checkImportCaps(body: { csv: string; [field: string]: unknown }, rows: number) {
  if (rows > IMPORT_ROWS_MAX) throw new ImportCapError('rows');
  if (body.csv.length > IMPORT_CSV_MAX) throw new ImportCapError('size');
  if (new TextEncoder().encode(JSON.stringify(body)).length > IMPORT_BODY_MAX) {
    throw new ImportCapError('size');
  }
}

const formatLines = z.object({ errors: z.array(z.object({ line: z.number() })).min(1) });

const TOO_LARGE = 'registry.importTooLarge' as const;
const TOO_MANY_ROWS = 'registry.importTooManyRows' as const;

/** The text key of a size refusal, found before sending or answered (owner Q654 a); null for any other failure. */
export function importCapKey(error: unknown) {
  if (error instanceof ImportCapError) return error.cap === 'rows' ? TOO_MANY_ROWS : TOO_LARGE;
  if (!isApiError(error)) return null;
  // The body over 100 KB (400) or the csv over 102 400 characters (422 on `csv`).
  if (error.code === 'BAD_REQUEST' || (error.code === 'VALIDATION' && error.field === 'csv')) {
    return TOO_LARGE;
  }
  // IM-format naming a line past the header and 20 000 rows: the row cap, not a broken template.
  const line = formatLines.safeParse(error.details).data?.errors[0]?.line ?? 0;
  return error.rule === 'IM-format' && line > IMPORT_ROWS_MAX + 1 ? TOO_MANY_ROWS : null;
}
