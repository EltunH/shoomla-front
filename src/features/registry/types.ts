import type { QueryKey } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import type { ComponentType } from 'react';
import type { z } from 'zod';
import type { TermVars } from '@/features/farm-scope';
import type { ApiBody, ApiSchemas } from '@/shared/api';
import type { RegistryListSegment } from '@/shared/config/routes';
import type { CatalogApi } from './api/catalogApi';
import type {
  finCategoryKindSchema,
  finCategoryRowSchema,
  legalFormSchema,
  materialDoseUnitSchema,
  materialRowSchema,
  partyFormSchema,
  partySchema,
  partyTypeSchema,
  payScheduleSchema,
  productCategorySchema,
  staffRowSchema,
  taskGroupSchema,
  taskTypeRowSchema,
  varietyRowSchema,
  workerCategoryRowSchema,
} from './schemas';

export type PartyType = z.infer<typeof partyTypeSchema>;
export type LegalForm = z.infer<typeof legalFormSchema>;
export type Party = z.infer<typeof partySchema>;
export type PartyFormValues = z.infer<typeof partyFormSchema>;

/** Editable fields as the API expects them: empty optional text is sent as null, not "". */
export type PartyFields = {
  name: string;
  legalForm: LegalForm | null;
  category: string | null;
  phone: string | null;
  address: string | null;
  taxId: string | null;
  note: string | null;
};

/** openapi `CreatePartyRequestDTO`: an undeclared key fails typecheck (BW8c1). */
export type CreatePartyRequest = ApiBody<'/v1/parties', 'post'>;

/** openapi `UpdatePartyRequestDTO`: the row's `farmId` and the optimistic lock `updatedAt` (409 STALE_UPDATE). */
export type UpdatePartyRequest = ApiBody<'/v1/parties/{id}', 'patch'>;

export type Unit = ApiSchemas['UnitResponseDTO'];

/** The fields a unit form sends (openapi `CreateUnitRequestDTO`; the frame adds `clientUuid`); both trimmed. */
export type UnitFields = Omit<ApiBody<'/v1/units', 'post'>, 'clientUuid'>;

export type LossReason = ApiSchemas['LossReasonResponseDTO'];

/**
 * openapi `CreateLossReasonRequestDTO` (the frame adds `clientUuid`): a new reason belongs to the orchard of the add
 * (P:16523); a rename sends only the name (the frame adds the row's orchard).
 */
export type LossReasonFields = Omit<ApiBody<'/v1/loss-reasons', 'post'>, 'clientUuid'>;

/** A product category (openapi `ProductCategoryResponseDTO`) with the frame's `active` (always on, no switch). */
export type ProductCategory = z.infer<typeof productCategorySchema>;

/**
 * A product row: openapi `ProductResponseDTO`, and on the tab's list the rows its ids name (the orchard's category,
 * the unit, the active sorts of the product: a lookup, nothing counted; Q494 a while BR-30 has no `varietyNames`).
 */
export type ProductRow = ApiSchemas['ProductResponseDTO'] & {
  category?: ProductCategory | null;
  unit?: Unit | null;
  sorts?: { systemKey: string | null; name: string }[];
};

/**
 * What the product form sends (openapi `CreateProductRequestDTO`; the frame adds `clientUuid`): a category of the
 * orchard (a typed new one is its own POST first, B2-15), a unit of «Vahidlər» or none (owner Q224 b).
 */
export type ProductFields = Omit<ApiBody<'/v1/products', 'post'>, 'clientUuid'>;

/**
 * A variety row: openapi `VarietyResponseDTO` (+ the mock's `color`, BR-34), and on the tab's list the product its id
 * names (a lookup, nothing counted).
 */
export type VarietyRow = z.infer<typeof varietyRowSchema> & { product?: ProductRow | null };

/**
 * What the variety form sends (openapi `CreateVarietyRequestDTO`; the frame adds `clientUuid`): a new sort belongs to
 * the chosen orchard; a base sort's edit sends only the season and the two months (the backend refuses its name and
 * product, 3.10.5-system).
 */
export type VarietyFields = Omit<ApiBody<'/v1/varieties', 'post'>, 'clientUuid'>;

/** openapi `CreateProductCategoryRequestDTO` (the frame adds `clientUuid`); a rename (BR-33) sends the name. */
export type ProductCategoryFields = Omit<ApiBody<'/v1/product-categories', 'post'>, 'clientUuid'>;

/**
 * A task type row: openapi `TaskTypeResponseDTO`, and on the tab's list the unit its id names (a lookup, nothing
 * counted; undefined = not joined, null = an id the units list does not hold).
 */
export type TaskTypeRow = z.infer<typeof taskTypeRowSchema> & { unit?: Unit | null };
export type TaskGroup = z.infer<typeof taskGroupSchema>;

/**
 * What the task type writes send (openapi `CreateTaskTypeRequestDTO`; the frame adds `clientUuid`): a new task belongs
 * to the orchard of the form; the unit by id (null = observation; a «+ Yeni vahid» is its own `POST /v1/units` first,
 * owner Q495 a); the row toggle's `needsMaterial`. No hand norm: the backend has none (BR-29, owner Q494 a).
 */
