import type { z } from 'zod';
import type {
  lossFormSchema,
  plantingCardSchema,
  plantingFormSchema,
  plantingLossSchema,
  plantingModeSchema,
  plantingSchema,
  rowRangeSchema,
  seasonSchema,
  varietySchema,
} from './schemas';

export type Variety = z.infer<typeof varietySchema>;
export type RowRange = z.infer<typeof rowRangeSchema>;
export type PlantingMode = z.infer<typeof plantingModeSchema>;
export type Planting = z.infer<typeof plantingSchema>;
export type PlantingLoss = z.infer<typeof plantingLossSchema>;
export type PlantingCard = z.infer<typeof plantingCardSchema>;
export type Season = z.infer<typeof seasonSchema>;
export type PlantingFormValues = z.infer<typeof plantingFormSchema>;
export type LossFormValues = z.infer<typeof lossFormSchema>;

/** Planting fields as the API expects them. */
export type PlantingFields = {
  varietyId: string;
  sectionIndex: number | null;
  rowRanges: RowRange[];
  plantDate: string;
  treeAge: number;
  lifespanYears: number | null;
};

export type CreatePlantingRequest = PlantingFields & {
  clientUuid: string;
  farmId: string;
  parcelId: string;
  /** Iteration 1 records existing orchards only; NEW (sapling stock out) comes later (PLANTINGS_SPEC 8.2). */
  mode: 'RETROSPECTIVE';
};

export type UpdatePlantingRequest = PlantingFields & {
  farmId: string;
  /** Optimistic lock: 409 STALE_UPDATE when the planting changed since this value. */
  updatedAt: string;
};

export type CreateLossRequest = {
  farmId: string;
  qty: number;
  reason: string;
  lossDate: string;
  fromRow: number | null;
  toRow: number | null;
};
