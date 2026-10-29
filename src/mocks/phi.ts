import type { CompletePreview, WorkEntry } from '@/features/field-work';
import { db } from './db';
import { materialOf } from './materials';

// R-30 PHI check of a harvest (FIELD_WORK_SPEC 12.2 item 1, AN-72), reproduced for the mock: completed / partial work
// of the same farm and parcel, dated on or before the harvest, that spent a preparation with PHI days. The latest
// safe day after the harvest date wins. Bounded by the work date, unlike the prototype (F-53).
/** ISO day + whole days, computed in UTC so the calendar day never shifts. */
const addDays = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export function phiOf(entry: WorkEntry): CompletePreview['phi'] {
  let worst: { materialName: string; sprayedOn: string; phiDays: number; safeFrom: string } | null =
    null;
  for (const spray of db.workEntries) {
    if (
      spray.id === entry.id ||
      spray.farmId !== entry.farmId ||
      spray.parcelId !== entry.parcelId ||
      (spray.status !== 'COMPLETED' && spray.status !== 'PARTIAL') ||
      spray.businessDate > entry.businessDate
    ) {
      continue;
    }
    for (const line of spray.materials) {
      const phiDays = materialOf(line.materialId)?.phiDays;
      if (!phiDays || line.quantityMilli <= 0) continue;
      const safeFrom = addDays(spray.businessDate, phiDays);
      if (entry.businessDate < safeFrom && (!worst || safeFrom > worst.safeFrom)) {
        worst = {
          materialName: line.materialName,
          sprayedOn: spray.businessDate,
          phiDays,
          safeFrom,
        };
      }
    }
  }
  return worst && { ...worst, mode: 'WARN' };
}
