import type { z } from 'zod';
import type {
  farmRollupSchema,
  irrigationSchema,
  leasePaySchema,
  leaseScheduleSchema,
  lakeSchema,
  parcelFormSchema,
  parcelHistoryEntrySchema,
  parcelRowGroupSchema,
  parcelSchema,
  parcelStatusSchema,
  parcelTenureSchema,
  productSchema,
  rowGroupSchema,
  tenureTypeSchema,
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
export type TenureType = z.infer<typeof tenureTypeSchema>;
export type LeasePay = z.infer<typeof leasePaySchema>;
export type ParcelTenure = z.infer<typeof parcelTenureSchema>;
export type LeaseSchedule = z.infer<typeof leaseScheduleSchema>;

/** Tenure segment as sent: create puts it inside POST /parcels, edit sends PATCH /parcels/{id}/tenure. */
export type TenureFields = Omit<ParcelTenure, 'remainingDays' | 'banner' | 'updatedAt'>;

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
  /** Omitted = OWNED (no tenure row). */
  tenure?: TenureFields;
};

export type UpdateTenureRequest = TenureFields & {
  farmId: string;
  /** Tenure has its own lock token; null when no row exists yet. */
  updatedAt: string | null;
};

export type UpdateParcelRequest = Partial<ParcelFields> & {
  farmId: string;
  /** Optimistic lock: 409 STALE_UPDATE when the parcel changed since this value. */
  updatedAt: string;
  status?: ParcelStatus;
};
