import { useTranslation } from 'react-i18next';
import { catalogKeys } from '../api/catalogApi';
import { materialFileApi, materialsSource } from '../api/materialsApi';
import {
  isImportNumber,
  MATERIAL_IMPORT_FIELDS,
  MATERIAL_IMPORT_SYNONYMS,
  MATERIAL_IMPORT_TEMPLATE,
  MATERIAL_NUMBER_FIELDS,
  materialImportCsv,
  type MaterialImportField,
} from '../importConfig';
import { CatalogImportDialog } from './CatalogImportDialog';

/** The template column (BR-96) of each field, as the backend names it in an error. */
const COLUMN_FIELD: Record<string, MaterialImportField> = {
  Ad: 'name',
  Vahid: 'unit',
  'Min qalıq': 'minQ',
  'PHI (gün)': 'phi',
  'Doza norması': 'dozaN',
  'Doza vahidi': 'dozaU',
};

/**
 * «İmport — Materiallar» (BF1, owner Q250 a): the catalogue import on `POST /v1/imports/materials` (BR-96); the refused
 * cells in the app's words (number, PHI, unit, dose unit: owner Q542 b, Q637 a). The new rows reach the catalogue list
 * and every read of the materials (pickers, stock names).
 */
export function MaterialImportDialog({ farmId, onClose }: { farmId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const label = (field: MaterialImportField) =>
    field === 'name'
      ? t('registry.importFields.name')
      : t(`registry.materialImport.fields.${field}`);

  return (
    <CatalogImportDialog
      farmId={farmId}
      onClose={onClose}
      title={t('registry.importDialogTitle', { list: t('registry.catalog.tabs.materials') })}
      dryRunKey={['materials-import', farmId]}
      fields={MATERIAL_IMPORT_FIELDS}
      label={label}
      synonyms={MATERIAL_IMPORT_SYNONYMS}
      template={MATERIAL_IMPORT_TEMPLATE}
      numberFields={MATERIAL_NUMBER_FIELDS}
      columns={COLUMN_FIELD}
      cellText={(field, value) => {
        switch (field) {
          case 'phi':
            return t(
              `registry.materialImport.errors.${isImportNumber(value) ? 'PHI_WHOLE' : 'NUMBER'}`,
              { label: label(field), value },
            );
          case 'unit':
            return t('registry.materialImport.errors.UNIT', { value });
          case 'dozaU':
            return t('registry.materialImport.errors.DOSE_UNIT', { value });
          default:
            return t('registry.materialImport.errors.NUMBER', { label: label(field), value });
        }
      }}
      toCsv={materialImportCsv}
      importCatalog={materialFileApi.importCatalog}
      invalidates={[catalogKeys.tab('materials'), ...materialsSource.invalidates]}
      info={t('registry.materialImport.info')}
    />
  );
}
