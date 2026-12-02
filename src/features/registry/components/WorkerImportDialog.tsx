import { useTranslation } from 'react-i18next';
import { catalogKeys } from '../api/catalogApi';
import { workerCategoryFileApi, workersSource } from '../api/workersApi';
import {
  isImportNumber,
  WORKER_IMPORT_FIELDS,
  WORKER_IMPORT_SYNONYMS,
  WORKER_IMPORT_TEMPLATE,
  workerImportCsv,
  type WorkerImportField,
} from '../importConfig';
import { CatalogImportDialog } from './CatalogImportDialog';

/** The template column (BR-99) of each field, as the backend names it in an error. */
const COLUMN_FIELD: Record<string, WorkerImportField> = {
  'Kateqoriya adı': 'name',
  'Kişi ₼/gün': 'rate',
  'Qadın ₼/gün': 'rateF',
};
const NUMBER_FIELDS: readonly WorkerImportField[] = ['rate', 'rateF'];

/**
 * «İmport — Günəmuzd kateqoriyaları» (BF1b, owner Q250 a): the catalogue import on `POST /v1/imports/worker-categories`
 * (BR-99); the refused cells in the app's words: an empty men's rate (owner Q641 a, the form's rule), a cell that is not
 * a number, a rate outside the contract's 0.01 .. 1 000 000 ₼, a name a person of the orchard holds (Q650 a). The new
 * rows reach the catalogue list, the crew pickers and the wage reads.
 */
export function WorkerImportDialog({ farmId, onClose }: { farmId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const label = (field: WorkerImportField) => t(`registry.workerImport.fields.${field}`);

  return (
    <CatalogImportDialog
      farmId={farmId}
      onClose={onClose}
      title={t('registry.importDialogTitle', { list: t('registry.catalog.tabs.workers') })}
      dryRunKey={['workers-import', farmId]}
      fields={WORKER_IMPORT_FIELDS}
      label={label}
      synonyms={WORKER_IMPORT_SYNONYMS}
      template={WORKER_IMPORT_TEMPLATE}
      numberFields={NUMBER_FIELDS}
      columns={COLUMN_FIELD}
      cellText={(field, value) =>
        value === ''
          ? t('registry.workerImport.errors.RATE_EMPTY', { label: label(field) })
          : isImportNumber(value)
            ? t('registry.workerImport.errors.RATE_RANGE', { label: label(field), value })
            : t('registry.materialImport.errors.NUMBER', { label: label(field), value })
      }
      takenText={t('registry.workerImport.errors.NAME_STAFF')}
      toCsv={workerImportCsv}
      importCatalog={workerCategoryFileApi.importCatalog}
      invalidates={[catalogKeys.tab('workers'), ...workersSource.invalidates]}
      info={t('registry.workerImport.info')}
    />
  );
}
