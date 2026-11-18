import type { TFunction } from 'i18next';
import { lossReasonsSource } from './api/lossReasonsApi';
import { unitsSource } from './api/unitsApi';
import { LossReasonFormDialog } from './components/LossReasonFormDialog';
import { UnitDetail } from './components/UnitDetail';
import { UnitFormDialog } from './components/UnitFormDialog';
import type { CatalogTab, LossReason, LossReasonFields, Unit, UnitFields } from './types';

/** «Vahidlər» (P:7114-7116, P:9780): Vahid · Tip · Qısaltma; a user unit's «Tip» is «İstifadəçi əlavəsi». */
export const unitsTab: CatalogTab<Unit, UnitFields> = {
  ...unitsSource,
  perFarm: false,
  baseSwitch: false,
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
  detail: { Body: UnitDetail, baseHint: (t: TFunction) => t('registry.catalog.baseHint.units') },
  Form: UnitFormDialog,
};

/**
 * «İtki səbəbləri» (P:7111-7112, P:9779): Səbəb · Mənbə per orchard; every row has the switch, a user row the pencil;
 * not a detail tab (P:10026). «köhnə qeyd (bütün bağlar)» rows are n-a: the backend starts empty (owner Q214 a, planned).
 */
export const lossesTab: CatalogTab<LossReason, LossReasonFields> = {
  ...lossReasonsSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.losses.columns.name'),
      text: (reason) => reason.name,
    },
    {
      id: 'source',
      label: t('registry.catalog.losses.columns.source'),
      text: (reason) =>
        t(
          reason.systemKey
            ? 'registry.catalog.losses.source.BASE'
            : 'registry.catalog.losses.source.USER',
        ),
    },
  ],
  Form: LossReasonFormDialog,
};
