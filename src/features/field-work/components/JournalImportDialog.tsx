import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { importCapKey } from '@/shared/lib/importCaps';
import { ImportModal, toast, type ImportRowInput } from '@/shared/ui';
import { fieldWorkApi, fieldWorkKeys } from '../api/fieldWorkApi';
import { useImportJournalMutation } from '../api/useFieldWorkMutations';
import {
  JOURNAL_IMPORT_FIELDS,
  JOURNAL_IMPORT_SYNONYMS,
  JOURNAL_IMPORT_TEMPLATE,
  type JournalImportField,
} from '../importConfig';
import { journalImportRefusalSchema } from '../schemas';

type JournalImportDialogProps = { farmId: string; onClose: () => void };

/** The longest cell the backend takes (`WORK_IMPORT_LIMIT`); it refuses the whole text without naming the line. */
const CELL_MAX = 120;
const NOTE_MAX = 500;
class CellTooLong extends Error {
  constructor(
    readonly line: number,
    readonly field: JournalImportField,
    readonly max: number,
  ) {
    super('cell too long');
  }
}
/** The backend counts the header as line 1, so its rows start at 2: a text without a header goes one line lower. */
const shiftOf = (rows: readonly ImportRowInput[]) => (rows[0]?.line === 1 ? 1 : 0);
function wireRows(rows: readonly ImportRowInput[]) {
  for (const row of rows) {
    for (const field of JOURNAL_IMPORT_FIELDS) {
      const max = field === 'note' ? NOTE_MAX : CELL_MAX;
      if (String(row[field] ?? '').length > max) throw new CellTooLong(row.line, field, max);
    }
  }
  return rows.map((row) => ({ ...row, line: row.line + shiftOf(rows) }));
}

/**
 * «İmport — Sahə işləri jurnalı — «köhnə qeyd» kimi» (audit FW-14, S3 IM4): the shared import modal on the journal
 * import endpoint (AN-201: the AN-197 dry run shape, all-or-nothing write, owner Q160 b). The kvartal field, the info
 * and the errors name the orchard's own term (owner Q179 a).
 */
export function JournalImportDialog({ farmId, onClose }: JournalImportDialogProps) {
  const { t } = useTranslation();
  const terms = termVars(useTerm(farmId));
  const write = useImportJournalMutation(farmId);
  return (
    <ImportModal
      title={t('fieldWork.import.title')}
      fields={JOURNAL_IMPORT_FIELDS.map((field) => ({
        key: field,
        label: t(`fieldWork.import.fields.${field}`, terms),
        synonyms:
          field === 'kv'
            ? [...JOURNAL_IMPORT_SYNONYMS.kv, terms.term]
            : JOURNAL_IMPORT_SYNONYMS[field],
      }))}
      template={JOURNAL_IMPORT_TEMPLATE}
      dryRunKey={fieldWorkKeys.importDryRun(farmId)}
      dryRun={async (rows, signal) => {
        const answer = await fieldWorkApi.importDryRun({ farmId, rows: wireRows(rows) }, signal);
        return {
          ...answer,
          rows: answer.rows.map((row) => ({ ...row, line: row.line - shiftOf(rows) })),
        };
      }}
      errorText={(error) =>
        t(`fieldWork.import.errors.${error.code}`, { value: error.value, ...terms })
      }
      // The rows go as JSON, not a CSV (AN-201): of the size caps only the 400 body over 100 KB applies.
      failureText={(error) => {
        if (error instanceof CellTooLong) {
          return t('fieldWork.import.cellTooLong', {
            line: error.line,
            field: t(`fieldWork.import.fields.${error.field}`, terms),
            max: error.max,
          });
        }
        // The data changed since the preview: the write names its broken lines and writes nothing.
        if (isApiError(error) && error.rule === 'IM-rows') {
          const broken = journalImportRefusalSchema.safeParse(error.details).data?.errors;
          return broken?.[0]
            ? t('fieldWork.import.refused', {
                count: broken.length,
                error: t(`fieldWork.import.errors.${broken[0].code}`, {
                  value: broken[0].value,
                  ...terms,
                }),
              })
            : null;
        }
        const cap = importCapKey(error);
        return cap ? t(cap) : null;
      }}
      save={async (rows) => {
        const result = await write.mutateAsync({ rows: wireRows(rows) });
        toast.success(t('fieldWork.import.done', result));
      }}
      info={t('fieldWork.import.info', terms)}
      onClose={onClose}
    />
  );
}
