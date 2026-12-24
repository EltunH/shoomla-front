import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError, queryRoots } from '@/shared/api';
import { checkImportCaps, importCapKey } from '@/shared/lib/importCaps';
import { ImportModal, toast, type ImportDryRun, type ImportRowInput } from '@/shared/ui';
import {
  CATALOG_FARM_COLUMN,
  CATALOG_FARM_FIELD,
  CATALOG_FARM_SYNONYMS,
  isImportNumber,
  nameKey,
} from '../importConfig';
import { importRefusalSchema, NAME_MAX, NAME_MIN } from '../schemas';

/** A refused line: its errors as one text, the app's words by the column the backend blames. */
type RowError = { code: string; value: string };

/** The `details` of a 422 `IM-rows` / `IM-format` (errors, skipped lines), or null for any other failure. */
function refusalOf(error: unknown, rule: 'IM-rows' | 'IM-format') {
  if (!isApiError(error) || error.rule !== rule) return null;
  const parsed = importRefusalSchema.safeParse(error.details);
  return parsed.success ? parsed.data : null;
}

export type CatalogImportProps<F extends string> = {
  farmId: string;
  onClose: () => void;
  title: string;
  /** Not under the catalogue key: the save's invalidation must not run the dry run again while the modal closes. */
  dryRunKey: readonly unknown[];
  /** The fields in mapping order, `name` first. */
  fields: readonly F[];
  label: (field: F) => string;
  synonyms: Record<F, readonly string[]>;
  template: { fileName: string; content: string };
  /** Their preview cell shows «2,5» as «2.5» (P:9488). */
  numberFields: readonly F[];
  /** A field's preview cell as the stored row will read (BF1c: a product in its own spelling, P:9513-9514). */
  display?: Partial<Record<F, (value: string) => string>>;
  /** The template column of each field, as the backend names it in an error. */
  columns: Record<string, F>;
  /** The app's text for a refused cell of a field other than the name. */
  cellText?: (field: Exclude<F, 'name'>, value: string) => string;
  /** The app's text by the backend's `code`, any field (parties); null: a code it does not know, the text by column. */
  codeText?: (code: string | undefined, field: F, value: string) => string | null;
  /** The name text when no earlier line holds it (a name another list of the orchard holds); else «faylda təkrar ad». */
  takenText?: string;
  toCsv: (rows: readonly ImportRowInput[]) => string;
  importCatalog: (
    body: { farmId: string; csv: string; dryRun: boolean },
    signal?: AbortSignal,
  ) => Promise<{ created: number; skipped: readonly { line: number; reason: string }[] }>;
  /** The reads the new rows reach. */
  invalidates: readonly QueryKey[];
  info: string;
};

/**
 * A registry import (parties AR-16, catalogues BF1; owner Q250 a; map wiki/prototype/Registry Import Logic.md §3): the
 * shared import modal on the list's import route: the mapped rows go as the backend's template CSV; its answer is listed
 * per line: a skipped line DƏYİŞİKSİZ (a name the orchard holds, never filled: owner Q160 b), a line of the 422 `IM-rows`
 * XƏTA with the app's text for the column it blames (owner Q542 b), the rest YENİ. All or nothing (Q160 b).
 */
