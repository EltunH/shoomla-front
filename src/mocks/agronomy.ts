import type { CompletePreview } from '@/features/field-work';
import type { WorkEntryRecord as WorkEntry } from './fieldWork';
import { TASK_TYPES } from './fieldWork';
import { materialOf } from './materials';

// Agronomist recommendations as data (AN-75): the backend W3a keeps text only, with no materials, number or link to a
// work entry (S11:34, S11:119). Mock data, no source: AQ-001 on f1k2 names Topaz and is linked to the pending spray
// Sİ-031 (the plan line the agronomy card would have opened, P:11708).
export const RECOMMENDATIONS: {
  id: string;
  docNo: string;
  farmId: string;
  materialIds: string[];
  entryIds: string[];
}[] = [
  { id: 'ag-1', docNo: 'AQ-001', farmId: 'f1', materialIds: ['mat-f1-topaz'], entryIds: ['we-26'] },
];

const nameOf = (id: string) => materialOf(id)?.name ?? id;

/**
 * Recommendation diff of a spray (P:14913-14916): preparation names the linked recommendation has but the use does
 * not, and used ones it does not name. Null for an observation (`!cIsObs`), without a linked recommendation or when
 * they match. The no-recommendation case is not asked yet (Q34).
 */
export function agronomyOf(
  entry: WorkEntry,
  materials: { materialId: string }[],
): CompletePreview['agronomy'] {
  if (TASK_TYPES.find((item) => item.id === entry.taskTypeId)?.unit === null) return null;
  const recommendation = RECOMMENDATIONS.find(
    (item) => item.farmId === entry.farmId && item.entryIds.includes(entry.id),
  );
  if (!recommendation) return null;
  const used = new Set(materials.map((line) => line.materialId));
  const missing = recommendation.materialIds.filter((id) => !used.has(id)).map(nameOf);
  const extra = [...used].filter((id) => !recommendation.materialIds.includes(id)).map(nameOf);
  if (!missing.length && !extra.length) return null;
  return { kind: 'DIFF', recommendationNo: recommendation.docNo, missing, extra };
}
