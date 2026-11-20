import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { ImportModal, toast, type ImportDryRun, type ImportRowInput } from '@/shared/ui';
import { partiesApi, partyKeys } from '../api/partiesApi';
import { useImportPartiesMutation } from '../api/usePartyMutations';
import {
  PARTY_IMPORT_FIELDS,
  PARTY_IMPORT_SYNONYMS,
  PARTY_IMPORT_TEMPLATES,
  partyImportCsv,
} from '../importConfig';
import { importRefusalSchema } from '../schemas';
import type { PartyType } from '../types';

type PartyImportDialogProps = { type: PartyType; farmId: string; onClose: () => void };
/** A refused line: its errors as one text (the column and the backend's reason, AN-289). */
type RowError = { code: string; value: string };

/** The `details.errors` of a 422 `IM-rows` / `IM-format`, or null for any other failure. */
function refusalOf(error: unknown, rule: 'IM-rows' | 'IM-format') {
  if (!isApiError(error) || error.rule !== rule) return null;
  const parsed = importRefusalSchema.safeParse(error.details);
  return parsed.success ? parsed.data.errors : null;
}

/**
 * «İmport — {list}» of the registry (AR-16, S3 IM1a / IM1b): the shared import modal on `POST /v1/imports/parties`
 * (owner Q511 a): the mapped rows go as the backend's template CSV; its answer is listed per line: a skipped line
 * DƏYİŞİKSİZ (an earlier line's name «faylda təkrar»), a line of the 422 `IM-rows` XƏTA with its column and reason,
 * the rest YENİ. All or nothing (owner Q160 b); landowners too (Q165 b, a mock extra until BR-27).
 */
export function PartyImportDialog({ type, farmId, onClose }: PartyImportDialogProps) {
  const { t } = useTranslation();
  const write = useImportPartiesMutation(farmId);
  const fields = PARTY_IMPORT_FIELDS[type];
  // A row with no mapped cell is a blank line to the backend (skipped unread), so it is not sent.
  const filled = (rows: readonly ImportRowInput[]) =>
    rows.filter((row) => fields.some((field) => String(row[field] ?? '').trim() !== ''));
  const body = (rows: readonly ImportRowInput[], dryRun: boolean) => ({
    farmId,
    partyType: type,
    dryRun,
    csv: partyImportCsv(rows),
  });

  const dryRun = async (input: ImportRowInput[], signal: AbortSignal) => {
    const rows = filled(input);
    const answer = await partiesApi.importParties(body(rows, true), signal).then(
      (result) => ({ result, errors: null }),
      (error: unknown) => {
        const errors = refusalOf(error, 'IM-rows');
        if (!errors) throw error;
        return { result: null, errors };
      },
    );
    // The backend's line N is the sent row N - 2 (the header is line 1).
    const listed = rows.map((row, index) => {
      const line = index + 2;
      const errors = answer.errors?.filter((item) => item.line === line) ?? [];
      const skipped = answer.result?.skipped.find((item) => item.line === line);
      const error: RowError | null = errors.length
        ? {
            code: 'IM-rows',
            value: errors
              .map(({ column, message }) =>
                column ? t('registry.importRowError', { column, message }) : message,
              )
              .join('; '),
          }
        : null;
      return {
        line: row.line,
        status: error ? 'ERROR' : skipped ? 'UNCHANGED' : 'NEW',
        error,
        note: skipped?.reason === 'REPEATED' ? t('registry.importSkip.REPEATED') : null,
        values: Object.fromEntries(fields.map((field) => [field, String(row[field] ?? '').trim()])),
      } as const;
    });
    const refused = listed.filter((row) => row.error).length;
    return {
      rows: listed,
      counts: answer.result
        ? {
            new: answer.result.created,
            unchanged: answer.result.skipped.length,
            error: 0,
            writable: answer.result.created,
          }
        : { new: listed.length - refused, unchanged: 0, error: refused, writable: 0 },
    } satisfies ImportDryRun<RowError>;
  };

  return (
    <ImportModal
      title={t('registry.importDialogTitle', { list: t(`registry.tabs.${type}`) })}
      fields={fields.map((field) => ({
        key: field,
        label: t(`registry.importFields.${field}`),
        synonyms: PARTY_IMPORT_SYNONYMS[field],
      }))}
      template={PARTY_IMPORT_TEMPLATES[type]}
      dryRunKey={[...partyKeys.farm(farmId), 'import', type]}
      dryRun={dryRun}
      errorText={(error) => error.value}
      failureText={(error) => {
        const format = refusalOf(error, 'IM-format');
        if (format) return t('registry.importFormat', { line: format[0]?.line ?? 1 });
        // The backend's only 400: a request body over 100 KB (cmp-core #30).
        return isApiError(error) && error.code === 'BAD_REQUEST'
          ? t('registry.importTooLarge')
          : null;
      }}
      save={(rows) =>
        write.mutateAsync(body(filled(rows), false)).then((result) =>
          toast.success(
            t('registry.importDone', {
              created: result.created,
              skipped: result.skipped.length,
            }),
          ),
        )
      }
      info={t('registry.importInfo')}
      onClose={onClose}
    />
  );
}
