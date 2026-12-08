import type { CompletePreview } from '@/features/field-work';
import { db } from './db';
import type { WorkEntryRecord as WorkEntry } from './fieldWork';
import { TASK_TYPES } from './fieldWork';
import { materialOf } from './materials';

// Agronomist recommendations as data (AN-75): the backend W3a keeps text only, with no materials, number or link to a
// work entry (S11:34, S11:119). The mock's recommendations are the agronomy store (`db.agroTasks`, group AG): AQ-001 on
// f1k2 names Topaz and is linked to the pending spray Sİ-031 (the plan line «İş qeydinə çevir» opened, P:11708).

const nameOf = (id: string) => materialOf(id)?.name ?? id;

/**
 * Recommendation diff of a spray (P:14913-14916): preparation names the linked recommendation has but the use does
 * not, and used ones it does not name. Null for an observation (`!cIsObs`) or when they match. The system spraying
 * task (`systemKey = 'SPRAYING'`) with no linked recommendation answers `NO_RECOMMENDATION` (owner Q713 a, Q728 a, BR-153).
 */
export function agronomyOf(
  entry: WorkEntry,
  materials: { materialId: string }[],
): CompletePreview['agronomy'] {
  const task = TASK_TYPES.find((item) => item.id === entry.taskTypeId);
  if (task?.unit === null) return null;
  const recommendation = db.agroTasks.find(
    (item) => item.farmId === entry.farmId && item.entryIds.includes(entry.id),
  );
  if (!recommendation) {
    // Owner Q728 a (OC6, BR-153): only the system spraying task (`systemKey = 'SPRAYING'`), not the task name.
    return task?.systemKey === 'SPRAYING'
      ? { kind: 'NO_RECOMMENDATION', recommendationNo: null, missing: [], extra: [] }
      : null;
  }
  const named = recommendation.materials.map((line) => line.materialId);
  const used = new Set(materials.map((line) => line.materialId));
  const missing = named.filter((id) => !used.has(id)).map(nameOf);
  const extra = [...used].filter((id) => !named.includes(id)).map(nameOf);
  if (!missing.length && !extra.length) return null;
  return { kind: 'DIFF', recommendationNo: recommendation.docNo, missing, extra };
}
