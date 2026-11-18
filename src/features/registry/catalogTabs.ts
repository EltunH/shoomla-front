import type { TFunction } from 'i18next';
import { unitsSource } from './api/unitsApi';
import { UnitDetail } from './components/UnitDetail';
import { UnitFormDialog } from './components/UnitFormDialog';
import type { CatalogTab, Unit, UnitFields } from './types';

/** «Vahidlər» (P:7114-7116, P:9780): Vahid · Tip · Qısaltma; a user unit's «Tip» is «İstifadəçi əlavəsi». */
export const unitsTab: CatalogTab<Unit, UnitFields> = {
  ...unitsSource,
  perFarm: false,
  columns: (t: TFunction) => [
    { id: 'name', label: t('registry.catalog.units.columns.name'), text: (unit) => unit.name },
    {
      id: 'kind',
      label: t('registry.catalog.units.columns.kind'),
      text: (unit) => t(`registry.catalog.units.kind.${unit.kind ?? 'USER'}`),
    },
    {
      id: 'short',
      label: t('registry.catalog.units.columns.short'),
      text: (unit) => unit.short ?? '—',
    },
  ],
  Detail: UnitDetail,
  Form: UnitFormDialog,
};
