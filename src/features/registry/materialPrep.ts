import type { TFunction } from 'i18next';
import { formatUpTo } from '@/shared/lib/format';
import type { MaterialCategory, MaterialRow } from './types';

type Prep = Pick<
  MaterialRow,
  'phiDays' | 'reiHandDays' | 'reiMachineDays' | 'washHours' | 'doseNormMilli' | 'doseUnit'
>;

/** Thousandths of the unit (openapi `doseNormMilli`, `minQuantityMilli`) as the number they stand for. */
export const fromMilli = (milli: number) => milli / 1000;

/** The form's category of a row (AN-79): «Gübrə-dərman» = `isPreparation`, «Ting» = a `seedlingProductId`. */
export const materialCategory = (
  row: Pick<MaterialRow, 'isPreparation' | 'seedlingProductId'>,
): MaterialCategory =>
  row.isPreparation ? 'AGROCHEMICAL' : row.seedlingProductId ? 'SEEDLING' : 'INVENTORY';

/**
 * The stored prep values as the detail names them (P:9867): «PHI n gün», «əl işi n gün», «maşın işi n gün», «suvarma n
 * saat», «doza n unit»; the category-change confirm names the same (owner Q257 a).
 */
export function prepParts(row: Prep, t: TFunction) {
  const n = (value: number) => formatUpTo(value, 2);
  return [
    row.phiDays !== null && t('registry.catalog.materials.detail.phi', { n: n(row.phiDays) }),
    row.reiHandDays !== null &&
      t('registry.catalog.materials.detail.hand', { n: n(row.reiHandDays) }),
    row.reiMachineDays !== null &&
      t('registry.catalog.materials.detail.machine', { n: n(row.reiMachineDays) }),
    row.washHours !== null && t('registry.catalog.materials.detail.wash', { n: n(row.washHours) }),
    row.doseNormMilli !== null &&
      row.doseUnit !== null &&
      t('registry.catalog.materials.detail.dose', {
        n: n(fromMilli(row.doseNormMilli)),
        unit: t(`fieldWork.doseUnit.${row.doseUnit}`),
      }),
  ].filter((part): part is string => typeof part === 'string');
}
