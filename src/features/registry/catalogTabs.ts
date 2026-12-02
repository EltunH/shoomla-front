import type { TFunction } from 'i18next';
import { finCategoriesSource } from './api/finCategoriesApi';
import { lossReasonsSource } from './api/lossReasonsApi';
import { materialFileApi, materialsSource } from './api/materialsApi';
import { productsSource } from './api/productsApi';
import { staffSource } from './api/staffApi';
import { taskFileApi, tasksSource } from './api/tasksApi';
import { unitsSource } from './api/unitsApi';
import { varietiesSource, varietyFileApi } from './api/varietiesApi';
import { FinCategoryChips } from './components/FinCategoryChips';
import { FinCategoryDetail } from './components/FinCategoryDetail';
import { FinCategoryFormDialog } from './components/FinCategoryFormDialog';
import { LossReasonFormDialog } from './components/LossReasonFormDialog';
import { MaterialDetail } from './components/MaterialDetail';
import { MaterialFormDialog } from './components/MaterialFormDialog';
import { MaterialImportDialog } from './components/MaterialImportDialog';
import { WorkerImportDialog } from './components/WorkerImportDialog';
import { ProductCategoryChips } from './components/ProductCategoryChips';
import { ProductDetail } from './components/ProductDetail';
import { ProductFormDialog } from './components/ProductFormDialog';
import { StaffBanner } from './components/StaffBanner';
import { StaffDetail } from './components/StaffDetail';
import { StaffKassaCell } from './components/StaffKassaCell';
import { StaffStatusCell } from './components/StaffStatusCell';
import { TaskBanner } from './components/TaskBanner';
import { TaskMaterialCell } from './components/TaskMaterialCell';
import { TaskNormCell } from './components/TaskNormCell';
import { TaskImportDialog } from './components/TaskImportDialog';
import { TaskTypeDetail } from './components/TaskTypeDetail';
import { TaskTypeFormDialog } from './components/TaskTypeFormDialog';
import { UnitDetail } from './components/UnitDetail';
import { UnitFormDialog } from './components/UnitFormDialog';
import { VarietyColorCell } from './components/VarietyColorCell';
import { VarietyDetail } from './components/VarietyDetail';
import { VarietyFormDialog } from './components/VarietyFormDialog';
import { VarietyImportDialog } from './components/VarietyImportDialog';
import { WorkerBanner } from './components/WorkerBanner';
import { StaffTabForm, WorkersTabForm } from './components/WorkerForms';
import { WorkerDetail } from './components/WorkerDetail';
import { workerCategoryFileApi, workersSource } from './api/workersApi';
import { workerFemaleText, workerKindText, workerRateText, workerScheduleText } from './workerText';
import {
  categoryChipKey,
  finCategoryName,
  lossReasonName,
  materialLevel,
  materialName,
  productCategoryName,
  productName,
  taskTypeName,
  unitKind,
  unitName,
  unitShort,
  varietyChipName,
  varietyName,
} from './systemLabels';
import { ripeningText, storageText } from './varietyText';
import { taskUnitText } from './taskText';
import { staffLeftText, staffPayText, staffPositionText, staffScheduleText } from './staffText';
import type {
  CatalogTab,
  FinCategoryFields,
  FinCategoryRow,
  LossReason,
  LossReasonFields,
  MaterialFields,
  MaterialRow,
  ProductFields,
  ProductRow,
  StaffFields,
  StaffRow,
  TaskTypeFields,
  TaskTypeRow,
  Unit,
  UnitFields,
  VarietyFields,
  VarietyRow,
  WorkerCategoryFields,
  WorkerCategoryRow,
} from './types';

/**
 * «Məhsullar» (P:7090-7094, P:9807-9821): Məhsul · Kateqoriya · Vahid · Sortlar per orchard, the rows of the one product
 * list (owner Q216 a, Q217 a); every row has the switch, a user row the pencil (P:10047-10052); the category chips
 * narrow it (P:9814-9816). A system row, category or unit by its label (owner Q449 a); «Vahid» the unit's short
 * (Q224 b); «Sortlar» the product's active sorts, «—» when none (P:9808); an id the lists do not hold «—».
 */
