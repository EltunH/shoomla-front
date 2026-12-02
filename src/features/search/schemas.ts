import { z } from 'zod';

// AN-25 / BR-89 (inferred, mocked in src/mocks/handlers/search.ts): `GET /v1/search?q=&farmId=` answers at most 8 hits
// in the prototype's source order (kvartals, plantings, materials, work entries, finance records, parties; P:14330-14342).
// The backend matches, ranks, cuts and drops what the caller may not read; each hit carries the record's own fields and
// the app words the row (P:14330-14342).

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
    docNo: z.string().nullable(),
    partyName: z.string().nullable(),
    /** The category, or the product of a sale (`r.cat || r.product`, P:14340). */
    what: z.string().nullable(),
    entryKind: z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CASH']),
    /** Qepik; null without «Pul məbləğlərini görür» on the record's farm (R-63, owner Q488 a). */
    amount: z.number().int().nullable(),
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
