import type { z } from 'zod';
import type {
  disposalSchema,
  machineClassSchema,
  materialBatchSchema,
  materialCategorySchema,
  payMethodSchema,
  purchaseKindSchema,
  purchasePreviewSchema,
  purchaseSchema,
  stockRowSchema,
  stockSummarySchema,
} from './schemas';

export type MaterialCategory = z.infer<typeof materialCategorySchema>;
export type MachineClass = z.infer<typeof machineClassSchema>;
export type PurchaseKind = z.infer<typeof purchaseKindSchema>;
export type PayMethod = z.infer<typeof payMethodSchema>;
export type StockRow = z.infer<typeof stockRowSchema>;
export type StockSummary = z.infer<typeof stockSummarySchema>;
export type MaterialBatch = z.infer<typeof materialBatchSchema>;
export type Disposal = z.infer<typeof disposalSchema>;
export type Purchase = z.infer<typeof purchaseSchema>;
export type PurchasePreview = z.infer<typeof purchasePreviewSchema>;

/** Batch filters of `GET /v1/materials/batches`; `state` is the parameter the field-work read already sends (AN-61). */
export type BatchFilters = {
  materialId?: string;
  /** Unpriced batches, spent ones included (bulk price list, Q46). */
  unpriced?: boolean;
  state?: 'IN_STOCK' | 'UNUSABLE';
};

/**
 * POST /v1/purchases (PMt:40); without `clientUuid` it is also the preview body (AN-81). «Köhnə qeyd» = `retro`: no
 * pay method and no persons. CASH / BANK_TRANSFER take `assignedById` + `paidById`, CREDIT `assignedById` + `partyId`
 * (R-26). `unitPrice` is qepik per whole unit, required unless `retro`.
 */
export type PurchaseRequest = {
  farmId: string;
  materialId: string;
  quantityMilli: number;
  kind: PurchaseKind;
  businessDate: string;
  unitPrice?: number;
  payMethod?: PayMethod;
  partyId?: string;
  dueDate?: string;
  assignedById?: string;
  paidById?: string;
  retro?: boolean;
};

export type CreatePurchaseRequest = PurchaseRequest & { clientUuid: string };
