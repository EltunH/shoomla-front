import type { z } from 'zod';
import type { ApiBody, ApiSchemas } from '@/shared/api';
import type {
  closeSeasonFormSchema,
  deleteCheckSchema,
  lossFormSchema,
  parcelPlantingSummarySchema,
  plantingKpisSchema,
  plantingSeasonSchema,
  rowTreesSchema,
  seasonStatusDetailSchema,
  closeChecksSchema,
  plantingCardSchema,
  plantingFormSchema,
  plantingPreviewSchema,
  plantingLossSchema,
  plantingModeSchema,
  plantingSchema,
  reopenSeasonFormSchema,
  replantFormSchema,
  rowRangeSchema,
  seasonMayaSchema,
  seasonParcelSchema,
  seasonSchema,
  varietySchema,
} from './schemas';

export type Variety = z.infer<typeof varietySchema>;
export type RowRange = z.infer<typeof rowRangeSchema>;
export type PlantingMode = z.infer<typeof plantingModeSchema>;
export type Planting = z.infer<typeof plantingSchema>;
export type PlantingLoss = z.infer<typeof plantingLossSchema>;
export type PlantingCard = z.infer<typeof plantingCardSchema>;
/**
 * What the replant, fill and void dialogs read of a loss: the planting card's or the land row detail's (BW8f1). The land
 * row detail has no `lossReasonId` yet (BW8e): its reason shows as stored.
 */
export type LossRef = Pick<
  PlantingLoss,
  'id' | 'plantingId' | 'qty' | 'reason' | 'lossDate' | 'fromRow' | 'toRow'
> &
  Partial<Pick<PlantingLoss, 'lossReasonId'>>;
export type Season = z.infer<typeof seasonSchema>;
export type PlantingFormValues = z.infer<typeof plantingFormSchema>;
export type LossFormValues = z.infer<typeof lossFormSchema>;
export type SeasonMaya = z.infer<typeof seasonMayaSchema>;
export type CloseSeasonFormValues = z.infer<typeof closeSeasonFormSchema>;
export type ReopenSeasonFormValues = z.infer<typeof reopenSeasonFormSchema>;
export type ReplantFormValues = z.infer<typeof replantFormSchema>;
export type ParcelPlantingSummary = z.infer<typeof parcelPlantingSummarySchema>;
export type PlantingKpis = z.infer<typeof plantingKpisSchema>;
export type PlantingSeason = z.infer<typeof plantingSeasonSchema>;
export type RowTrees = z.infer<typeof rowTreesSchema>;
export type DeleteCheck = z.infer<typeof deleteCheckSchema>;
export type SeasonStatusDetail = z.infer<typeof seasonStatusDetailSchema>;
export type SeasonParcel = z.infer<typeof seasonParcelSchema>;
export type CloseChecks = z.infer<typeof closeChecksSchema>;
export type LifeStage = NonNullable<Planting['lifeStage']>;

/**
 * A range as the API takes it (openapi `PlantingRowRangeDTO`: `treesPerRow` left out when not counted, never null) with
 * its «sort/tarix fərqləndir» overrides (AN-137, owner Q529 c): the mock makes one planting per variety, date and age; a
 * missing key = the base value. The real backend refuses the override keys (AN-296).
 */
export type RowRangeInput = ApiSchemas['PlantingRowRangeDTO'] & {
  varietyId?: string;
  plantDate?: string;
  treeAge?: number;
};

type CreatePlantingBody = ApiBody<'/v1/plantings', 'post'>;
type UpdatePlantingBody = ApiBody<'/v1/plantings/{id}', 'patch'>;

/**
 * openapi `CreatePlantingRequestDTO`: `sectionIndex` and `lifespanYears` are optional and not nullable, so a whole-row
 * planting and the product's standard lifespan leave them out (BW8f2). NEW takes the saplings out of the orchard's stock
 * (P:13538-13540, AN-32); 409 STOCK_INSUFFICIENT when short.
 */
export type CreatePlantingRequest = Omit<CreatePlantingBody, 'rowRanges'> & {
  rowRanges: RowRangeInput[];
};

/**
 * openapi `UpdatePlantingRequestDTO`: `sectionIndex: null` makes it whole rows; a missing `lifespanYears` keeps the
 * planting's own (the prototype's cleared field on edit, P:13481). Optimistic lock: 409 STALE_UPDATE when the planting
 * changed since `updatedAt`.
 */