export type TaskTypeFields = Omit<ApiBody<'/v1/task-types', 'post'>, 'clientUuid'>;

/**
 * A material row: openapi `MaterialResponseDTO`, and on the tab's list the unit its id names (a lookup, nothing counted;
 * undefined = not joined, null = an id the units list does not hold).
 */
export type MaterialRow = z.infer<typeof materialRowSchema> & { unit?: Unit | null };
/** The form's category (AN-79): «Gübrə-dərman» = `isPreparation`, «Ting» = a `seedlingProductId`, else «İnventar». */
export type MaterialCategory = 'INVENTORY' | 'AGROCHEMICAL' | 'SEEDLING';
export type MaterialDoseUnit = z.infer<typeof materialDoseUnitSchema>;

/**
 * What the material writes send (openapi `CreateMaterialRequestDTO`; the frame adds `clientUuid`): a new material
 * belongs to the orchard of the form; the unit by id (a «+ Yeni vahid» is its own `POST /v1/units` first, owner Q495 a);
 * whole days and hours, thousandths for the dose and the minimum (resolved Q253 a). A PATCH sends the same keys.
 */
export type MaterialFields = Omit<ApiBody<'/v1/materials/catalog', 'post'>, 'clientUuid'>;

export type FinCategoryRow = z.infer<typeof finCategoryRowSchema>;
export type FinCategoryKind = z.infer<typeof finCategoryKindSchema>;

/**
 * openapi `CreateFinCategoryRequestDTO` (the frame adds `clientUuid`): a new finance category belongs to the orchard
 * of the form and its tip (AN-240); a rename sends only the name.
 */
export type FinCategoryFields = Omit<ApiBody<'/v1/fin-categories', 'post'>, 'clientUuid'>;

export type StaffRow = z.infer<typeof staffRowSchema>;
export type StaffGender = StaffRow['gender'];
export type StaffPayMode = StaffRow['payMode'];

/**
 * A new person (openapi `CreateEmployeeRequestDTO`; the frame adds `clientUuid`): the form's orchard, the pay fields of
 * the mode only (qepik); an optional key is left out, never null (BW8c3 C3-4).
 */
export type StaffCreate = Omit<ApiBody<'/v1/employees', 'post'>, 'clientUuid'>;

/**
 * What the staff form and the switch send: a create's keys, or an edit's (openapi `UpdateEmployeeRequestDTO`, null
 * clears a field; `isDriver` is never sent on an edit, owner Q307 a); `leftOn` only with `active: false`
 * (3.10-registry.md:158, owner Q306 b).
 */
export type StaffFields = Omit<
  ApiBody<'/v1/employees/{id}', 'patch'>,
  'updatedAt' | 'active' | 'returnedOn'
> &
  Pick<StaffCreate, 'farmId' | 'name' | 'gender' | 'isDriver' | 'payMode'>;

/** A day-labour category row: openapi `WorkerCategoryResponseDTO` (+ the mock's BR-30 / BR-25 extras). */
export type WorkerCategoryRow = z.infer<typeof workerCategoryRowSchema>;
export type PaySchedule = z.infer<typeof payScheduleSchema>;

/**
 * What the category form sends (openapi `CreateWorkerCategoryRequestDTO`; the frame adds `clientUuid`): rates in qepik,
 * the schedule (null = the general one); a new row's orchard and its pay type (DAILY: the form's only one here).
 */
export type WorkerCategoryFields = Omit<ApiBody<'/v1/worker-categories', 'post'>, 'clientUuid'>;

/** What every catalogue row has (AN-202): a base row carries its `systemKey` (AN-136); `active` drives the pickers. */
export type CatalogRow = {
  id: string;
  /** The row's orchard (a per-orchard catalogue); none on an organisation-wide row (units). */
  farmId?: string;
  name: string;
  systemKey: string | null;
  active: boolean;
  updatedAt: string;
};

/** switch: a writer's list (Status switch + pencil); text: «aktiv» / «deaktiv» (writer in «Bütün bağlar»); none: read role. */
export type StatusMode = 'switch' | 'text' | 'none';

/** One text column of a catalogue list: the shown text is what the search, the sort and the phone card read. */
export type CatalogColumn<R> = { id: string; label: string; text: (row: R) => string };

/**
 * One catalogue tab on the shared frame (list, search, sort, status, detail, delete, add / edit): RC1 builds «Vahidlər»;
 * the other catalogue tabs (RC2 .. RC7) add their own config. `F` = the fields the tab's form sends.
 */
