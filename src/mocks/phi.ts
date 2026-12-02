import type { CompletePreview } from '@/features/field-work';
import type { WorkEntryRecord as WorkEntry } from './fieldWork';
import { db } from './db';
import { TASK_TYPES } from './fieldWork';
import { materialOf } from './materials';

// Waiting times after a spray (FIELD_WORK_SPEC 12.2 items 1-3), reproduced for the mock: completed / partial work of
// the same farm and parcel, dated on or before the work, that spent a preparation with the waiting time. The latest
// safe day after the work date wins. Bounded by the work date, unlike the prototype's PHI (F-53).

type Line = Pick<WorkEntry, 'farmId' | 'parcelId' | 'businessDate' | 'taskTypeId'> & {
  id?: string;
  machineId: string | null;
  fertigation?: boolean;
};
type Material = NonNullable<ReturnType<typeof materialOf>>;
type Wait = { materialName: string; sprayedOn: string; days: number; safeFrom: string };

/** ISO day + whole days, computed in UTC so the calendar day never shifts. */
const addDays = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** The latest wait still running on the line's day, and the preparation it comes from. */
export function latestWait(line: Line, daysOf: (material: Material) => number | undefined) {
  let worst: { wait: Wait; material: Material } | null = null;
  for (const spray of db.workEntries) {
    if (
      spray.id === line.id ||
      spray.farmId !== line.farmId ||
      spray.parcelId !== line.parcelId ||
      (spray.status !== 'COMPLETED' && spray.status !== 'PARTIAL') ||
      spray.businessDate > line.businessDate
    ) {
      continue;
    }
    for (const used of spray.materials) {
      const material = materialOf(used.materialId);
      const days = material && daysOf(material);
      if (!days || used.quantityMilli <= 0) continue;
      const safeFrom = addDays(spray.businessDate, days);
      if (line.businessDate < safeFrom && (!worst || safeFrom > worst.wait.safeFrom)) {
        const wait = {
          materialName: used.materialName,
          sprayedOn: spray.businessDate,
          days,
          safeFrom,
        };
        worst = { wait, material };
      }
    }
  }
  return worst;
}

/** R-30 PHI of a harvest (AN-72). */
export function phiOf(entry: WorkEntry): CompletePreview['phi'] {
  const worst = latestWait(entry, (material) => material.phiDays);
  if (!worst) return null;
  const { days, ...wait } = worst.wait;
  return { ...wait, phiDays: days };
}

/** Drip and canal water do not wash the leaves (prototype P:14845: damla / damcı / kanal / arx). */
export const NO_WASH = new Set(['DRIP', 'CANAL']);
/** The wash wait in whole days, at least 1 (P:14696). */
export const washDays = (material: Material) =>
  material.washHours ? Math.max(1, Math.ceil(material.washHours / 24)) : undefined;

/**
 * Re-entry after a spray (AN-74, Q33, Q36): irrigation checks the wash hours (as whole days, at least 1), any other
 * work the machine or hand re-entry days. Never for a harvest (PHI), an observation, the spray / fertiliser group
 * (P:14842) or a line that applies a preparation itself (fertigation). `atPlan` = the plan drawer, which checks hand /
 * machine only (P:13937).
 */
export function reEntryOf(line: Line, atPlan = false): CompletePreview['reEntry'] {
  const task = TASK_TYPES.find((item) => item.id === line.taskTypeId);
  if (
    !task ||
    task.systemKey === 'HARVEST' ||
    task.unit === null ||
    task.group === 'SPRAY_FERT' ||
    task.needsMaterial ||
    line.fertigation
  ) {
    return null;
  }
  if (task.group === 'IRRIGATION') {
    const parcel = db.parcels.find((item) => item.id === line.parcelId);
    if (atPlan || !parcel?.irrigation || NO_WASH.has(parcel.irrigation)) return null;
    const worst = latestWait(line, washDays);
    return worst && { ...worst.wait, kind: 'WASH', hours: worst.material.washHours ?? null };
  }
  const kind = line.machineId ? 'MACHINE' : 'HAND';
  const worst = latestWait(line, (material) =>
    kind === 'MACHINE' ? material.reEntryMachineDays : material.reEntryHandDays,
  );
  return worst && { ...worst.wait, kind, hours: null };
}