export const productsTab: CatalogTab<ProductRow, ProductFields> = {
  ...productsSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.products.columns.name'),
      text: (product) => productName(product, t),
    },
    {
      id: 'category',
      label: t('registry.catalog.products.columns.category'),
      text: (product) => (product.category ? productCategoryName(product.category, t) : '—'),
    },
    {
      id: 'unit',
      label: t('registry.catalog.products.columns.unit'),
      text: (product) => (product.unit ? unitShort(product.unit, t) : '—'),
    },
    {
      id: 'sorts',
      label: t('registry.catalog.products.columns.sorts'),
      text: (product) => product.sorts?.map((sort) => varietyChipName(sort, t)).join(', ') || '—',
    },
  ],
  filter: {
    Strip: ProductCategoryChips,
    matches: (product, chip) =>
      product.category != null && categoryChipKey(product.category) === chip,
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
 * has the switch and the pencil, a base row's edit is the season and storage only (P:9730-9731); a read role still sees the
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
      text: (variety) => varietyName(variety, t),
    },
    {
      id: 'product',
      label: t('registry.catalog.varieties.columns.product'),
      text: (variety) => (variety.product ? productName(variety.product, t) : '—'),
    },
    {
      id: 'ripen',
      label: t('registry.catalog.varieties.columns.ripen'),
      text: (variety) => ripeningText(variety, t),
    },
    {
      id: 'keep',
      label: t('registry.catalog.varieties.columns.keep'),
      text: storageText,
    },
  ],
  cells: [
    {
      id: 'color',
      label: (t: TFunction) => t('registry.catalog.varieties.columns.color'),
      Cell: VarietyColorCell,
    },
  ],
  detail: {
    Body: VarietyDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.varieties'),
  },
  // BF1c (owner Q250 a, Q233 b): «İmport» / «İxrac» on BR-101 / BR-102.
  file: { Import: VarietyImportDialog, exportFile: varietyFileApi.exportFile },
  Form: VarietyFormDialog,
};

/**
 * «Əməliyyatlar» (P:2688-2693, P:7602-7636, P:9939-9958): Əməliyyat · Qrup · Vahid · Material tələbi · Norma for every
 * role (P:9756); the base task types of the orchard by their label (owner Q449 a), then its user ones (AN-224); the
 * unit's short label (BW8b4); the material toggle per orchard (owner Q240 a), the orchard's hand norm as a live
 * input on the BR-29 path (owner Q494 re-decided); a locked base row (HARVEST, FERTIGATION: owner decision 3a, replaces Q493 a) as text; only
 * the name opens the detail (P:9941), the table at every width (Q241 a), the RC1 row actions (Q244 b), «Bütün bağlar»
 * view only (Q238 a).
 */
export const tasksTab: CatalogTab<TaskTypeRow, TaskTypeFields> = {
  ...tasksSource,
  perFarm: true,
  baseSwitch: true,
  statusForReaders: true,
  detailFromName: true,
  phoneTable: true,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.tasks.columns.name'),
      text: (task) => taskTypeName(task, t),
    },
    {
      id: 'group',
      label: t('registry.catalog.tasks.columns.group'),
      text: (task) => t(`registry.catalog.tasks.group.${task.workGroup}`),
    },
    {
      id: 'unit',
      label: t('registry.catalog.tasks.columns.unit'),
      text: (task) => taskUnitText(task, t),
    },
  ],
  cells: [
    {
      id: 'material',
      label: (t: TFunction) => t('registry.catalog.tasks.columns.material'),
      Cell: TaskMaterialCell,
    },
    {
      id: 'norm',
      label: (t: TFunction) => t('registry.catalog.tasks.columns.norm'),
      Cell: TaskNormCell,
    },
  ],
  Banner: TaskBanner,
  lockedStatus: (task, t) => (task.locked ? t('registry.catalog.tasks.systemRow') : null),
  detail: {
    Body: TaskTypeDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.tasks'),
    wide: true,
  },
  // BF1d (owner Q250 a): «İmport» / «İxrac» on BR-103 / BR-104.
  file: { Import: TaskImportDialog, exportFile: taskFileApi.exportFile },
  Form: TaskTypeFormDialog,
};