export type CatalogTab<R extends CatalogRow, F> = {
  segment: RegistryListSegment;
  /**
   * The shown name of a row (owner Q449 a): a system row's label; none = the stored name. The title of the detail, the
   * switch's texts and toasts, the delete dialog and the row's pencil label read it.
   */
  name?: (row: R, t: TFunction) => string;
  /** A per-orchard catalogue gets the «Bütün bağlar» banner (P:2682-2687); units are organisation-wide (P:7645). */
  perFarm: boolean;
  /** A base row has the status switch too (losses, P:10048); units' base rows have no status. */
  baseSwitch: boolean;
  /**
   * A base row has the pencil too, an edit without «Sil» (varieties: ripen / keep, P:9730-9731); its detail then has
   * «Redaktə et». None = a base row is never edited.
   */
  baseEdit?: boolean;
  /** The status shows as text to a read role too (varieties' fixed column list, P:9756); none = no status column. */
  statusForReaders?: boolean;
  api: CatalogApi<R, F>;
  /** Other reads a write of this tab changes (the products: the pickers' product list). */
  invalidates?: readonly QueryKey[];
  /** `terms`: the selected orchard's land terms, for a text naming the land level (materials' «Səviyyə», owner Q128). */
  /** `farmName`: an orchard's name by id from the session farms (staff «Vəzifə»: the row carries only `farmId`). */
  /** `allFarms`: «Bütün bağlar» is selected (the rows of every orchard in one list). */
  columns: (
    t: TFunction,
    terms: TermVars,
    farmName: (farmId: string) => string,
    allFarms: boolean,
  ) => CatalogColumn<R>[];
  /**
   * Non-text columns after the text ones (varieties: «Rəng», P:9756; tasks: «Material tələbi», «Norma», P:9942-9956);
   * `mode` is the list's write mode (a control for a writer, text in «Bütün bağlar», a read role's text, P:10036,
   * P:9949). Their headers sort nothing (an empty cell text).
   */
  cells?: {
    id: string;
    label: (t: TFunction) => string;
    Cell: ComponentType<{ row: R; mode: StatusMode }>;
    /** After the status column (staff «Kassa icazəsi», P:9756); default before it. */
    afterStatus?: boolean;
    /** Not for a read role (staff: the reader's four columns, P:9756). */
    writersOnly?: boolean;
    /** Its text on the phone card line. */
    cardText?: (row: R, t: TFunction) => string;
    /**
     * The cell itself at the card's top end, where a party card has its balance (staff: the kassa summary button,
     * `bal = c.find(x => x.isBtn)`, P:10067-10068), instead of a text on the line.
     */
    cardAside?: boolean;
  }[];
  /** A note over the list (tasks: how the norm works, P:2688-2693), after the «Bütün bağlar» banner, every role. */
  Banner?: ComponentType;
  /**
   * The tab's own status (staff: the switch asks the leave day, a leaver shows «İşdən çıxıb · {day}», P:10048, owner
   * Q306 b): `Cell` replaces the frame switch; `text` (or null) is searched, shown by the switch, on the card and in
   * the text mode instead of «aktiv» / «deaktiv».
   */
  status?: { Cell: ComponentType<{ row: R }>; text: (row: R, t: TFunction) => string | null };
  /** The status cell of a row that is never switched off (tasks' system rows, P:9744); none = the switch / text. */
  lockedStatus?: (row: R, t: TFunction) => string | null;
  /** Only the name cell opens the detail (tasks, P:9941); default: every text cell (P:10026-10029). */
  detailFromName?: boolean;
  /** The table stays at every width, scrolling sideways, no phone cards (tasks, P:10066; owner Q241 a, planned). */
  phoneTable?: boolean;
  /**
   * A chip strip over the list (products: the categories, P:2738-2749): it narrows the rows and the subtitle count to
   * the picked value; `matches` says which rows a value keeps. None = no strip.
   */
  filter?: {
    Strip: ComponentType<{
      rows: R[];
      selected: string | null;
      onSelect: (value: string | null) => void;
      canWrite: boolean;
      canDelete: boolean;
    }>;
    matches: (row: R, selected: string) => boolean;
  };
  /**
   * The detail: its body (the tab's rows and its «Əlaqəli qeydlər — canlı» block, P:9895-9903) and the hint under a
   * base row. None = not a detail tab (`_detailTabs`, P:10026): the cells are plain text and a click opens nothing.
   */
  detail?: {
    Body: ComponentType<{ row: R }>;
    baseHint: (t: TFunction) => string;
    /** A body of five or more rows keeps the 880 card for a read role too (tasks, P:4229). */
    wide?: boolean;
  };
  /**
   * The header «İmport» / «İxrac» (materials, BF1 owner Q250 a; P:271-276): the import modal of one orchard and the
   * backend's list file (`farmId` null = «Bütün bağlar»). None = neither button.
   */
  file?: {
    Import: ComponentType<{ farmId: string; onClose: () => void }>;
    exportFile: (farmId: string | null) => Promise<{ fileName: string; content: string }>;
  };
  /** The add / edit modal; `onDelete` only when opened from the row pencil (P:9725, P:16758). */
  Form: ComponentType<{
    row: R | null;
    onClose: () => void;
    onDelete?: ((row: R) => void) | undefined;
  }>;
};
