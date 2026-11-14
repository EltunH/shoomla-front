import type { Parcel } from '@/features/land';
import { db } from './db';
import { EMPLOYEES, TASK_TYPES, WORKER_CATEGORIES } from './fieldWork';
import { VARIETIES } from './plantings';

// AN-183 merged kvartal timeline (LND-17, LAND_SPEC L-26), reproduced for the mock from the prototype (P:10721-10740):
// land audit rows, plantings, their losses and the field work of the kvartal, newest first, counts per group over all
// events. App code never builds this: it renders the items and the counts it is sent.

export type TimelineGroup = 'ALL' | 'FIELD_WORK' | 'PLANTING' | 'STRUCTURE';

const STRUCTURE_KINDS: Record<string, 'STRUCTURE_CREATED' | 'STRUCTURE_UPDATED'> = {
  CREATED: 'STRUCTURE_CREATED',
  UPDATED: 'STRUCTURE_UPDATED',
};

type Event = { key: string; group: Exclude<TimelineGroup, 'ALL'>; item: Record<string, unknown> };

const varietyName = (id: string) => VARIETIES.find((item) => item.id === id)?.name ?? '';

function events(parcel: Parcel): Event[] {
  const list: Event[] = [];
  for (const row of db.parcelHistory.get(parcel.id) ?? []) {
    const kind = STRUCTURE_KINDS[row.action];
    if (!kind) continue;
    list.push({
      key: row.at,
      group: 'STRUCTURE',
      item: { id: row.id, kind, date: row.at, who: row.actorName, note: row.note ?? null },
    });
  }
  const plantings = db.plantings.filter((item) => item.parcelId === parcel.id);
  for (const planting of plantings) {
    // Only ranges with a typed count add trees (P:10726).
    const typed = planting.rowRanges.reduce(
      (sum, range) =>
        sum +
        (range.treesPerRow == null ? 0 : range.treesPerRow * (range.toRow - range.fromRow + 1)),
      0,
    );
    list.push({
      key: planting.plantDate,
      group: 'PLANTING',
      item: {
        id: `tl-${planting.id}`,
        kind: 'PLANTING',
        date: planting.plantDate,
        who: null,
        varietyName: varietyName(planting.varietyId),
        rows: planting.rowRanges.map(({ fromRow, toRow }) => ({ fromRow, toRow })),
        typedTrees: typed > 0 ? typed : null,
      },
    });
  }
  for (const loss of db.losses) {
    const planting = plantings.find((item) => item.id === loss.plantingId);
    if (!planting) continue;
    list.push({
      key: loss.lossDate,
      group: 'PLANTING',
      item: {
        id: `tl-${loss.id}`,
        kind: 'LOSS',
        date: loss.lossDate,
        who: null,
        varietyName: varietyName(planting.varietyId),
        quantity: loss.qty,
        fromRow: loss.fromRow,
        toRow: loss.toRow,
        reason: loss.reason,
        refilledOn: loss.filledByPlantingId || loss.filledOn ? loss.filledOn : null,
      },
    });
  }
  for (const entry of db.workEntries) {
    if (entry.parcelId !== parcel.id || entry.farmId !== parcel.farmId) continue;
    const task = TASK_TYPES.find((item) => item.id === entry.taskTypeId);
    const crew = [
      ...entry.crew.map((line) => ({
        name: WORKER_CATEGORIES.find((item) => item.id === line.categoryId)?.name ?? '',
        headcount: line.headcount,
      })),
      ...entry.staffIds.map((staffId) => ({
        name: EMPLOYEES.find((item) => item.id === staffId)?.name ?? '',
        headcount: null,
      })),
    ];
    list.push({
      key: entry.businessDate,
      group: 'FIELD_WORK',
      item: {
        id: `tl-${entry.id}`,
        kind: 'FIELD_WORK',
        date: entry.businessDate,
        who: null,
        docNo: entry.docNo,
        workType: task?.name ?? '',
        status: entry.status,
        isHarvest: task?.systemKey === 'HARVEST',
        actualMilli: entry.status === 'COMPLETED' ? entry.actualMilli : null,
        unit: task?.unit ?? null,
        planText: entry.planText && entry.planText !== '—' ? entry.planText : null,
        harvest: entry.harvest.map(({ varietyId, quantityGram }) => ({
          varietyName: varietyName(varietyId),
          quantityGram,
        })),
        note: entry.note,
        noMaterialReason: entry.noMaterialReason,
        crew,
        materials: entry.materials
          .filter((line) => line.quantityMilli > 0)
          .map(({ materialName, quantityMilli, unit }) => ({
            name: materialName,
            quantityMilli,
            unit,
          })),
      },
    });
  }
  // Newest first by the key as text: a time-stamped audit row sorts above the date-only rows of its day (P:10734).
  return list.sort((a, b) => b.key.localeCompare(a.key));
}

export function parcelTimeline(parcel: Parcel, group: TimelineGroup, page: number, limit: number) {
  const all = events(parcel);
  const count = (name: Event['group']) => all.filter((event) => event.group === name).length;
  const picked = group === 'ALL' ? all : all.filter((event) => event.group === group);
  const start = (page - 1) * limit;
  return {
    counts: {
      all: all.length,
      fieldWork: count('FIELD_WORK'),
      planting: count('PLANTING'),
      structure: count('STRUCTURE'),
    },
    items: picked.slice(start, start + limit).map((event) => event.item),
    meta: { page, limit, total: picked.length, totalCapped: false },
  };
}