/**
 * «Materiallar» (P:7117-7119, P:9772, P:9864-9872): Material · Vahid · Səviyyə per orchard, the rows of the one material
 * list the purchase drawer reads (BW8b5); a base row by its label (owner Q449 a) with its «Səviyyə» from the label map:
 * the land level (the orchard's own term, owner Q128) and note (the backend has no level, BR-56), a user row's
 * «istifadəçi əlavəsi»; the unit's short label; every row has the switch, a user row the pencil (P:10048-10052); no
 * status for a read role (P:9756); «Bütün bağlar» view only (Q259 a).
 */
export const materialsTab: CatalogTab<MaterialRow, MaterialFields> = {
  ...materialsSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction, terms) => [
    {
      id: 'name',
      label: t('registry.catalog.materials.columns.name'),
      text: (row) => materialName(row, t),
    },
    {
      id: 'unit',
      label: t('registry.catalog.materials.columns.unit'),
      text: (row) => (row.unit ? unitShort(row.unit, t) : '—'),
    },
    {
      id: 'level',
      label: t('registry.catalog.materials.columns.level'),
      text: (row) => {
        if (row.systemKey === null) return t('registry.catalog.materials.userLevel');
        const level = materialLevel(row, t);
        return level
          ? [t(`registry.catalog.materials.level.${level.scope}`, terms), level.note]
              .filter(Boolean)
              .join(' · ')
          : '—';
      },
    },
  ],
  detail: {
    Body: MaterialDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.materials'),
    wide: true,
  },
  file: { Import: MaterialImportDialog, exportFile: materialFileApi.exportFile },
  Form: MaterialFormDialog,
};

/**
 * «Maliyyə kateqoriyaları» (P:7130-7134, P:9763-9771): Kateqoriya · Tip per orchard, base rows then user rows, no Kanal
 * (owner Q263 a); the tip chips narrow it (P:2733-2737); every row has the switch, a system row the text «sistem qeydi —
 * söndürülmür» (Q262 a), a user row the pencil (P:9720); the Accountant writes and deletes too (vault 3.10-registry.md
 * :60, Q268 a); no status for a read role (P:9756).
 */
export const finCategoriesTab: CatalogTab<FinCategoryRow, FinCategoryFields> = {
  ...finCategoriesSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.categories.columns.name'),
      text: (row) => finCategoryName(row, t),
    },
    {
      id: 'kind',
      label: t('registry.catalog.categories.columns.kind'),
      text: (row) => t(`registry.catalog.categories.kind.${row.type}`),
    },
  ],
  filter: { Strip: FinCategoryChips, matches: (row, kind) => row.type === kind },
  lockedStatus: (row, t) => (row.locked ? t('registry.catalog.categories.systemRow') : null),
  detail: {
    Body: FinCategoryDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.categories'),
  },
  Form: FinCategoryFormDialog,
};

/**
 * «İşçilər» (P:2694-2699, P:9756, P:9776, P:10048; S3 RS1a): Ad Soyad · Vəzifə · Ödəniş · Ödəniş qrafiki per orchard,
 * then Status and Kassa icazəsi for a writer (a read role the four, P:9756); every row is a user row (P:7124). Rights by
 * the vault (3.10-registry.md:50, owner Q301 a): the Accountant writes and deletes, the Manager without «Sil». The
 * switch asks the leave day (Q306 b), «Bütün bağlar» view only (Q302 a).
 */
export const staffTab: CatalogTab<StaffRow, StaffFields> = {
  ...staffSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction, _terms, farmName) => [
    { id: 'name', label: t('registry.catalog.staff.columns.name'), text: (row) => row.name },
    {
      id: 'position',
      label: t('registry.catalog.staff.columns.position'),
      text: (row) => staffPositionText(row, t, farmName(row.farmId)),
    },
    {
      id: 'pay',
      label: t('registry.catalog.staff.columns.pay'),
      text: (row) => staffPayText(row, t),
    },
    {
      id: 'schedule',
      label: t('registry.catalog.staff.columns.schedule'),
      text: (row) => staffScheduleText(row, t),
    },
  ],
  cells: [
    {
      id: 'kassa',
      label: (t: TFunction) => t('registry.catalog.staff.columns.kassa'),
      Cell: StaffKassaCell,
      afterStatus: true,
      writersOnly: true,
      // The prototype card's top end (P:10067-10068): the Sahib opens the kassa modal from a phone too (S3 RS3a).
      cardAside: true,
    },
  ],
  status: { Cell: StaffStatusCell, text: staffLeftText },
  Banner: StaffBanner,
  detail: { Body: StaffDetail, baseHint: () => '', wide: true },
  Form: StaffTabForm,
};

