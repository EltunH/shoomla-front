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
/** The user's answer to one impacted planting (AN-18). (inferred) */
export type ImpactAnswer = {
  plantingId: string;
  action: 'CLIP' | 'DELETE' | 'SECTION';
  sectionIndex: number | null;
};
export type TrellisPreview = z.infer<typeof trellisPreviewSchema>;

/**
 * Tenure segment as sent (openapi `ParcelTenureFieldsDTO`, every key present: the whole segment is replaced): create puts
 * it inside POST /parcels, edit sends PATCH /parcels/{id}/tenure.
 */
export type TenureFields = Required<ApiSchemas['ParcelTenureFieldsDTO']>;

/** Wizard fields as the API expects them (cm, null for empty optional values). */
export type ParcelFields = {
  rowSpacingCm: number;
  treeSpacingCm: number;
  irrigation: Irrigation | null;
  startPoint: string;
  lakeId: string | null;
  /** `lengthCm` null = derived by the backend from trees per row (AN-21). */
  rowGroups: (Omit<RowGroup, 'lengthCm'> & { lengthCm: number | null })[];
  sectionLengthsCm: number[] | null;
  sectionGapCm: number;
  materialNote: string | null;
};

export type CreateParcelRequest = ParcelFields & {
  clientUuid: string;
  farmId: string;
  productId: string;
  /** Omitted = append to the fruit group (LAND_SPEC L-20). */
  position?: number;
  /** Omitted = OWNED (no tenure row). */
  tenure?: TenureFields;
  /** Trellis material written as stock «sahədə» records of the new parcel (AN-128). */
  trellis?: TrellisRequest;
};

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

export type UpdateParcelRequest = Partial<ParcelFields> & {
  farmId: string;
  /** Optimistic lock: 409 STALE_UPDATE when the parcel changed since this value. */
  updatedAt: string;
  status?: ParcelStatus;
  /** With status ARCHIVED: why (trimmed, at least 3 characters; AN-17, inferred). */
  archiveReason?: string;
  /** Answers to a 423 impact list, sent with the same edit again (AN-18). */
  impactResolution?: ImpactAnswer[];
};
