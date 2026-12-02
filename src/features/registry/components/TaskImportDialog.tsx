import { useTranslation } from 'react-i18next';
import { catalogKeys } from '../api/catalogApi';
import { taskFileApi, tasksSource } from '../api/tasksApi';
import {
  isImportNumber,
  TASK_IMPORT_FIELDS,
  TASK_IMPORT_SYNONYMS,
  TASK_IMPORT_TEMPLATE,
  taskImportCsv,
  type TaskImportField,
} from '../importConfig';
import { normMilliOf } from '../taskText';
import { CatalogImportDialog } from './CatalogImportDialog';

/** The template column (BR-103) of each field, as the backend names it in an error. */
const COLUMN_FIELD: Record<string, TaskImportField> = {
  Ad: 'name',
  Vahid: 'unit',
  'Norma (adambaşı/gün)': 'norm',
};
const NUMBER_FIELDS: readonly TaskImportField[] = ['norm'];

/**
 * «İmport — Əməliyyat növləri» (BF1d, owner Q250 a; the prototype `lbl` P:9416, gate BF1x G-1): the catalogue import on `POST /v1/imports/task-types` (BR-103); the
 * refused cells in the app's words: a «Vahid» that is no active unit (the Q637 a precedent), a norm that is not a number
 * (P:9488), one of 0 (Q236 a, the norm input's own text), a norm on an observation task (BR-29). An empty «Vahid» is
 * «cərgə», the export's «müşahidə (kəmiyyətsiz)» an observation task (Q644 a). The new rows reach the catalogue list
 * with their orchard's hand norm and field work (pickers, journal).
 */
export function TaskImportDialog({ farmId, onClose }: { farmId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const label = (field: TaskImportField) => t(`registry.taskImport.fields.${field}`);

  return (
    <CatalogImportDialog
      farmId={farmId}
      onClose={onClose}
      title={t('registry.importDialogTitle', { list: t('registry.taskImport.list') })}
      dryRunKey={['tasks-import', farmId]}
      fields={TASK_IMPORT_FIELDS}
      label={label}
      synonyms={TASK_IMPORT_SYNONYMS}
      template={TASK_IMPORT_TEMPLATE}
      numberFields={NUMBER_FIELDS}
      columns={COLUMN_FIELD}
      cellText={(field, value) =>
        field === 'unit'
          ? t('registry.materialImport.errors.UNIT', { value })
          : !isImportNumber(value)
            ? t('registry.materialImport.errors.NUMBER', { label: label(field), value })
            : normMilliOf(value) === undefined
              ? t('registry.catalog.tasks.norm.invalid')
              : t('registry.taskImport.errors.NORM_OBSERVATION')
      }
      toCsv={taskImportCsv}
      importCatalog={taskFileApi.importCatalog}
      invalidates={[catalogKeys.tab('tasks'), ...tasksSource.invalidates]}
      info={t('registry.taskImport.info')}
    />
  );
}
