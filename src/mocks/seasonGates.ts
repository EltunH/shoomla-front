import type { WorkEntry } from '@/features/field-work';
import { db } from './db';
import { PRODUCTS } from './fixtures';

// Season gates of the complete modal (FIELD_WORK_SPEC 12.2 items 5-7): «yığım bitdi» marks and harvest windows do not
// exist in the backend yet (AN-43, AN-76), so the mock keeps them here. Values are mock data, not from any source.

/** «Yığım bitdi» per season and variety (the seasons page sets them, AN-43): Fuji is done in the 2026 apple season. */
export const HARVEST_DONE: Record<string, Record<string, string>> = {
  'sz-f1-alma': { 'var-f1-fuji': '2026-10-20' },
};

/** Harvest window per variety as MM-DD, repeating yearly; `from > to` wraps over New Year (P:7208-7209). */
export const HARVEST_WINDOWS: Record<string, { from: string; to: string }> = {
  'var-f1-golden': { from: '09-01', to: '10-31' },
  'var-f1-fuji': { from: '10-25', to: '11-30' },
};

const inWindow = (window: { from: string; to: string }, monthDay: string) =>
  window.from <= window.to
    ? monthDay >= window.from && monthDay <= window.to
    : monthDay >= window.from || monthDay <= window.to;

/** The season of the parcel's product that holds the work date (P:7179-7180). */
function seasonAt(entry: WorkEntry) {
  const parcel = db.parcels.find((item) => item.id === entry.parcelId);
  if (!parcel) return undefined;
  const day = entry.businessDate;
  return db.seasons.find(
    (season) =>
      season.farmId === entry.farmId &&
      season.productId === parcel.productId &&
      season.startOn <= day &&
      (season.endOn === null || day <= season.endOn),
  );
}

/** What the complete preview answers and the complete checks: R-07f late season, «yığım bitdi», harvest window. */
export function seasonGates(entry: WorkEntry, isHarvest: boolean, varietyIds: string[]) {
  const season = seasonAt(entry);
  const product = PRODUCTS.find((item) => item.id === season?.productId);
  const split = isHarvest ? [...new Set(varietyIds)] : [];
  const marks = season ? (HARVEST_DONE[season.id] ?? {}) : {};
  const done = split.filter((id) => id in marks);
  const monthDay = entry.businessDate.slice(5);
  const outside = split.filter((id) => {
    const window = HARVEST_WINDOWS[id];
    return window !== undefined && !inWindow(window, monthDay);
  });
  return {
    harvestDone: done.length ? { varietyIds: done } : null,
    harvestWindow: outside.length ? { varietyIds: outside } : null,
    lateSeason:
      season?.status === 'CLOSED' && season.endOn
        ? {
            seasonId: season.id,
            productName: product?.name ?? '',
            startOn: season.startOn,
            endOn: season.endOn,
          }
        : null,
  };
}