export function CatalogImportDialog<F extends string>({
  farmId,
  onClose,
  title,
  dryRunKey,
  fields,
  label,
  synonyms,
  template,
  numberFields,
  display,
  columns,
  cellText,
  codeText,
  takenText,
  toCsv,
  importCatalog,
  invalidates,
  info,
}: CatalogImportProps<F>) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // A row with no mapped cell is a blank line to the backend (skipped unread), so it is not sent.
  const filled = (rows: readonly ImportRowInput[]) =>
    rows.filter((row) => fields.some((field) => String(row[field] ?? '').trim()));

  /** The app's text for a cell the backend refused (by its column; the name text by its length and earlier lines). */
  const columnText = (
    values: Record<string, string>,
    earlier: readonly string[],
    { column, code, message }: { column?: string; code?: string; message: string },
  ) => {
    // A «Bağ» naming no orchard of the organisation (owner Q658 a).
    if (column === CATALOG_FARM_COLUMN) return t('registry.importRule.FARM_UNKNOWN');
    const field = column ? columns[column] : undefined;
    const plain = column ? t('registry.importRowError', { column, message }) : message;
    if (!field) return plain;
    const value = values[field] ?? '';
    if (codeText) return codeText(code, field, value) ?? plain;
    if (field !== 'name') return cellText?.(field as Exclude<F, 'name'>, value) ?? plain;
    if (value.length < NAME_MIN) return t('registry.importRule.NAME_SHORT');
    if (value.length > NAME_MAX) return t('registry.importRule.NAME_LONG');
    const repeated = earlier.some((name) => nameKey(name) === nameKey(value));
    return repeated || !takenText ? t('registry.importRule.NAME_REPEATED') : takenText;
  };

  const dryRun = async (input: ImportRowInput[], signal: AbortSignal) => {
    const rows = filled(input);
    const csv = toCsv(rows);
    // Over the backend's size caps nothing is sent (owner Q654 a); «Yaz» sends only rows this check passed.
    checkImportCaps({ farmId, csv, dryRun: false }, rows.length);
    const answer = await importCatalog({ farmId, csv, dryRun: true }, signal).then(
      (result) => ({ result, refusal: null }),
      (error: unknown) => {
        const refusal = refusalOf(error, 'IM-rows');
        if (!refusal) throw error;
        return { result: null, refusal };
      },
    );
    const names = rows.map((row) => String(row['name'] ?? '').trim());
    // The backend's line N is the sent row N - 2 (the header is line 1).
    const listed = rows.map((row, index) => {
      const line = index + 2;
      const values = Object.fromEntries(
        [...fields, CATALOG_FARM_FIELD].map((field) => [field, String(row[field] ?? '').trim()]),
      );
      // One text per broken cell: the first reason the backend names for it.
      const texts = (answer.refusal?.errors ?? [])
        .filter((item) => item.line === line)
        .filter((item, at, all) => all.findIndex((other) => other.column === item.column) === at)
        .map((item) => columnText(values, names.slice(0, index), item));
      const error: RowError | null = texts.length
        ? { code: 'IM-rows', value: [...new Set(texts)].join('; ') }
        : null;
      const skipped = (answer.result ?? answer.refusal).skipped.find((item) => item.line === line);
      // A row of another orchard is passed over unchecked (owner Q651 a): DƏYİŞİKSİZ with its reason.
      const otherFarm = !error && skipped?.reason === 'OTHER_FARM';
      // A number shows as the stored figure would read (P:9488 «2,5» → «2.5»); a refused cell as typed in its text.
      const shown = Object.fromEntries(
        Object.entries(values).map(([field, value]) => [
          field,
          display?.[field as F]?.(value) ??
            (numberFields.includes(field as F) && isImportNumber(value)
              ? value.replace(',', '.')
              : value),
        ]),
      );
      return {
        line: row.line,
        status: error ? 'ERROR' : skipped ? 'UNCHANGED' : 'NEW',
        error,
        note: otherFarm ? t('registry.importSkip.OTHER_FARM') : null,
        values: shown,
      } as const;
    });
    const count = (status: string) => listed.filter((row) => row.status === status).length;
    const other = listed.filter((row) => row.note).length;
    return {
      rows: listed,
      // All or nothing (owner Q160 b): the listed rows are counted only when the backend refused them; another
      // orchard's rows are counted apart («başqa bağ — N», Q651 a).
      counts: answer.result
        ? {
            new: answer.result.created,
            unchanged: answer.result.skipped.length - other,
            error: 0,
            writable: answer.result.created,
            other,
          }
        : {
            new: count('NEW'),
            unchanged: count('UNCHANGED') - other,
            error: count('ERROR'),
            writable: 0,
            other,
          },
    } satisfies ImportDryRun<RowError>;
  };

  return (
    <ImportModal
      title={title}
      fields={[
        ...fields.map((field) => ({
          key: field,
          label: label(field),
          synonyms: synonyms[field],
        })),
        // The «Bütün bağlar» export's «Bağ» column (owner Q645 a, Q651 a): only by its header.
        {
          key: CATALOG_FARM_FIELD,
          label: t('registry.importFarm'),
          synonyms: CATALOG_FARM_SYNONYMS,
          headerOnly: true,
        },
      ]}
      template={template}
      dryRunKey={dryRunKey}
      dryRun={dryRun}
      errorText={(error) => error.value}
      failureText={(error) => {
        const cap = importCapKey(error);
        if (cap) return t(cap);
        const format = refusalOf(error, 'IM-format');
        return format ? t('registry.importFormat', { line: format.errors[0]?.line ?? 1 }) : null;
      }}
      save={(rows) =>
        importCatalog({ farmId, csv: toCsv(filled(rows)), dryRun: false }).then((result) => {
          // The lists refresh on their own; the toast and the close do not wait for them (a 6 018-row list is ~61
          // pages, gate FX5 G-12).
          // Not a mutation, so the alerts and the audit journal are refreshed here (`queryClient.ts`).
          for (const queryKey of [...invalidates, queryRoots.alerts, queryRoots.audit])
            void queryClient.invalidateQueries({ queryKey });
          toast.success(
            t('registry.importDone', { created: result.created, skipped: result.skipped.length }),
          );
        })
      }
      info={info}
      onClose={onClose}
    />
  );
}
