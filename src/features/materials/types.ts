import type { z } from 'zod';
import type { ApiBody } from '@/shared/api';
import type {
  catalogMaterialSchema,
  disposalSchema,
  machineClassSchema,
  machineMirrorSchema,
  materialBatchSchema,
  materialCategorySchema,
  payMethodSchema,
  purchaseFormSchema,
  purchaseKindSchema,
  purchasePreviewSchema,
  purchaseSchema,
  stockRowSchema,
  stockSummarySchema,
  stocktakeDirectionSchema,
  stocktakePreviewSchema,
  stocktakeSchema,
  transferFormSchema,
  transferPreviewSchema,
  transferSchema,
} from './schemas';

export type CatalogMaterial = z.infer<typeof catalogMaterialSchema>;
export type PurchaseFormValues = z.infer<typeof purchaseFormSchema>;
export type MaterialCategory = z.infer<typeof materialCategorySchema>;
export type MachineClass = z.infer<typeof machineClassSchema>;
export type MachineMirrorRow = z.infer<typeof machineMirrorSchema>;
export type PurchaseKind = z.infer<typeof purchaseKindSchema>;
export type PayMethod = z.infer<typeof payMethodSchema>;
/** `GET /v1/materials/stock` as the backend sends it (BW8h1). */
export type StockLineDto = z.infer<typeof stockRowSchema>;
/**
 * A stock row as the readers use it (`useStockQuery`): the material by its label, the unit's short (`unit`, shown) and
 * its stored text (`storedUnit`, written into other records, never by the UI language), the category (the line's own,
 * BR-56, else the catalogue row's) and the farm from the catalogue row; null / '' when the role may not read the list or
 * the row is missing from it.
 */
export type StockRow = Omit<StockLineDto, 'name' | 'farmName' | 'category'> & {
  materialName: string;
  unit: string;
  storedUnit: string;
  category: MaterialCategory | null;
  farmId: string | null;
  /** «Bütün bağlar» only. */
  farmName: string | null;
};
export type StockSummary = z.infer<typeof stockSummarySchema>;
export type MaterialBatch = z.infer<typeof materialBatchSchema>;
export type Disposal = z.infer<typeof disposalSchema>;
export type Purchase = z.infer<typeof purchaseSchema>;
export type PurchasePreview = z.infer<typeof purchasePreviewSchema>;
export type StocktakeDirection = z.infer<typeof stocktakeDirectionSchema>;
export type StocktakePreview = z.infer<typeof stocktakePreviewSchema>;
export type Stocktake = z.infer<typeof stocktakeSchema>;
export type TransferPreview = z.infer<typeof transferPreviewSchema>;
export type Transfer = z.infer<typeof transferSchema>;
export type TransferFormValues = z.infer<typeof transferFormSchema>;

/** Batch filters of `GET /v1/materials/batches`; `state` is the parameter the field-work read already sends (AN-61). */
export type BatchFilters = {
  materialId?: string;
  /** Unpriced batches, spent ones included (bulk price list, Q46). */
  unpriced?: boolean;
};

/**
 * `POST /v1/purchases` (openapi `CreatePurchaseRequestDTO`, BW8h2; PMt:40). «Köhnə qeyd» = `retro`: no pay method and
 * no persons. CASH / BANK_TRANSFER take `assignedById` + `paidById`, CREDIT `assignedById` + `partyId` (R-26).
 * `unitPrice` is qepik per whole unit, required unless `retro`. `advance` is the pending beh on CREDIT (owner Q548 a:
 * inside the purchase, one request; BR-73, AN-83): qepik out of the kassa now, paid by a person with the cash grant.
 */
export type CreatePurchaseRequest = Omit<ApiBody<'/v1/purchases', 'post'>, 'retro'> & {
  /** openapi `default: false` (generated as required): sent only on «Köhnə qeyd». */
  retro?: boolean;
  advance?: { amount: number; paidById: string };
};

export type PurchaseRequest = Omit<CreatePurchaseRequest, 'clientUuid'>;

/**
 * `POST /v1/price-overrides` (openapi `CreatePriceOverridesRequestDTO`, PMt:43): late prices of unpriced batches,
 * qepik per whole unit, all or nothing; `lateReason` only after a 422 R-07f (owner Q547 a).
 */
export type PriceOverrideRequest = ApiBody<'/v1/price-overrides', 'post'>;

/** Preview body (AN-81): the drawer asks while the form is still incomplete, so every field but the farm is optional. */
export type PurchasePreviewRequest = Partial<Omit<PurchaseRequest, 'advance'>> & {
  farmId: string;
  /** Beh typed on a credit purchase (AN-83, inferred). */
  advanceAmount?: number;
};

/**
 * `POST /v1/stocktakes` (openapi `CreateStocktakeRequestDTO`, BW8h3; PMt:45): single step, many lines; `systemMilli`
 * is the stock the user saw (409 `STALE_UPDATE` when it moved), `reason` (3+) on a line with a difference (R-12);
 * `clientUuid` one per open dialog.
 */
export type StocktakeRequest = ApiBody<'/v1/stocktakes', 'post'>;

/** `POST /v1/imports/opening-stock` (openapi `ImportRequestDTO`, BW8h3): the template CSV of one orchard. */
export type StockImportRequest = ApiBody<'/v1/imports/opening-stock', 'post'>;

/** Preview body (AN-85): the lines without reasons. */
export type StocktakePreviewRequest = {
  farmId: string;
  lines: Omit<StocktakeRequest['lines'][number], 'reason'>[];
};

/** Preview body (AN-86, inferred): the figures depend on the sending farm, the material, the quantity and the day. */
export type TransferPreviewRequest = {
  fromFarmId: string;
  materialId: string;
  quantityMilli: number;
  /**
   * The record's date only: the split is FIFO over the sender's live «Anbarda» batches now, as the save splits them
   * (BR-57 Rules, R-34; mock `src/mocks/materials.ts`, FF-e-6).
   */
  businessDate: string;
};

/**
 * `POST /v1/stock-transfers` (R-34, S7:95-103; AN-86). `businessDate` and `note` follow the prototype form (inferred);
 * `requestedById` is an employee of the receiving farm, `handedOverById` of the sending farm.
 */
export type CreateTransferRequest = TransferPreviewRequest & {
  toFarmId: string;
  businessDate: string;
  requestedById: string;
  handedOverById: string;
  note?: string;
  clientUuid: string;
};
