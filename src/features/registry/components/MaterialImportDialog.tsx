import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { ImportModal, toast, type ImportDryRun, type ImportRowInput } from '@/shared/ui';
import { catalogKeys } from '../api/catalogApi';
import { materialFileApi, materialsSource } from '../api/materialsApi';
import {
  MATERIAL_IMPORT_FIELDS,
  MATERIAL_IMPORT_SYNONYMS,
  MATERIAL_IMPORT_TEMPLATE,
  MATERIAL_NUMBER_FIELDS,
  materialImportCsv,
  type MaterialImportField,
} from '../importConfig';
import { materialImportRefusalSchema, NAME_MAX, NAME_MIN } from '../schemas';

/** A refused line: its errors as one text, the app's words by the column the backend blames. */
type RowError = { code: string; value: string };

/** The `details` of a 422 `IM-rows` / `IM-format` (errors, skipped lines), or null for any other failure. */
function refusalOf(error: unknown, rule: 'IM-rows' | 'IM-format') {
  if (!isApiError(error) || error.rule !== rule) return null;
  const parsed = materialImportRefusalSchema.safeParse(error.details);
  return parsed.success ? parsed.data : null;
}

/** The template column (BR-96) of each field, as the backend names it in an error. */
const COLUMN_FIELD: Record<string, MaterialImportField> = {
  Ad: 'name',
  Vahid: 'unit',
  'Min qalıq': 'minQ',
  'PHI (gün)': 'phi',
  'Doza norması': 'dozaN',
  'Doza vahidi': 'dozaU',
};
/** A cell that reads as a number of at least 0 («2,5» = 2.5, P:9488): only to pick the error text. */
const isNumber = (cell: string) => {
  const value = Number(cell.replace(',', '.'));
  return cell !== '' && Number.isFinite(value) && value >= 0;
};

/**
 * «İmport — Materiallar» (BF1, owner Q250 a; map wiki/prototype/Registry Import Logic.md §3): the shared import modal on
 * `POST /v1/imports/materials` (BR-96): the mapped rows go as the backend's template CSV; its answer is listed per line:
 * a skipped line DƏYİŞİKSİZ (a name the orchard holds, never filled: owner Q160 b), a line of the 422 `IM-rows` XƏTA
 * with the app's text for the column it blames (name, number, unit, dose unit: owner Q542 b, Q637 a), the rest YENİ.
 * All or nothing (Q160 b).
 */
export function MaterialImportDialog({ farmId, onClose }: { farmId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // A row with no mapped cell is a blank line to the backend (skipped unread), so it is not sent.
  const filled = (rows: readonly ImportRowInput[]) =>
    rows.filter((row) => MATERIAL_IMPORT_FIELDS.some((field) => String(row[field] ?? '').trim()));
  const label = (field: Exclude<MaterialImportField, 'name'>) =>
    t(`registry.materialImport.fields.${field}`);

  /** The app's text for a cell the backend refused (by its column; the cell picks the name or PHI text). */
  const columnText = (
    values: Record<string, string>,
    column: string | undefined,
    message: string,
  ) => {
    const field = column ? COLUMN_FIELD[column] : undefined;
    const value = field ? (values[field] ?? '') : '';
    switch (field) {
      case 'name':
        return t(
          `registry.importRule.${value.length < NAME_MIN ? 'NAME_SHORT' : value.length > NAME_MAX ? 'NAME_LONG' : 'NAME_REPEATED'}`,
        );
      case 'phi':
        return t(`registry.materialImport.errors.${isNumber(value) ? 'PHI_WHOLE' : 'NUMBER'}`, {
          label: label(field),
          value,
        });
      case 'minQ':
      case 'dozaN':
        return t('registry.materialImport.errors.NUMBER', { label: label(field), value });
      case 'unit':
        return t('registry.materialImport.errors.UNIT', { value });
      case 'dozaU':
        return t('registry.materialImport.errors.DOSE_UNIT', { value });
      default:
        return column ? t('registry.importRowError', { column, message }) : message;
    }
  };

  const dryRun = async (input: ImportRowInput[], signal: AbortSignal) => {
    const rows = filled(input);
    const answer = await materialFileApi
      .importCatalog({ farmId, csv: materialImportCsv(rows), dryRun: true }, signal)
      .then(
        (result) => ({ result, refusal: null }),
        (error: unknown) => {
          const refusal = refusalOf(error, 'IM-rows');
          if (!refusal) throw error;
          return { result: null, refusal };
        },
      );
    // The backend's line N is the sent row N - 2 (the header is line 1).
    const listed = rows.map((row, index) => {
      const line = index + 2;
      const values = Object.fromEntries(
        MATERIAL_IMPORT_FIELDS.map((field) => [field, String(row[field] ?? '').trim()]),
      );
      const texts = (answer.refusal?.errors ?? [])
        .filter((item) => item.line === line)
        .map((item) => columnText(values, item.column, item.message));
      const error: RowError | null = texts.length
        ? { code: 'IM-rows', value: [...new Set(texts)].join('; ') }
        : null;
      const skipped = (answer.result ?? answer.refusal).skipped.some((item) => item.line === line);
      // A number shows as the stored figure would read (P:9488 «2,5» → «2.5»); a refused cell as typed in its text.
      const shown = Object.fromEntries(
        Object.entries(values).map(([field, value]) => [
          field,
          MATERIAL_NUMBER_FIELDS.includes(field as MaterialImportField) && isNumber(value)
            ? value.replace(',', '.')
            : value,
        ]),
      );
      return {
        line: row.line,
        status: error ? 'ERROR' : skipped ? 'UNCHANGED' : 'NEW',
        error,
        values: shown,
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
      title={t('registry.importDialogTitle', { list: t('registry.catalog.tabs.materials') })}
      fields={MATERIAL_IMPORT_FIELDS.map((field) => ({
        key: field,
        label: field === 'name' ? t('registry.importFields.name') : label(field),
        synonyms: MATERIAL_IMPORT_SYNONYMS[field],
      }))}
      template={MATERIAL_IMPORT_TEMPLATE}
      // Not under the catalogue key: the save's invalidation must not run the dry run again while the modal closes.
      dryRunKey={['materials-import', farmId]}
      dryRun={dryRun}
      errorText={(error) => error.value}
      failureText={(error) => {
        const format = refusalOf(error, 'IM-format');
        if (format) return t('registry.importFormat', { line: format.errors[0]?.line ?? 1 });
        return isApiError(error) && error.code === 'BAD_REQUEST'
          ? t('registry.importTooLarge')
          : null;
      }}
      save={(rows) =>
        materialFileApi
          .importCatalog({ farmId, csv: materialImportCsv(filled(rows)), dryRun: false })
          .then(async (result) => {
            // The new rows reach the catalogue list and every read of the materials (pickers, stock names).
            await Promise.all(
              [catalogKeys.tab('materials'), ...materialsSource.invalidates].map((queryKey) =>
                queryClient.invalidateQueries({ queryKey }),
              ),
            );
            toast.success(
              t('registry.importDone', { created: result.created, skipped: result.skipped.length }),
            );
          })
      }
      info={t('registry.materialImport.info')}
      onClose={onClose}
    />
  );
}
