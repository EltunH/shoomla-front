import type { DoseRow, DoseUnit, StockBatch } from '@/features/field-work';

// Material catalogue, stock batches and the backend's stock and dose computations (PLAN-materials M-h, M-k;
// PLAN-field-work F-i, F-k), reproduced for the mock only. App code renders the API figures.

type MaterialSeed = {
  id: string;
  farmId: string;
  name: string;
  unit: string;
  dose: { unit: DoseUnit; normMilli: number } | null;
  isSeedling?: boolean;
  /** Waiting days before harvest (catalogue `phi_days`, PMt:33); registry form placeholder, not label data. */
  phiDays?: number;
  /** Re-entry after a spray: hand work days, machine work days, wash hours (AN-74, Q36; form placeholders P:16184-16186). */
  reEntryHandDays?: number;
  reEntryMachineDays?: number;
  washHours?: number;
};

// Topaz waiting times as the prototype's registry form placeholders (P:16183-16186), not label data.
const TOPAZ_WAITS = { phiDays: 14, reEntryHandDays: 7, reEntryMachineDays: 3, washHours: 6 };

export const MATERIALS: MaterialSeed[] = [
  {
    id: 'mat-f1-topaz',
    farmId: 'f1',
    name: 'Topaz 100 EC',
    unit: 'L',
    dose: { unit: 'ML_PER_100L', normMilli: 40_000 },
    ...TOPAZ_WAITS,
  },
  {
    id: 'mat-f1-bordo',
    farmId: 'f1',
    name: 'Bordo qarışığı',
    unit: 'kq',
    dose: { unit: 'KG_PER_HA', normMilli: 3_000 },
  },
  { id: 'mat-f1-urea', farmId: 'f1', name: 'Karbamid', unit: 'kq', dose: null },
  {
    id: 'mat-f1-seedling',
    farmId: 'f1',
    name: 'Alma tingi (M9)',
    unit: 'ədəd',
    dose: null,
    isSeedling: true,
  },
  {
    id: 'mat-f2-topaz',
    farmId: 'f2',
    name: 'Topaz 100 EC',
    unit: 'L',
    dose: { unit: 'ML_PER_100L', normMilli: 40_000 },
    ...TOPAZ_WAITS,
  },
];

const BATCHES: [
  materialId: string,
  receivedOn: string,
  inStockMilli: number,
  price: number | null,
][] = [
  ['mat-f1-seedling', '2026-03-01', 200_000, 300],
  ['mat-f1-bordo', '2026-08-20', 25_000, 350],
  ['mat-f1-topaz', '2026-09-02', 2_500, 4_800],
  ['mat-f1-urea', '2026-09-10', 50_000, null],
  ['mat-f1-topaz', '2026-10-05', 5_000, 5_200],
  ['mat-f2-topaz', '2026-09-15', 1_000, 5_000],
];

export const materialOf = (id: string) => MATERIALS.find((item) => item.id === id);

/** Batches in FIFO order: purchase day, then entry (M-h). */
export function seedStockBatches(): (StockBatch & { farmId: string })[] {
  return BATCHES.map(([materialId, receivedOn, inStockMilli, price], index) => {
    const material = materialOf(materialId);
    return {
      id: `bt-${String(index + 1)}`,
      farmId: material?.farmId ?? 'f1',
      materialId,
      materialName: material?.name ?? '',
      unit: material?.unit ?? '',
      receivedOn,
      inStockMilli,
      effectivePrice: price,
      unpriced: price === null,
      isSeedling: material?.isSeedling ?? false,
    };
  });
}

type Line = { materialId: string; batchId: string; quantityMilli: number };
type Batch = ReturnType<typeof seedStockBatches>[number];

/**
 * Lines per batch: a given `batchId` takes from that batch, else FIFO over the material's batches (PF F-i). Returns
 * the takes, or the batches the lines together overdraw.
 */
