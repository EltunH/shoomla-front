import type { TFunction } from 'i18next';
import type { VarietyRow } from './types';

/** «Yetişmə» of a sort (resolved Q234 b): the backend's season by its label, «—» when none. */
export const ripeningText = (row: Pick<VarietyRow, 'ripening'>, t: TFunction) =>
  row.ripening ? t(`registry.catalog.varieties.ripening.${row.ripening}`) : '—';

/** «Saxlama (ay)» of a sort (resolved Q234 b): the two whole months «6-8» as stored, «—» when none. */
export const storageText = (row: Pick<VarietyRow, 'storageMonthsMin' | 'storageMonthsMax'>) =>
  row.storageMonthsMin === null || row.storageMonthsMax === null
    ? '—'
    : `${String(row.storageMonthsMin)}-${String(row.storageMonthsMax)}`;