/**
 * «Günəmuzd kateqoriyaları» (P:2700-2705, P:9756, P:9775, P:10048-10049; S3 RS2a): Kateqoriya · Ödəniş tipi · Kişi ·
 * Qadın · Ödəniş qrafiki per orchard, Status and the pencil for a writer (a read role the five, P:9756). Every row is the
 * orchard's own: the backend seeds no day-labour category (OWNER-QERARLAR.md:500, owner Q312 .. Q314 a), so no base
 * row, no base hint. Rights by the vault (3.10-registry.md:52): Sahib writes and deletes, Menecer without «Sil», Mühasib
 * reads; «Bütün bağlar» view only (Q200 a).
 */
export const workersTab: CatalogTab<WorkerCategoryRow, WorkerCategoryFields> = {
  ...workersSource,
  perFarm: true,
  baseSwitch: true,
  columns: (t: TFunction, _terms, farmName, allFarms) => [
    { id: 'name', label: t('registry.catalog.workers.columns.name'), text: (row) => row.name },
    // «Bütün bağlar» lists each orchard's own rows (Q313 a): the orchard tells same-named ones apart (BG1b G-12).
    ...(allFarms
      ? [
          {
            id: 'farm',
            label: t('registry.detail.farm'),
            text: (row: WorkerCategoryRow) => farmName(row.farmId),
          },
        ]
      : []),
    {
      id: 'kind',
      label: t('registry.catalog.workers.columns.kind'),
      text: (row) => workerKindText(row, t),
    },
    {
      id: 'rate',
      label: t('registry.catalog.workers.columns.rate'),
      text: (row) => workerRateText(row, t),
    },
    {
      id: 'rateFemale',
      label: t('registry.catalog.workers.columns.rateFemale'),
      text: (row) => workerFemaleText(row, t),
    },
    {
      id: 'schedule',
      label: t('registry.catalog.workers.columns.schedule'),
      text: (row) => workerScheduleText(row, t),
    },
  ],
  Banner: WorkerBanner,
  detail: { Body: WorkerDetail, baseHint: () => '', wide: true },
  // BF1b (owner Q250 a): «İmport» / «İxrac» on BR-99 / BR-100.
  file: { Import: WorkerImportDialog, exportFile: workerCategoryFileApi.exportFile },
  Form: WorkersTabForm,
};

/**
 * «Vahidlər» (P:7114-7116, P:9780): Vahid · Tip · Qısaltma. A system row by its key (owner Q449 a; long name, Q346 b);
 * «Tip» is display only (vault 3.10:30): a user unit's is «İstifadəçi əlavəsi», a system one the prototype gives no
 * kind (metr, litr, cərgə; owner Q204 a) «—».
 */
export const unitsTab: CatalogTab<Unit, UnitFields> = {
  ...unitsSource,
  perFarm: false,
  baseSwitch: false,
  columns: (t: TFunction) => [
    {
      id: 'name',
      label: t('registry.catalog.units.columns.name'),
      text: (unit) => unitName(unit, t),
    },
    {
      id: 'kind',
      label: t('registry.catalog.units.columns.kind'),
      text: (unit) => t(`registry.catalog.units.kind.${unitKind(unit)}`),
    },
    {
      id: 'short',
      label: t('registry.catalog.units.columns.short'),
      text: (unit) => unitShort(unit, t),
    },
  ],
  name: unitName,
  detail: {
    Body: UnitDetail,
    baseHint: (t: TFunction) => t('registry.catalog.baseHint.units'),
  },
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
      text: (reason) => lossReasonName(reason, t),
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
