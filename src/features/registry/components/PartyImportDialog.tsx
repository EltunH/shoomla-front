import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { ALL_FARMS_KEY, partiesApi, partyKeys } from '../api/partiesApi';
import {
  partyImportCode,
  partyImportCsv,
  PARTY_IMPORT_FIELDS,
  PARTY_IMPORT_SYNONYMS,
  PARTY_IMPORT_TEMPLATES,
  type PartyImportField,
} from '../importConfig';
import type { PartyType } from '../types';
import { CatalogImportDialog } from './CatalogImportDialog';

type PartyImportDialogProps = { type: PartyType; farmId: string; onClose: () => void };

/** The template column of each field, as the backend names it in an error. */
const COLUMN_FIELD: Record<string, PartyImportField> = {
  Ad: 'name',
  Növ: 'nov',
  Telefon: 'phone',
  Ünvan: 'addr',
  VÖEN: 'voen',
  Qeyd: 'note',
};

/**
 * «İmport — {list}» of the party tabs (AR-16, S3 IM1a / IM1b): the registry import on `POST /v1/imports/parties` (owner
 * Q511 a). Every row rule is the backend's (BR-76: name 2 .. 120, an earlier line's name, a name of another party type,
 * the customer «Növ», the phone, texts of 200), shown in the app's words by its `code`; a name a party of the type holds
 * is DƏYİŞİKSİZ. The «Bağ» column works as in the catalogue imports (Q651 a); a file without it goes to the chosen
 * orchard, which the note names: the parties' «Bütün bağlar» export has no such column.
 */
export function PartyImportDialog({ type, farmId, onClose }: PartyImportDialogProps) {
  const { t } = useTranslation();
  const { farms } = useSelectedFarm();
  const farm = farms.find((item) => item.id === farmId)?.name ?? '';
  const label = (field: PartyImportField) => t(`registry.importFields.${field}`);

  return (
    <CatalogImportDialog
      farmId={farmId}
      onClose={onClose}
      title={t('registry.importDialogTitle', { list: t(`registry.tabs.${type}`) })}
      dryRunKey={[...partyKeys.farm(farmId), 'import', type]}
      fields={PARTY_IMPORT_FIELDS[type]}
      label={label}
      synonyms={PARTY_IMPORT_SYNONYMS}
      template={PARTY_IMPORT_TEMPLATES[type]}
      numberFields={[]}
      columns={COLUMN_FIELD}
      codeText={(code, field, value) => {
        const known = partyImportCode(code);
        return known ? t(`registry.importRule.${known}`, { value, label: label(field) }) : null;
      }}
      toCsv={partyImportCsv}
      importCatalog={(body, signal) =>
        partiesApi.importParties({ ...body, partyType: type }, signal)
      }
      invalidates={[partyKeys.lists(farmId), partyKeys.lists(ALL_FARMS_KEY)]}
      info={t('registry.importInfo', { farm })}
    />
  );
}
