import type { z } from 'zod';
import type {
  farmRollupSchema,
  irrigationSchema,
  lakeSchema,
  parcelFormSchema,
  parcelHistoryEntrySchema,
  parcelRowGroupSchema,
  parcelSchema,
  parcelStatusSchema,
  productSchema,
  rowGroupSchema,
} from './schemas';

export type Irrigation = z.infer<typeof irrigationSchema>;
export type ParcelStatus = z.infer<typeof parcelStatusSchema>;
export type RowGroup = z.infer<typeof rowGroupSchema>;
export type Parcel = z.infer<typeof parcelSchema>;
export type FarmRollup = z.infer<typeof farmRollupSchema>;
export type ParcelRowGroup = z.infer<typeof parcelRowGroupSchema>;
export type ParcelHistoryEntry = z.infer<typeof parcelHistoryEntrySchema>;
export type Product = z.infer<typeof productSchema>;
export type Lake = z.infer<typeof lakeSchema>;
export type ParcelFormValues = z.infer<typeof parcelFormSchema>;

/** Wizard fields as the API expects them (cm, null for empty optional values). */
export type ParcelFields = {
  rowSpacingCm: number;
  treeSpacingCm: number;
  irrigation: Irrigation | null;
  startPoint: string;
  lakeId: string | null;
  rowGroups: RowGroup[];
  sectionLengthsCm: number[] | null;
  sectionGapCm: number;
  materialNote: string | null;
};

export type CreateParcelRequest = ParcelFields & {
  clientUuid: string;
  farmId: string;
  productId: string;
};

export type UpdateParcelRequest = Partial<ParcelFields> & {
  farmId: string;
  /** Optimistic lock: 409 STALE_UPDATE when the parcel changed since this value. */
  updatedAt: string;
  status?: ParcelStatus;
};
