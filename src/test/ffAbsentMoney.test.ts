import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  completePreviewSchema,
  crewLineSchema,
  entryDetailSchema,
  planPreviewSchema,
  workEntrySchema,
} from '@/features/field-work/schemas';
import { receiptDetailSchema } from '@/features/materials/api/taraApi';
import { parcelFieldRecordSchema } from '@/features/materials/schemas';
import { closeChecksSchema, seasonStatusDetailSchema } from '@/features/plantings/schemas';
import { searchHitSchema } from '@/features/search/schemas';

// FINAL-2026-12 FF-X-3 (docs/inventory/drafts/ff-frontend-fixes.md FF-3): the backend leaves a hidden money key out
// (head «Money read», item 1); each parser must take an absent key as it takes null, and hand the screen null.

type Shape = Record<string, z.ZodType>;
const shapeOf = (schema: unknown): Shape => (schema as { shape: Shape }).shape;
const unwrap = (schema: unknown): unknown => (schema as { unwrap: () => unknown }).unwrap();
const element = (schema: unknown): unknown => (schema as { element: unknown }).element;

const row = shapeOf(workEntrySchema.in);
const detail = shapeOf(entryDetailSchema.in);
const plan = shapeOf(planPreviewSchema);
const complete = shapeOf(completePreviewSchema);
const piece = shapeOf(unwrap(complete.piece));
const previewDriver = shapeOf(unwrap(complete.driverPay));
const entryDriver = shapeOf(unwrap(unwrap(row.driverPay)));
const financeRecord = shapeOf(element(unwrap(row.financeRecords)));
const crew = shapeOf(crewLineSchema);
const worker = shapeOf(element(detail.workers));
const financeHit = searchHitSchema.options.find((option) => option.shape.kind.value === 'FINANCE');
const closeHarvest = shapeOf(closeChecksSchema).harvest;

const cases: [string, z.ZodType | undefined, unknown][] = [
  ['work line wageShare', row.wageShare, null],
  ['detail wageTotal', detail.wageTotal, null],
  ['detail workers[].rate', worker.rate, null],
  ['list crew[].rate', crew.rate, null],
  ['list crew[].total', crew.total, null],
  ['plan preview wageTotal', plan.wageTotal, null],
  ['plan preview shares', plan.shares, null],
  ['plan preview lineTotals', plan.lineTotals, null],
  ['complete preview piece.amount', piece.amount, null],
  ['complete preview piece.perHead', piece.perHead, null],
  ['complete preview piece.rowAmounts', piece.rowAmounts, []],
  ['complete preview driverPay.rate', previewDriver.rate, null],
  ['complete preview driverPay.amount', previewDriver.amount, null],
  ['entry financeRecords[].amount', financeRecord.amount, null],
  ['entry driverPay.rate', entryDriver.rate, null],
  ['entry driverPay.amount', entryDriver.amount, null],
  ['kvartal field record lossValue', shapeOf(parcelFieldRecordSchema).lossValue, null],
  ['tara receipt value', shapeOf(receiptDetailSchema).value, null],
  ['tara receipt moneyRecord', shapeOf(receiptDetailSchema).moneyRecord, null],
  ['search FINANCE hit amount', financeHit && shapeOf(financeHit).amount, null],
  ['search FINANCE hit partyName', financeHit && shapeOf(financeHit).partyName, null],
  // FF-c-2: the season status and the close checks.
  ['season status youngCostQepik', shapeOf(seasonStatusDetailSchema).youngCostQepik, null],
  [
    'season status parcels[].youngCostQepik',
    shapeOf(element(shapeOf(seasonStatusDetailSchema).parcels)).youngCostQepik,
    null,
  ],
  ['close checks harvest.noHarvestCostQepik', shapeOf(closeHarvest).noHarvestCostQepik, null],
  ['close checks harvest.seasonCostQepik', shapeOf(closeHarvest).seasonCostQepik, null],
  [
    'close checks carry.costQepik',
    shapeOf(unwrap(shapeOf(closeChecksSchema).carry)).costQepik,
    null,
  ],
];

describe('FF-X-3 an absent money key parses as hidden', () => {
  it.each(cases)('%s', (_name, schema, hidden) => {
    expect(schema).toBeDefined();
    const result = schema!.safeParse(undefined);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(hidden);
    if (hidden === null) expect(schema!.parse(null)).toEqual(null);
  });
});
