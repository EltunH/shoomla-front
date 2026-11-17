import { useTranslation } from 'react-i18next';
import { ImportModal, toast } from '@/shared/ui';
import { materialKeys, materialsApi } from '../api/materialsApi';
import { useImportStockMutation } from '../api/useMaterialsMutations';
import { STOCK_IMPORT_FIELDS, STOCK_IMPORT_SYNONYMS, STOCK_IMPORT_TEMPLATE } from '../importConfig';

type StockImportDialogProps = { farmId: string; onClose: () => void };

/**
 * «İmport — Anbar ilkin qalığı — «köhnə qeyd» kimi» (audit M-04, S3 IM3): the shared import modal on the opening stock
 * import endpoint (AN-200: the AN-197 dry run shape, all-or-nothing write, owner Q160 b).
 */
export function StockImportDialog({ farmId, onClose }: StockImportDialogProps) {
  const { t } = useTranslation();
  const write = useImportStockMutation(farmId);
  return (
    <ImportModal
      title={t('materials.import.title')}
      fields={STOCK_IMPORT_FIELDS.map((field) => ({
        key: field,
        label: t(`materials.import.fields.${field}`),
        synonyms: STOCK_IMPORT_SYNONYMS[field],
      }))}
      template={STOCK_IMPORT_TEMPLATE}
      dryRunKey={materialKeys.importDryRun(farmId)}
      dryRun={(rows, signal) => materialsApi.importDryRun({ farmId, rows }, signal)}
      errorText={(error) => t(`materials.import.errors.${error.code}`, { value: error.value })}
      save={(rows) =>
        write
          .mutateAsync({ rows })
          .then((result) => toast.success(t('materials.import.done', result)))
      }
      info={t('materials.import.info')}
      onClose={onClose}
    />
  );
}
