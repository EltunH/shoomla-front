import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { importCapKey } from '@/shared/lib/importCaps';
import { ImportModal, toast } from '@/shared/ui';
import { fieldWorkApi, fieldWorkKeys } from '../api/fieldWorkApi';
import { useImportJournalMutation } from '../api/useFieldWorkMutations';
import {
  JOURNAL_IMPORT_FIELDS,
  JOURNAL_IMPORT_SYNONYMS,
  JOURNAL_IMPORT_TEMPLATE,
} from '../importConfig';

type JournalImportDialogProps = { farmId: string; onClose: () => void };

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
      dryRun={(rows, signal) => fieldWorkApi.importDryRun({ farmId, rows }, signal)}
      errorText={(error) =>
        t(`fieldWork.import.errors.${error.code}`, { value: error.value, ...terms })
      }
      // The rows go as JSON, not a CSV (AN-201): of the size caps only the 400 body over 100 KB applies.
      failureText={(error) => {
        const cap = importCapKey(error);
        return cap ? t(cap) : null;
      }}
      save={(rows) =>
        write
          .mutateAsync({ rows })
          .then((result) => toast.success(t('fieldWork.import.done', result)))
      }
      info={t('fieldWork.import.info', terms)}
      onClose={onClose}
    />
  );
}