export function allocate(
  lines: { materialId: string; batchId?: string | undefined; quantityMilli: number }[],
  batches: Batch[],
) {
  const left = new Map(batches.map((batch) => [batch.id, batch.inStockMilli]));
  const requested = new Map<string, number>();
  const takes: Line[] = [];
  for (const line of lines) {
    const pool = line.batchId
      ? batches.filter((batch) => batch.id === line.batchId)
      : batches.filter((batch) => batch.materialId === line.materialId);
    let rest = line.quantityMilli;
    for (const batch of pool) {
      const take = line.batchId ? rest : Math.min(rest, left.get(batch.id) ?? 0);
      if (take <= 0) continue;
      left.set(batch.id, (left.get(batch.id) ?? 0) - take);
      requested.set(batch.id, (requested.get(batch.id) ?? 0) + take);
      takes.push({ materialId: line.materialId, batchId: batch.id, quantityMilli: take });
      rest -= take;
      if (rest === 0) break;
    }
    // FIFO ran out: the rest lands on the newest batch so the shortage shows.
    const last = pool.at(-1);
    if (rest > 0 && last) requested.set(last.id, (requested.get(last.id) ?? 0) + rest);
  }
  const stockShort = batches
    .filter((batch) => (requested.get(batch.id) ?? 0) > batch.inStockMilli)
    .map((batch) => ({
      batchId: batch.id,
      requestedMilli: requested.get(batch.id) ?? 0,
      availableMilli: batch.inStockMilli,
    }));
  return { takes, stockShort };
}

const DOSE_THRESHOLD_PCT = 20;
const PER_100L: readonly DoseUnit[] = ['ML_PER_100L', 'G_PER_100L'];
const UNIT_OF_HA_NORM: Partial<Record<DoseUnit, string>> = { L_PER_HA: 'L', KG_PER_HA: 'kq' };
const pctOff = (actual: number, norm: number) => Math.round(((actual - norm) * 100) / norm);

/** Dose check of the material lines (R-36, PF F-k); `areaM2` is the line's rows or the whole parcel. */
export function doseCheck(
  lines: Line[],
  options: {
    solutionMilli: number;
    tankCount: number;
    areaM2: number;
    areaScope: 'ROWS' | 'PARCEL';
  },
) {
  const { solutionMilli, tankCount, areaM2, areaScope } = options;
  const rows = lines.map((line): DoseRow => {
    const material = materialOf(line.materialId);
    const base: DoseRow = {
      materialId: line.materialId,
      batchId: line.batchId,
      check: 'NO_NORM',
      doseUnit: material?.dose?.unit ?? null,
      normMilli: material?.dose?.normMilli ?? null,
      actualMilli: null,
      deviationPct: null,
      areaHaMilli: null,
      areaScope: null,
      neededMilli: null,
      usedMilli: line.quantityMilli,
      perTankMilli: tankCount > 0 ? Math.round(line.quantityMilli / tankCount) : null,
    };
    const isVolume = material?.unit === 'L' || material?.unit === 'kq';
    // More product than water is physically impossible, with or without a norm.
    if (solutionMilli > 0 && isVolume && line.quantityMilli > solutionMilli) {
      return { ...base, check: 'OVER_SOLUTION' };
    }
    const dose = material?.dose;
    if (!dose) return base;
    if (PER_100L.includes(dose.unit)) {
      if (!isVolume) return { ...base, check: 'UNIT_MISMATCH' };
      if (solutionMilli <= 0) return { ...base, check: 'NEEDS_SOLUTION' };
      // ml (or g) per 100 L, × 1000.
      const actualMilli = Math.round((line.quantityMilli * 100_000_000) / solutionMilli);
      const deviationPct = pctOff(actualMilli, dose.normMilli);
      return {
        ...base,
        check: Math.abs(deviationPct) > DOSE_THRESHOLD_PCT ? 'DEVIATION' : 'OK',
        actualMilli,
        deviationPct,
      };
    }
    if (UNIT_OF_HA_NORM[dose.unit] !== material.unit) return { ...base, check: 'UNIT_MISMATCH' };
    if (areaM2 <= 0) return { ...base, check: 'NO_AREA' };
    const actualMilli = Math.round((line.quantityMilli * 10_000) / areaM2);
    const deviationPct = pctOff(actualMilli, dose.normMilli);
    return {
      ...base,
      check: Math.abs(deviationPct) > DOSE_THRESHOLD_PCT ? 'DEVIATION' : 'OK',
      actualMilli,
      deviationPct,
      areaHaMilli: Math.round(areaM2 / 10),
      areaScope,
      neededMilli: Math.round((dose.normMilli * areaM2) / 10_000),
    };
  });
  return {
    thresholdPct: DOSE_THRESHOLD_PCT,
    deviation: rows.some((row) => row.check === 'DEVIATION' || row.check === 'OVER_SOLUTION'),
    rows,
  };
}
