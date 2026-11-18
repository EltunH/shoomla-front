import type { TFunction } from 'i18next';
import { lossReasonsSource } from './api/lossReasonsApi';
import { productsSource } from './api/productsApi';
import { unitsSource } from './api/unitsApi';
import { varietiesSource } from './api/varietiesApi';
import { LossReasonFormDialog } from './components/LossReasonFormDialog';
import { ProductCategoryChips } from './components/ProductCategoryChips';
import { ProductDetail } from './components/ProductDetail';
import { ProductFormDialog } from './components/ProductFormDialog';
import { UnitDetail } from './components/UnitDetail';
import { UnitFormDialog } from './components/UnitFormDialog';
import { VarietyColorCell } from './components/VarietyColorCell';
import { VarietyDetail } from './components/VarietyDetail';
import { VarietyFormDialog } from './components/VarietyFormDialog';
import type {
  CatalogTab,
  LossReason,
  LossReasonFields,
  ProductFields,
  ProductRow,
  Unit,
  UnitFields,
  VarietyFields,
  VarietyRow,
} from './types';

/**
 * «Məhsullar» (P:7090-7094, P:9807-9821): Məhsul · Kateqoriya · Vahid · Sortlar per orchard, the rows of the one product
 * list (owner Q216 a, Q217 a, planned); every row has the switch, a user row the pencil (P:10047-10052); the category
 * chips narrow it (P:9814-9816); «Sortlar» is the backend's live list, «—» when empty (P:9808).
 */
export const productsTab: CatalogTab<ProductRow, ProductFields> = {
  ...productsSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.products.columns.name'),
      text: (product) => product.name,
    },
    {
      id: 'category',
      label: t('registry.catalog.products.columns.category'),
      text: (product) => product.category.name,
    },
    {
      id: 'unit',
      label: t('registry.catalog.products.columns.unit'),
      text: (product) => product.unit ?? '—',
    },
    {
      id: 'sorts',
      label: t('registry.catalog.products.columns.sorts'),
      text: (product) => product.varietyNames.join(', ') || '—',
    },
  ],
  filter: {
    Strip: ProductCategoryChips,
    matches: (product, categoryId) => product.category.id === categoryId,
  },
  detail: {
    Body: ProductDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.products'),
  },
  Form: ProductFormDialog,
};

/**
 * «Sortlar» (P:7095-7110, P:9927-9931): Sort · Məhsul · Yetişmə · Saxlama (ay) per orchard, the rows of the one variety
 * list (owner Q225 a, Q230 a, planned: no sorts seen only in plantings); «Rəng» the palette (P:10035-10038); every row
 * has the switch and the pencil, a base row's edit is ripen / keep only (P:9730-9731); a read role still sees the
 * status as text (P:9756).
 */
export const varietiesTab: CatalogTab<VarietyRow, VarietyFields> = {
  ...varietiesSource,
  perFarm: true,
  baseSwitch: true,
  baseEdit: true,
  statusForReaders: true,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.varieties.columns.name'),
      text: (variety) => variety.name,
    },
    {
      id: 'product',
      label: t('registry.catalog.varieties.columns.product'),
      text: (variety) => variety.product.name || '—',
    },
    {
      id: 'ripen',
      label: t('registry.catalog.varieties.columns.ripen'),
      text: (variety) => variety.ripen ?? '—',
    },
    {
      id: 'keep',
      label: t('registry.catalog.varieties.columns.keep'),
      text: (variety) => variety.keep ?? '—',
    },
  ],
  cell: {
    id: 'color',
    label: (t: TFunction) => t('registry.catalog.varieties.columns.color'),
    Cell: VarietyColorCell,
  },
  detail: {
    Body: VarietyDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.varieties'),
  },
  Form: VarietyFormDialog,
};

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
