import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';

// Contract for /v1/parties (backend 3.10 + PLAN-registry). Field names marked (inferred) are camelCase forms of
// the documented DB columns and must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Kept in one
// place so it can be swapped for OpenAPI codegen types.

export const partyTypeSchema = z.enum(['CUSTOMER', 'SUPPLIER', 'LANDOWNER']);
export const legalFormSchema = z.enum(['INDIVIDUAL', 'LEGAL']);

export const partySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  type: partyTypeSchema,
  name: z.string(),
  legalForm: legalFormSchema.nullable(), // (inferred) legal_form
  category: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  taxId: z.string().nullable(), // (inferred) tax_id
  note: z.string().nullable(),
  active: z.boolean(),
  /**
   * NOT IN BACKEND YET (docs/API_NEEDS.md AN-2): signed balance in qepik for this party in this farm,
   * positive = receivable, negative = payable, null = no movements. Only the MSW mock sends it today.
   */
  balance: z.number().int().nullable().optional(),
  /** Where the record came from (owner Q142 a, AN-3): typed in by a user, or a registry import (AR-16). */
  source: z.enum(['USER', 'IMPORT']).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const tallySchema = z.object({ count: z.number().int(), amount: z.number().int() });

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-3): the related records of one party on its own orchard (owner Q143 a), live
 * records only, sums in qepik. Customers read `sales`, `openCredit`, `paymentsIn`; suppliers and landowners
 * `purchases`, `expenses` (expense + capex), `paymentsOut` (P:9843-9854).
 */
export const partySummarySchema = z.object({
  sales: tallySchema,
  openCredit: z.number().int(),
  paymentsIn: tallySchema,
  purchases: tallySchema,
  expenses: tallySchema,
  paymentsOut: tallySchema,
});

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-4): what deleting one party would touch (P:9680-9689). `balance` = its
 * ledger balance on its orchard in qepik (null = no movement); `linkedCount` = live records naming it (customers: sales
 * + payments; suppliers and landowners: purchases + expense / capex + payments).
 */
export const partyDeleteImpactSchema = z.object({
  balance: z.number().int().nullable(),
  linkedCount: z.number().int(),
});

const PHONE_PATTERN = /^[\d+\s()-]*$/;
const NAME_MIN = 2;
export const NAME_MAX = 120;
export const PHONE_MAX = 20;

/** Party form: input shape only. Uniqueness and balance rules are the backend's (422 3.10.5-*). */
export const partyFormSchema = z.object({
  name: z.string().trim().min(NAME_MIN, { error: VALIDATION_KEYS.nameTooShort }).max(NAME_MAX),
  legalForm: z.union([legalFormSchema, z.literal('')]),
  category: z.string().trim(),
  phone: z.string().trim().max(PHONE_MAX).regex(PHONE_PATTERN, { error: VALIDATION_KEYS.phone }),
  address: z.string().trim(),
  taxId: z.string().trim(),
  // Note and address have no length limit (owner rule 19.10, REGISTRY_SPEC.md 2.7).
  note: z.string().trim(),
});
