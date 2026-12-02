import type { z } from 'zod';
import type { ApiBody, ApiSchemas } from '@/shared/api';
import type {
  farmRollupSchema,
  parcelGroupTotalsSchema,
  irrigationSchema,
  leasePaySchema,
  leaseScheduleSchema,
  lakeSchema,
  materialUnitSchema,
  parcelFormSchema,
  parcelHistoryEntrySchema,
  parcelImpactSchema,
  parcelPreviewSchema,
  parcelLinksSchema,
  parcelRowDetailSchema,
  parcelRowGroupSchema,
  parcelRowListSchema,
  parcelSchema,
  parcelStatusSchema,
  parcelTenureSchema,
  productSchema,
  parcelTimelineSchema,
  timelineGroupSchema,
  timelineItemSchema,
  varietyFinderSchema,
  rowGroupSchema,
  tenureTypeSchema,
  trellisPreviewSchema,
} from './schemas';

export type Irrigation = z.infer<typeof irrigationSchema>;
export type ParcelStatus = z.infer<typeof parcelStatusSchema>;
export type RowGroup = z.infer<typeof rowGroupSchema>;
export type Parcel = z.infer<typeof parcelSchema>;
export type FarmRollup = z.infer<typeof farmRollupSchema>;
export type ParcelGroupTotals = z.infer<typeof parcelGroupTotalsSchema>;
export type ParcelRowGroup = z.infer<typeof parcelRowGroupSchema>;
export type ParcelRowList = z.infer<typeof parcelRowListSchema>;
export type ParcelRowLine = ParcelRowList['rows'][number];
export type ParcelRowDetail = z.infer<typeof parcelRowDetailSchema>;
export type ParcelRowLoss = ParcelRowDetail['losses'][number];
export type ParcelLinks = z.infer<typeof parcelLinksSchema>;
/** The land empty-section prompts preset the planting drawer (P:10719): that section and one row range. */
export type PlantingPreset = { sectionIndex: number; fromRow: number; toRow: number };
export type ParcelHistoryEntry = z.infer<typeof parcelHistoryEntrySchema>;
export type Product = z.infer<typeof productSchema>;
export type TimelineGroup = z.infer<typeof timelineGroupSchema>;
export type TimelineItem = z.infer<typeof timelineItemSchema>;
export type ParcelTimelinePage = z.infer<typeof parcelTimelineSchema>;
export type Lake = z.infer<typeof lakeSchema>;
export type VarietyFinderHit = z.infer<typeof varietyFinderSchema>['hits'][number];
export type ParcelFormValues = z.infer<typeof parcelFormSchema>;
export type TenureType = z.infer<typeof tenureTypeSchema>;
export type LeasePay = z.infer<typeof leasePaySchema>;
export type ParcelTenure = z.infer<typeof parcelTenureSchema>;
export type LeaseSchedule = z.infer<typeof leaseScheduleSchema>;
export type MaterialUnit = z.infer<typeof materialUnitSchema>;
export type ParcelPreview = z.infer<typeof parcelPreviewSchema>;
export type ParcelImpact = z.infer<typeof parcelImpactSchema>;
export type ImpactBlock = ParcelImpact['blocks'][number];
export type RowSpan = ParcelImpact['clips'][number]['cut'][number];
export type TrellisPreview = z.infer<typeof trellisPreviewSchema>;

/**
 * Tenure segment as sent (openapi `ParcelTenureFieldsDTO`, every key present: the whole segment is replaced): create puts
 * it inside POST /parcels, edit sends PATCH /parcels/{id}/tenure.
 */
export type TenureFields = Required<ApiSchemas['ParcelTenureFieldsDTO']>;

type CreateParcelBody = ApiBody<'/v1/parcels', 'post'>;
type UpdateParcelBody = ApiBody<'/v1/parcels/{id}', 'patch'>;

