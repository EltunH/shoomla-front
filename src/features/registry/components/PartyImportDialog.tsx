import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { checkImportCaps, importCapKey } from '@/shared/lib/importCaps';
import { nameKey } from '@/shared/lib/nameKeys';
import { ImportModal, toast, type ImportDryRun, type ImportRowInput } from '@/shared/ui';
import { partiesApi, partyKeys } from '../api/partiesApi';
import { useImportPartiesMutation } from '../api/usePartyMutations';
import { partyNamesQuery } from '../api/usePartyPickerQuery';
import {
  PARTY_IMPORT_FIELDS,
  PARTY_IMPORT_SYNONYMS,
  PARTY_IMPORT_TEMPLATES,
  partyImportCsv,
  partyImportRule,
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
 * DƏYİŞİKSİZ, a line of the 422 `IM-rows` XƏTA with its column and reason, the rest YENİ. On top of that answer the app
 * keeps the prototype's row rules (name 2 .. 120, an earlier line's name, the customer «Növ», the phone, a name of
 * another party type = XƏTA; owner Q542 b, Q610 a, BR-76) against the orchard's parties of every type. All or nothing (owner
 * Q160 b); landowners too (Q165 b, a mock extra until BR-27).
 */
export function PartyImportDialog({ type, farmId, onClose }: PartyImportDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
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
    // Over the backend's size caps nothing is sent (owner Q654 a); «Yaz» sends only rows this check passed.
    checkImportCaps(partyImportCsv(rows), rows.length);
    const [answer, parties] = await Promise.all([
      partiesApi.importParties(body(rows, true), signal).then(
        (result) => ({ result, errors: null }),
        (error: unknown) => {
          const errors = refusalOf(error, 'IM-rows');
          if (!errors) throw error;
          return { result: null, errors };
        },
      ),
      // Read once per dialog; a party write invalidates it (the lists key), so the next dry run reads again.
      queryClient.query({ ...partyNamesQuery(farmId), staleTime: Infinity }),
    ]);
    const nameOf = (row: ImportRowInput) => String(row.name ?? '').trim();
    // The backend's line N is the sent row N - 2 (the header is line 1).
    const listed = rows.map((row, index) => {
      const line = index + 2;
      const values = Object.fromEntries(
        fields.map((field) => [field, String(row[field] ?? '').trim()]),
      );
      const name = values.name ?? '';
      const rule = partyImportRule(
        { name, phone: values.phone ?? '', nov: values.nov ?? '' },
        type,
        parties,
        rows.slice(0, index).map(nameOf),
      );
      // The app says the «Növ» reason in its own words; the backend's English one is not repeated (AN-289).
      const errors =
        answer.errors?.filter(
          (item) => item.line === line && !(rule?.code === 'NOV_INVALID' && item.column === 'Növ'),
        ) ?? [];
      // A refused file has no skipped list: an own-type name is the backend's EXISTS skip all the same (gate BG1b G-49).
      const skipped = answer.result
        ? answer.result.skipped.find((item) => item.line === line)
        : parties.some((party) => party.type === type && nameKey(party.name) === nameKey(name))
          ? { reason: 'EXISTS' as const }
          : undefined;
      const messages = [
        ...(rule ? [t(`registry.importRule.${rule.code}`, { value: rule.value })] : []),
        ...errors.map(({ column, message }) =>
          column ? t('registry.importRowError', { column, message }) : message,
        ),
      ];
      const error: RowError | null = messages.length
        ? { code: rule?.code ?? 'IM-rows', value: messages.join('; ') }
        : null;
      return {
        line: row.line,
        status: error ? 'ERROR' : skipped ? 'UNCHANGED' : 'NEW',
        error,
        note: !error && skipped?.reason === 'REPEATED' ? t('registry.importSkip.REPEATED') : null,
        values,
      } as const;
    });
    const count = (status: string) => listed.filter((row) => row.status === status).length;
    const refused = count('ERROR');
    return {
      rows: listed,
      // All or nothing (owner Q160 b): one XƏTA row, the backend's or the app's, and nothing is written; the listed
      // rows are counted only then.
      counts:
        answer.result && refused === 0
          ? {
              new: answer.result.created,
              unchanged: answer.result.skipped.length,
              error: 0,
              writable: answer.result.created,
            }
          : { new: count('NEW'), unchanged: count('UNCHANGED'), error: refused, writable: 0 },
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
        // The size caps: the 400 body (cmp-core #30), the 422 on `csv`, the row cap's IM-format.
        const cap = importCapKey(error);
        if (cap) return t(cap);
        const format = refusalOf(error, 'IM-format');
        return format ? t('registry.importFormat', { line: format[0]?.line ?? 1 }) : null;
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