export type UpdatePlantingRequest = Omit<UpdatePlantingBody, 'rowRanges'> & {
  rowRanges?: RowRangeInput[];
};

export type PlantingPreview = z.infer<typeof plantingPreviewSchema>;

/** The drawer form as the preview reads it; a row number that is not a whole number goes as null. */
export type PlantingPreviewRequest = {
  farmId: string;
  /** null = no kvartal yet: 0 figures, NEW still reads the stock. */
  parcelId: string | null;
  /** The planting being edited, so its own rows do not count as taken (banners, slice D4). */
  plantingId: string | null;
  sectionIndex: number | null;
  productId: string;
  mode: 'RETROSPECTIVE' | 'NEW';
  /** The base sort: a listed variety, or the typed «Digər sort…» name (null when the other one is set). */
  varietyId: string | null;
  varietyName: string | null;
  plantDate: string;
  treeAge: number | null;
  /** Each range as typed; its own sort / date / age only while «sort/tarix fərqləndir» is on (null = the base). */
  rowRanges: {
    fromRow: number | null;
    toRow: number | null;
    treesPerRow: number | null;
    varietyId: string | null;
    varietyName: string | null;
    plantDate: string | null;
    treeAge: number | null;
  }[];
};

/**
 * A farm variety typed in the planting drawer («Digər sort…», AN-33): openapi `CreateVarietyRequestDTO` without the
 * season and storage. A name a listed sort answers to is that sort, matched by the drawer itself (resolved Q275 a).
 */
export type CreateVarietyRequest = Pick<
  ApiBody<'/v1/varieties', 'post'>,
  'clientUuid' | 'farmId' | 'productId' | 'name'
>;

/**
 * openapi `CreatePlantingLossRequestDTO` (BW8f3): a picked reason by its `lossReasonId`, a typed one by its `reason` (it
 * joins the farm catalogue, P:13650, AN-37), never both; the rows both or neither, left out when not named.
 */
export type CreateLossRequest = ApiBody<'/v1/plantings/{id}/losses', 'post'>;

/**
 * openapi `MoveTreesRequestDTO` (Y-08, P:13626-13646): trees leave this planting (not a loss, no Ziyan) and a planting
 * of the same variety, plant date and age is created on the target rows; the answer is `{loss, planting}`.
 */
export type CreateMoveRequest = ApiBody<'/v1/plantings/{id}/moves', 'post'>;

/**
 * openapi `UpdateSeasonParcelRequestDTO` (Z-09 b, owner Q535 a): the Sahib's bearing year of a kvartal with the row's
 * `updatedAt`; null = back to automatic (first planting year + 2).
 */
export type SetBearingYearRequest = ApiBody<'/v1/seasons/{id}/parcels/{parcelId}', 'patch'>;

/**
 * The body of `DELETE /v1/plantings/{id}/losses/{lossId}?farmId` (3.05): the void reason, which the backend does not
 * read yet (AN-38, BR-42; owner Q531 a): the mock stores it.
 */
export type VoidLossRequest = { reason: string };

/**
 * PUT /v1/farms/{farmId}/varieties/{varietyId}/harvest-window (AN-141, inferred): the yearly window as MM-DD; both null
 * removes it, one side only is stored but is no window (P:7294-7300).
 */
export type SetHarvestWindowRequest = { from: string | null; to: string | null };

/**
 * openapi `POST /v1/seasons/{id}/varieties/{varietyId}/harvest-done` and `…/harvest-reopen` (Y-04, P:7328): «yığım
 * bitdi» today, or its removal; the same body for both.
 */
export type HarvestMarkRequest = ApiBody<
  '/v1/seasons/{id}/varieties/{varietyId}/harvest-done',
  'post'
>;

/** openapi `CloseSeasonRequestDTO` (PM:239); `reason` is required when a check is amber (422 R-07a-checks). */
export type CloseSeasonRequest = ApiBody<'/v1/seasons/{id}/close', 'post'>;

/** openapi `ReopenSeasonRequestDTO` (PM:241). */
export type ReopenSeasonRequest = ApiBody<'/v1/seasons/{id}/reopen', 'post'>;

/** openapi `ReplantLossRequestDTO`; `treeAge` is left out, the backend plants one-year-olds (its default 1). */
export type ReplantRequest = Omit<
  ApiBody<'/v1/plantings/{id}/losses/{lossId}/replant', 'post'>,
  'treeAge'
>;
