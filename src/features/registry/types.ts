import type { QueryKey } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import type { ComponentType } from 'react';
import type { z } from 'zod';
import type { CatalogTabSegment } from '@/shared/config/routes';
import type { CatalogApi } from './api/catalogApi';
import type {
  legalFormSchema,
  lossReasonSchema,
  partyFormSchema,
  partySchema,
  partyTypeSchema,
  productCategorySchema,
  productRowSchema,
  unitSchema,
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

export type CreatePartyRequest = PartyFields & {
  clientUuid: string;
  farmId: string;
  type: PartyType;
};

export type UpdatePartyRequest = Partial<PartyFields> & {
  farmId: string;
  /** Optimistic lock: the backend answers 409 STALE_UPDATE when the row changed since this value. */
  updatedAt: string;
  active?: boolean;
};

export type Unit = z.infer<typeof unitSchema>;

/** The fields a unit form sends (AN-203); both trimmed. */
export type UnitFields = { name: string; short: string };

export type LossReason = z.infer<typeof lossReasonSchema>;

/** A new loss reason belongs to the orchard of the add (P:16523, AN-210); a rename sends only the name. */
export type LossReasonFields = { farmId: string; name: string };

export type ProductRow = z.infer<typeof productRowSchema>;
export type ProductCategory = z.infer<typeof productCategorySchema>;

/**
 * What the product form sends (AN-214): a picked category id, or a typed new name the backend matches by the folded
 * name or creates (owner Q218 a, planned); the unit trimmed, empty = null. A new product belongs to the chosen orchard.
 */
export type ProductFields = {
  farmId: string;
  name: string;
  categoryId: string | null;
  newCategory: string | null;
  unit: string | null;
};

/** A product category form sends only the name (AN-216). */
export type ProductCategoryFields = { name: string };

/** What every catalogue row has (AN-202): a base row carries its `systemKey` (AN-136); `active` drives the pickers. */
export type CatalogRow = {
  id: string;
  name: string;
  systemKey: string | null;
  active: boolean;
  updatedAt: string;
};

/** One text column of a catalogue list: the shown text is what the search, the sort and the phone card read. */
export type CatalogColumn<R> = { id: string; label: string; text: (row: R) => string };

/**
 * One catalogue tab on the shared frame (list, search, sort, status, detail, delete, add / edit): RC1 builds «Vahidlər»;
 * the other catalogue tabs (RC2 .. RC7) add their own config. `F` = the fields the tab's form sends.
 */
export type CatalogTab<R extends CatalogRow, F> = {
  segment: CatalogTabSegment;
  /** A per-orchard catalogue gets the «Bütün bağlar» banner (P:2682-2687); units are organisation-wide (P:7645). */
  perFarm: boolean;
  /** A base row has the status switch too (losses, P:10048); units' base rows have no status. Never a pencil. */
  baseSwitch: boolean;
  api: CatalogApi<R, F>;
  /** Other reads a write of this tab changes (the products: the pickers' product list). */
  invalidates?: readonly QueryKey[];
  columns: (t: TFunction) => CatalogColumn<R>[];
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
    }>;
    matches: (row: R, selected: string) => boolean;
  };
  /**
   * The detail: its body (the tab's rows and its «Əlaqəli qeydlər — canlı» block, P:9895-9903) and the hint under a
   * base row. None = not a detail tab (`_detailTabs`, P:10026): the cells are plain text and a click opens nothing.
   */
  detail?: { Body: ComponentType<{ row: R }>; baseHint: (t: TFunction) => string };
  /** The add / edit modal; `onDelete` only when opened from the row pencil (P:9725, P:16758). */
  Form: ComponentType<{ row: R | null; onClose: () => void; onDelete?: (row: R) => void }>;
};
