import type { TFunction } from 'i18next';
import { formatUpTo } from '@/shared/lib/format';
import type { MaterialRow } from './types';

type Prep = Pick<
  MaterialRow,
  'phiDays' | 'reEntryHandDays' | 'reEntryMachineDays' | 'washHours' | 'dose'
>;

/**
 * The stored prep values as the detail names them (P:9867): «PHI n gün», «əl işi n gün», «maşın işi n gün», «suvarma n
 * saat», «doza n unit»; the category-change confirm names the same (owner Q257 a).
 */
export function prepParts(row: Prep, t: TFunction) {
  const n = (value: number) => formatUpTo(value, 2);
  return [
    row.phiDays !== null && t('registry.catalog.materials.detail.phi', { n: n(row.phiDays) }),
    row.reEntryHandDays !== null &&
      t('registry.catalog.materials.detail.hand', { n: n(row.reEntryHandDays) }),
    row.reEntryMachineDays !== null &&
      t('registry.catalog.materials.detail.machine', { n: n(row.reEntryMachineDays) }),
    row.washHours !== null && t('registry.catalog.materials.detail.wash', { n: n(row.washHours) }),
    row.dose !== null &&
      t('registry.catalog.materials.detail.dose', {
        n: n(row.dose.norm),
        unit: t(`fieldWork.doseUnit.${row.dose.unit}`),
      }),
  ].filter((part): part is string => typeof part === 'string');
}
