import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, MILLI, QEPIK_PER_MANAT } from '@/features/field-work';
import { materialName } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { checkImportCaps, importCapKey } from '@/shared/lib/importCaps';
import { ImportModal, toast, type ImportDryRun, type ImportRowInput } from '@/shared/ui';
import { materialKeys, materialsApi } from '../api/materialsApi';
import { useImportStockMutation } from '../api/useMaterialsMutations';
import {
  STOCK_IMPORT_FIELDS,
  STOCK_IMPORT_HEADER,
  STOCK_IMPORT_SYNONYMS,
  STOCK_IMPORT_TEMPLATE,
  stockImportCells,
  stockImportCsv,
} from '../importConfig';
import { stockImportRefusalSchema } from '../schemas';

type StockImportDialogProps = { farmId: string; onClose: () => void };
/** A refused line: its errors as one text, the app's words by the column the backend blames (AN-289). */
type RowError = { code: string; value: string };

/** The `details.errors` of a 422 `IM-rows` / `IM-format`, or null for any other failure. */
function refusalOf(error: unknown, rule: 'IM-rows' | 'IM-format') {
  if (!isApiError(error) || error.rule !== rule) return null;
  const parsed = stockImportRefusalSchema.safeParse(error.details);
  return parsed.success ? parsed.data.errors : null;
}

/**
 * «İmport — Anbar ilkin qalığı — «köhnə qeyd» kimi» (audit M-04, S3 IM3, BW8h3): the shared import modal on
 * `POST /v1/imports/opening-stock`: the mapped rows go as the backend's template CSV (numbers rounded per owner Q187 a);
 * its answer is listed per line: a skipped line DƏYİŞİKSİZ (an earlier line's «faylda təkrar»), a line of the 422
 * `IM-rows` XƏTA with the app's text for the column it blames, every line XƏTA on a 423 (today in the closed period), the
 * rest YENİ. All or nothing (owner Q160 b). A line is named by the catalogue material the backend matched (pending
 * BR-82 `matched`, owner Q591 c), else as typed.
 */
