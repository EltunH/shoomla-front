import { useTranslation } from 'react-i18next';
import { ImportModal, toast } from '@/shared/ui';
import { partiesApi, partyKeys } from '../api/partiesApi';
import { useImportPartiesMutation } from '../api/usePartyMutations';
import {
  PARTY_IMPORT_FIELDS,
  PARTY_IMPORT_SYNONYMS,
  PARTY_IMPORT_TEMPLATES,
} from '../importConfig';
import type { PartyType } from '../types';

type PartyImportDialogProps = { type: PartyType; farmId: string; onClose: () => void };

/**
 * «İmport — {list}» of the registry (AR-16, S3 IM1a / IM1b): the shared import modal on the party import endpoint
 * (AN-197 dry run, AN-198 all-or-nothing write, owner Q160 b; landowners too, Q165 b / AN-196).
 */
export function PartyImportDialog({ type, farmId, onClose }: PartyImportDialogProps) {
  const { t } = useTranslation();
  const write = useImportPartiesMutation(farmId);
  return (
    <ImportModal
      title={t('registry.importDialogTitle', { list: t(`registry.tabs.${type}`) })}
      fields={PARTY_IMPORT_FIELDS[type].map((field) => ({
        key: field,
        label: t(`registry.importFields.${field}`),
        synonyms: PARTY_IMPORT_SYNONYMS[field],
      }))}
      template={PARTY_IMPORT_TEMPLATES[type]}
      dryRunKey={[...partyKeys.farm(farmId), 'import', type]}
      dryRun={(rows, signal) => partiesApi.importDryRun({ type, farmId, rows }, signal)}
      errorText={(error) => t(`registry.importErrors.${error.code}`, { value: error.value })}
      save={(rows) =>
        write
          .mutateAsync({ type, farmId, rows })
          .then((result) => toast.success(t('registry.importDone', result)))
      }
      info={t('registry.importInfo')}
      onClose={onClose}
    />
  );
}
