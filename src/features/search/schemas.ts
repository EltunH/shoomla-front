import { z } from 'zod';
import { hiddenMoneySchema } from '@/shared/api';

// BR-89 (backend `search-hit-response.dto.ts`): `GET /v1/search?q=` answers at most 8 hits over
// every farm of the caller's scope, whatever the header farm (owner Q433 c), in the prototype's source order (kvartals,
// plantings, materials, work entries, finance records, parties; P:14330-14342). The backend matches, ranks, cuts and drops
// what the caller may not read; each hit carries the record's own fields and its farm's name, and the app words the row.

const parcel = {
  farmId: z.string(),
  farmName: z.string(),
  productName: z.string().nullable(),
  /** The kvartal's place (`position`); null = an unnumbered one, shown by the farm's term alone. */
  parcelPosition: z.number().int().nullable(),
};

export const searchHitSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('PARCEL'), id: z.string(), ...parcel }),
  z.object({
    kind: z.literal('PLANTING'),
    id: z.string(),
    ...parcel,
    varietyName: z.string(),
  }),
  z.object({
    kind: z.literal('MATERIAL'),
    /** The row id of the Anbar screen: the material for «Anbarda» / «Yararsız», the merged field row for «Sahədə». */
    id: z.string(),
    farmId: z.string(),
    farmName: z.string(),
    name: z.string(),
    state: z.enum(['IN_FIELD', 'IN_STOCK', 'UNUSABLE']),
    quantityMilli: z.number().int(),
    unit: z.string(),
    /** Every place of the group, distinct, in record order (P:14332). */
    places: z.array(z.string()),
  }),
  z.object({
    kind: z.literal('WORK'),
    id: z.string(),
    farmId: z.string(),
    farmName: z.string(),
    docNo: z.string(),
    taskTypeName: z.string(),
    /** The line's kvartal; null = an imported line without one («—», P:9552). */
    parcel: z
      .object({
        productName: z.string().nullable(),
        position: z.number().int().nullable(),
      })
      .nullable(),
    businessDate: z.string(),
    status: z.enum(['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED']),
  }),
  z.object({
    kind: z.literal('FINANCE'),
    id: z.string(),
    farmId: z.string(),
    farmName: z.string(),
    docNo: z.string().nullable(),
    /** Left out on a monthly salary for a reader without salaries (backend `fin-event.service.ts:121-124`). */
    partyName: z.string().nullable().default(null),
    /**
     * The category; null on a product sale. The row reads `r.party || r.cat` (P:14340), so a sale without a party shows
     * its number alone; the backend still matches the sale's product (`r.cat || r.product`).
     */
    categoryName: z.string().nullable(),
    entryKind: z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CASH']),
    /** Qepik; null without «Pul məbləğlərini görür» on the record's farm (R-63, owner Q488 a). */
    amount: hiddenMoneySchema,
  }),
  z.object({
    kind: z.literal('PARTY'),
    id: z.string(),
    farmId: z.string(),
    /** A party belongs to one farm (REGISTRY_SPEC 2.6): «Bütün bağlar» names it (P:9799). */
    farmName: z.string(),
    name: z.string(),
    partyType: z.enum(['CUSTOMER', 'SUPPLIER']),
  }),
]);

export type SearchHit = z.infer<typeof searchHitSchema>;

export const searchHitsSchema = z.array(searchHitSchema);