export function StockImportDialog({ farmId, onClose }: StockImportDialogProps) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const write = useImportStockMutation(farmId);
  // A write refused after a clean dry run (the data changed meanwhile, gate BG5 G-11): the modal reads the dry run again
  // at once, and for that same file the preview lists the write's own verdict (a ref: the refetch runs before a render).
  const refusedWrite = useRef<{
    csv: string;
    errors: ReturnType<typeof refusalOf>;
    locked: boolean;
  } | null>(null);
  // A row with no mapped cell is a blank line to the backend (skipped unread), so it is not sent.
  const filled = (rows: readonly ImportRowInput[]) =>
    rows.filter((row) => STOCK_IMPORT_FIELDS.some((field) => String(row[field] ?? '').trim()));

  /** The app's text for a cell the backend refused: by its column, the cell decides between the texts. */
  const columnText = (row: ImportRowInput, column: string | undefined) => {
    const cells = stockImportCells(row);
    const [material, qty, price, note] = STOCK_IMPORT_HEADER;
    const code =
      column === material
        ? cells.material
          ? 'UNKNOWN_MATERIAL'
          : 'EMPTY_MATERIAL'
        : column === qty
          ? cells.qtyMilli === null && cells.qty !== ''
            ? 'QTY_NOT_NUMBER'
            : 'QTY_NOT_POSITIVE'
          : column === price
            ? cells.priceQepik === null
              ? 'PRICE_NOT_NUMBER'
              : 'PRICE_RANGE'
            : column === note
              ? 'NOTE_TOO_LONG'
              : 'ROW';
    return t(`materials.import.errors.${code}`, { value: cells.material });
  };

  const dryRun = async (input: ImportRowInput[], signal: AbortSignal) => {
    const rows = filled(input);
    const csv = stockImportCsv(rows);
    // Over the backend's size caps nothing is sent (owner Q654 a); «Yaz» sends only rows this check passed.
    checkImportCaps({ farmId, csv, dryRun: false }, rows.length);
    const refused = refusedWrite.current?.csv === csv ? refusedWrite.current : null;
    refusedWrite.current = refused;
    const answer = refused
      ? { result: null, errors: refused.errors, locked: refused.locked }
      : await materialsApi.importOpeningStock({ farmId, csv, dryRun: true }, signal).then(
          (result) => ({ result, errors: null, locked: false }),
          (error: unknown) => {
            // Today in the closed period (R-52): every batch would be dated today, so every row is refused.
            if (isApiError(error) && error.code === 'LOCKED') {
              return { result: null, errors: null, locked: true };
            }
            const errors = refusalOf(error, 'IM-rows');
            if (!errors) throw error;
            return { result: null, errors, locked: false };
          },
        );
    // The backend's line N is the sent row N - 2 (the header is line 1).
    const listed = rows.map((row, index) => {
      const line = index + 2;
      const cells = stockImportCells(row);
      // The preview writes a number as the stock keeps it, raw like the prototype (owner Q188 a), else as typed.
      const raw = (scaled: number | null, typed: string, scale: number) =>
        scaled === null ? typed : fromScaled(scaled, scale).replace(',', '.');
      // The catalogue material the backend matched names the line (BR-82, owner Q591 c); else the name as typed.
      const matched = answer.result?.matched.find((item) => item.line === line);
      const values = {
        material: matched
          ? materialName({ systemKey: matched.systemKey, name: matched.materialName }, t)
          : cells.material,
        qty: raw(cells.qtyMilli, cells.qty, MILLI),
        price: raw(cells.priceQepik, cells.price, QEPIK_PER_MANAT),
        note: cells.note,
      };
      const texts = answer.locked
        ? [t('materials.import.errors.LOCKED')]
        : (answer.errors ?? [])
            .filter((item) => item.line === line)
            .map((item) => columnText(row, item.column));
      const skipped = answer.result?.skipped.find((item) => item.line === line);
      const error: RowError | null = texts.length
        ? { code: 'IM-rows', value: [...new Set(texts)].join('; ') }
        : null;
      return {
        line: row.line,
        status: error ? 'ERROR' : skipped ? 'UNCHANGED' : 'NEW',
        error,
        note:
          skipped?.reason === 'REPEATED'
            ? t('materials.import.skip.REPEATED')
            : skipped?.reason === 'OTHER_FARM'
              ? t('registry.importSkip.OTHER_FARM')
              : null,
        values,
      } as const;
    });
    const count = (status: string) => listed.filter((row) => row.status === status).length;
    return {
      rows: listed,
      // All or nothing (owner Q160 b): the listed rows are counted only when the backend refused them.
      counts: answer.result
        ? {
            new: answer.result.created,
            unchanged: answer.result.skipped.length,
            error: 0,
            writable: answer.result.created,
          }
        : { new: count('NEW'), unchanged: count('UNCHANGED'), error: count('ERROR'), writable: 0 },
    } satisfies ImportDryRun<RowError>;
  };

  return (
    <ImportModal
      title={t('materials.import.title')}
      fields={STOCK_IMPORT_FIELDS.map((field) => ({
        key: field,
        label: t(`materials.import.fields.${field}`),
        synonyms: STOCK_IMPORT_SYNONYMS[field],
      }))}
      template={STOCK_IMPORT_TEMPLATE}
      dryRunKey={materialKeys.importDryRun(farmId)}
      dryRun={dryRun}
      errorText={(error) => error.value}
      failureText={(error) => {
        // Over the body limit (400), the csv's 102 400 characters (422 on `csv`) or the row cap (IM-format).
        const cap = importCapKey(error);
        if (cap) return t(cap);
        const format = refusalOf(error, 'IM-format');
        if (format) return t('registry.importFormat', { line: format[0]?.line ?? 1 });
        // A refused write: its lines are listed in the preview; the lock names its farm as the other dialogs do.
        if (refusalOf(error, 'IM-rows')) return t('materials.import.writeRefused');
        return isApiError(error) && error.code === 'LOCKED' ? writeErrorText(error) : null;
      }}
      save={(rows) => {
        const csv = stockImportCsv(filled(rows));
        return write.mutateAsync(csv).then(
          (result) =>
            toast.success(
              t('materials.import.done', {
                created: result.created,
                skipped: result.skipped.length,
              }),
            ),
          (error: unknown) => {
            const locked = isApiError(error) && error.code === 'LOCKED';
            const errors = refusalOf(error, 'IM-rows');
            if (locked || errors) refusedWrite.current = { csv, errors, locked };
            throw error;
          },
        );
      }}
      info={t('materials.import.info')}
      onClose={onClose}
    />
  );
}