/**
 * A row group as sent (`ParcelRowGroupDTO`), except that an empty length goes as `null` for the backend to derive from
 * the trees per row (AN-21; the backend requires it: BR-40, owner Q455 a, D-e5). An empty trees per row is left out.
 */
export type ParcelRowGroupRequest = Omit<ApiSchemas['ParcelRowGroupDTO'], 'lengthCm'> & {
  lengthCm: number | null;
};

/** The wizard's fields as the edit sends them (cm; `null` clears irrigation, the lake and the sections; `''` the note). */
export type ParcelFields = Required<
  Pick<
    UpdateParcelBody,
    | 'rowSpacingCm'
    | 'treeSpacingCm'
    | 'irrigation'
    | 'startPoint'
    | 'lakeId'
    | 'sectionLengthsCm'
    | 'sectionGapCm'
    | 'materialNote'
  >
> & { rowGroups: ParcelRowGroupRequest[] };

/** The create's fields: an empty optional value is left out, the create takes no `null` (E3-2). */
export type CreateParcelFields = Omit<
  CreateParcelBody,
  'clientUuid' | 'farmId' | 'productId' | 'position' | 'tenure' | 'rowGroups'
> & {
  rowGroups: ParcelRowGroupRequest[];
};

/** POST /v1/parcels (`CreateParcelRequestDTO`): no `tenure` = OWNED, no `position` = after the fruit's last one. */
export type CreateParcelRequest = Omit<CreateParcelBody, 'rowGroups'> & {
  rowGroups: ParcelRowGroupRequest[];
};

/**
 * POST /v1/parcels/{id}/trellis: wizard step 4 as its own write after the create (owner Q526 a). NOT IN BACKEND YET
 * (BR-41, AN-128): a frontend path the mock serves; the backend's create takes no step 4.
 */
export type TrellisWriteRequest = TrellisRequest & { farmId: string; clientUuid: string };

/** One row interval of a material line; quantities in unit × 1000. */
export type TrellisInterval = {
  fromRow: number | null;
  toRow: number | null;
  perRowMilli: number | null;
};

/** Wizard step 4 state as sent to the preview and the create (AN-128). (inferred) names. */
export type TrellisRequest = {
  wireRows: number | null;
  cablesPerRow: number | null;
  lines: {
    group: number;
    key: string;
    isOff: boolean;
    quantityMilli: number | null;
    note: string | null;
    intervals: TrellisInterval[] | null;
  }[];
  custom: {
    name: string;
    unit: MaterialUnit;
    perRowMilli: number | null;
    /** «5» or «1-15»; empty = every row. Checked by the backend against the row count. */
    rows: string;
    intervals: TrellisInterval[] | null;
  }[];
};

/** POST /v1/parcels/preview (AN-15): the wizard as typed, empty numbers as null. */
export type ParcelPreviewRequest = {
  farmId: string;
  productId: string;
  /** The edited parcel; null on create. */
  parcelId: string | null;
  position: number | null;
  rowSpacingCm: number | null;
  treeSpacingCm: number | null;
  rowGroups: { rowCount: number | null; lengthCm: number | null; treesPerRow: number | null }[];
  sectionLengthsCm: number[] | null;
  sectionGapCm: number;
  trellis: TrellisRequest | null;
};

/** PATCH /v1/parcels/{id}/tenure (`UpdateParcelTenureRequestDTO`); `updatedAt` null while the parcel has no segment. */
export type UpdateTenureRequest = ApiBody<'/v1/parcels/{id}/tenure', 'patch'>;

/**
 * PATCH /v1/parcels/{id} (`UpdateParcelRequestDTO`; `applyImpact: true` confirms the 423 clips, R-19). `archiveReason`
 * is NOT IN BACKEND YET (BR-37): sent only with the archive, kept by the owner's rule (Q459 a, Q523 a).
 */
export type UpdateParcelRequest = Omit<UpdateParcelBody, 'rowGroups'> & {
  rowGroups?: ParcelRowGroupRequest[];
  archiveReason?: string;
};
