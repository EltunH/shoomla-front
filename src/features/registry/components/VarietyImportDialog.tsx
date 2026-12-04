import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { catalogKeys } from '../api/catalogApi';
import { productsSource } from '../api/productsApi';
import { varietiesSource, varietyFileApi } from '../api/varietiesApi';
import {
  nameKey,
  VARIETY_IMPORT_FIELDS,
  VARIETY_IMPORT_SYNONYMS,
  VARIETY_IMPORT_TEMPLATE,
  varietyImportCsv,
  type VarietyImportField,
} from '../importConfig';
import { productName } from '../systemLabels';
import type { ProductRow } from '../types';
import { CatalogImportDialog } from './CatalogImportDialog';

/** The template column (BR-101) of each field, as the backend names it in an error. */
const COLUMN_FIELD: Record<string, VarietyImportField> = {
  'Sort adı': 'name',
  Məhsul: 'product',
  Yetişmə: 'ripen',
  Saxlama: 'keep',
};

/**
 * «İmport — Sortlar» (BF1c, owner Q250 a, Q233 b): the catalogue import on `POST /v1/imports/varieties` (BR-101); the
 * refused cells in the app's words: an empty, unknown or switched-off product (an active product of the orchard, the
 * contract's `productId` rule), a «Yetişmə» that is no season or month (Q642 a), a «Saxlama» that is no whole month or
 * range (Q643 a). A held sort of the same product (a base one by its label too) is DƏYİŞİKSİZ (AN-11, Q640 a). The new rows
 * reach the catalogue list and every reader of a variety (pickers, colours, the products' «Sortlar»).
 */
export function VarietyImportDialog({ farmId, onClose }: { farmId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const label = (field: VarietyImportField) => t(`registry.varietyImport.fields.${field}`);
  const productsKey = catalogKeys.list(productsSource.segment, farmId);
  // A dry run reads the orchard's products first (the form's list, cached), so the preview names a matched product in
  // its own spelling (P:9513-9514); a lookup only: the backend decides the row (BR-101). No list: the cell as typed.
  const importCatalog: typeof varietyFileApi.importCatalog = async (body, signal) => {
    if (body.dryRun) {
      await queryClient
        .query({
          queryKey: productsKey,
          queryFn: ({ signal: read }) => productsSource.api.list(farmId, read),
          staleTime: Infinity,
        })
        .catch(() => undefined);
    }
    return varietyFileApi.importCatalog(body, signal);
  };
  const productsNamed = (value: string) =>
    (queryClient.getQueryData<ProductRow[]>(productsKey) ?? []).filter((item) =>
      [item.name, productName(item, t)].some((name) => nameKey(name) === nameKey(value)),
    );
  const productText = (value: string) => {
    const product = productsNamed(value).find((item) => item.active);
    return product ? productName(product, t) : value;
  };

  return (
    <CatalogImportDialog
      farmId={farmId}
      onClose={onClose}
      title={t('registry.importDialogTitle', { list: t('registry.catalog.tabs.varieties') })}
      dryRunKey={['varieties-import', farmId]}
      fields={VARIETY_IMPORT_FIELDS}
      label={label}
      synonyms={VARIETY_IMPORT_SYNONYMS}
      template={VARIETY_IMPORT_TEMPLATE}
      numberFields={[]}
      display={{ product: productText }}
      columns={COLUMN_FIELD}
      cellText={(field, value) => {
        switch (field) {
          case 'product':
            if (value === '') return t('registry.varietyImport.errors.PRODUCT_EMPTY');
            // The backend refuses a switched-off product as an unknown one (catalogue-check.service.ts:47-62); the
            // orchard's list tells them apart (gate BF1x G-9).
            return productsNamed(value).some((item) => !item.active)
              ? t('registry.varietyImport.errors.PRODUCT_OFF', { value })
              : t('registry.varietyImport.errors.PRODUCT_UNKNOWN', { value });
          case 'ripen':
            return t('registry.varietyImport.errors.RIPEN', { value });
          default:
            return t('registry.varietyImport.errors.KEEP', { value });
        }
      }}
      toCsv={varietyImportCsv}
      importCatalog={importCatalog}
      invalidates={[catalogKeys.tab('varieties'), ...varietiesSource.invalidates]}
      info={t('registry.varietyImport.info')}
    />
  );
}
