import type { WorkEntryRecord as WorkEntry } from './fieldWork';
import { db } from './db';
import { PRODUCTS } from './fixtures';
import { windowKey } from './plantings';

// Season gates of the complete modal (FIELD_WORK_SPEC 12.2 items 5-7): «yığım bitdi» marks and harvest windows do not
// exist in the backend yet (AN-43, AN-76, AN-141). They are read from the one store the Sezonlar sort modal writes
// (`db.seasonMarks`), as the prototype reads one state (P:7329 → P:15002, P:7296 → P:17034).

/** A window as MM-DD needs both sides; `from > to` wraps over New Year (P:7294-7295). */
const inWindow = (window: { from: string; to: string }, monthDay: string) =>
  window.from <= window.to
    ? monthDay >= window.from && monthDay <= window.to
    : monthDay >= window.from || monthDay <= window.to;

/** The season of the parcel's product that holds the work date (P:7179-7180). */
export function seasonAt(entry: WorkEntry) {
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
  const done = split.filter(
    (id) => season !== undefined && Boolean(db.seasonMarks.done.get(`${season.id}|${id}`)),
  );
  const monthDay = entry.businessDate.slice(5);
  const outside = split.filter((id) => {
    const window = db.seasonMarks.windows.get(windowKey(entry.farmId, id));
    return (
      window?.from != null &&
      window.to != null &&
      !inWindow({ from: window.from, to: window.to }, monthDay)
    );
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
