import { USERS } from './fixtures';

// Fuel (backend W5b, `src/modules/machinery/`, vault 3.12 F-1 .. F-19): tanks, YN- movements and the FIFO takes, the
// ledger reproduced for the mock only (fuel-ledger.service.ts, fuel-value.helper.ts). App code renders the API figures.
// Every function takes the store (`db` satisfies it), so the seed is built by the same writes the handlers make.

export type FuelTankRecord = {
  id: string;
  farmId: string;
  name: string;
  capacityMilli: number | null;
  minMilli: number | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type FuelMoveKind = 'PURCHASE' | 'ISSUE' | 'COUNT' | 'RETURN';

/** `FuelMoveListItemResponseDTO` as stored; the handlers leave the name and the money keys out where the backend does. */
export type FuelMoveRecord = {
  id: string;
  farmId: string;
  tankId: string;
  docNo: string;
  kind: FuelMoveKind;
  businessDate: string;
  createdAt: string;
  updatedAt: string;
  litresMilli: number | null;
  unitPrice: number | null;
  amount: number | null;
  payMethod: 'CASH' | 'BANK_TRANSFER' | 'CREDIT' | null;
  isRetro: boolean;
  partyId: string | null;
  dueDate: string | null;
  assignedById: string | null;
  paidById: string | null;
  paidByUser: boolean;
  target: 'MACHINE' | 'OBJECT' | 'EXTERNAL' | null;
  machineId: string | null;
  driverId: string | null;
  objectName: string | null;
  workEntryId: string | null;
  parcelId: string | null;
  viaWorkEntry: boolean;
  expectedMilli: number | null;
  countedMilli: number | null;
  reason: string | null;
  batchMilli: number | null;
  batchCost: number | null;
  lateReason: string | null;
  status: 'CONFIRMED' | 'VOID';
  voidReason: string | null;
  voidedAt: string | null;
  createdByName: string;
};

/** One part of an outgoing movement's split (fuel-take.entity.ts). */
export type FuelTakeRecord = {
  moveId: string;
  batchMoveId: string;
  litresMilli: number;
  value: number;
};

export type FuelStore = {
  fuelTanks: FuelTankRecord[];
  fuelMoves: FuelMoveRecord[];
  fuelTakes: FuelTakeRecord[];
};

const sum = <T>(rows: readonly T[], of: (row: T) => number) =>
  rows.reduce((total, row) => total + of(row), 0);

/** F-4: cost · x / base, half up, in BigInt (fuel-value.helper.ts `proportionalValue`). */
export function proportionalValue(cost: number, base: number, x: number) {
  return Number((2n * BigInt(cost) * BigInt(x) + BigInt(base)) / (2n * BigInt(base)));
}

/** F-4: V(c + q) − V(c) (fuel-value.helper.ts `takeValue`). */
const takeValue = (cost: number, base: number, before: number, quantity: number) =>
  proportionalValue(cost, base, before + quantity) - proportionalValue(cost, base, before);

export const tankOf = (store: FuelStore, id: string, farmId: string) =>
  store.fuelTanks.find((tank) => tank.id === id && tank.farmId === farmId && !tank.deletedAt);

/** The tank's live batches oldest first (`fuel_batch_balances`: business day, written, id), what each still holds. */
export function liveBatches(store: FuelStore, tankId: string) {
  return store.fuelMoves
    .filter(
      (move) => move.tankId === tankId && move.status === 'CONFIRMED' && (move.batchMilli ?? 0) > 0,
    )
    .sort(
      (a, b) =>
        a.businessDate.localeCompare(b.businessDate) ||
        a.createdAt.localeCompare(b.createdAt) ||
        a.id.localeCompare(b.id),
    )
    .map((move) => {
      const takes = store.fuelTakes.filter((take) => take.batchMoveId === move.id);
      const takenMilli = sum(takes, (take) => take.litresMilli);
      return {
        move,
        batchMilli: move.batchMilli ?? 0,
        batchCost: move.batchCost ?? 0,
        takenMilli,
        leftMilli: (move.batchMilli ?? 0) - takenMilli,
        leftValue: (move.batchCost ?? 0) - sum(takes, (take) => take.value),
      };
    })
    .filter((batch) => batch.leftMilli > 0);
}

/** F-2: the FIFO split of `litresMilli`, each part valued when taken; null when the tank holds less. */
function allocate(store: FuelStore, tankId: string, litresMilli: number) {
  let rest = litresMilli;
  const takes: Omit<FuelTakeRecord, 'moveId'>[] = [];
  for (const batch of liveBatches(store, tankId)) {
    if (rest === 0) break;
    const quantity = Math.min(rest, batch.leftMilli);
    takes.push({
      batchMoveId: batch.move.id,
      litresMilli: quantity,
      value: takeValue(batch.batchCost, batch.batchMilli, batch.takenMilli, quantity),
    });
    rest -= quantity;
  }
  return rest === 0 ? takes : null;
}

/** What a movement took out (an issue, a count's shortfall), summed over its takes. */
export function takenOf(store: FuelStore, moveId: string) {
  const takes = store.fuelTakes.filter((take) => take.moveId === moveId);
  return {
    takenMilli: sum(takes, (take) => take.litresMilli),
    takenValue: sum(takes, (take) => take.value),
  };
}

/** A purchase the tank's latest count had counted was voided after it (owner §37); a new count clears it. */
function recountDue(store: FuelStore, tankId: string) {
  const moves = store.fuelMoves.filter((move) => move.tankId === tankId);
  const count = moves.findLast((move) => move.kind === 'COUNT' && move.status === 'CONFIRMED');
  return moves.some(
    (move) =>
      count !== undefined &&
      move.voidedAt !== null &&
      move.createdAt < count.createdAt &&
      count.createdAt < move.voidedAt,
  );
}

export const leftOf = (store: FuelStore, tankId: string) =>
  sum(liveBatches(store, tankId), (batch) => batch.leftMilli);

/**
 * `FuelTankListItemResponseDTO` figures (fuel_tank_figures): left litres and value, fill whole percent half up (null
 * without a capacity), low, `recountDue`, the 4 oldest open batches and how many there are.
 */
export function tankFigures(store: FuelStore, tank: FuelTankRecord) {
  const batches = liveBatches(store, tank.id);
  const leftMilli = sum(batches, (batch) => batch.leftMilli);
  return {
    leftMilli,
    leftValue: sum(batches, (batch) => batch.leftValue),
    fillPct:
      tank.capacityMilli === null || tank.capacityMilli === 0
        ? null
        : proportionalValue(100, tank.capacityMilli, leftMilli),
    low: tank.minMilli !== null && leftMilli < tank.minMilli,
    recountDue: recountDue(store, tank.id),
    batches: batches.slice(0, 4).map((batch) => ({
      businessDate: batch.move.businessDate,
      docNo: batch.move.docNo,
      litresLeftMilli: batch.leftMilli,
      unitPrice: proportionalValue(batch.batchCost, batch.batchMilli, 1000),
    })),
    batchCount: batches.length,
  };
}

/** `FuelTankOptionResponseDTO`: the farm's live tanks by name and the litres each holds. */
export const tankOptions = (store: FuelStore, farmId: string) =>
  store.fuelTanks
    .filter((tank) => tank.farmId === farmId && !tank.deletedAt)
    .map((tank) => ({ id: tank.id, name: tank.name, leftMilli: leftOf(store, tank.id) }));

/**
 * R-48 (fuel_external_debts): per party of the farm, its EXTERNAL issues' litres and FIFO value less its returns';
 * a party owing nothing is left out.
 */
export function externalDebts(store: FuelStore, farmId: string) {
  const debts = new Map<string, { openMilli: number; openValue: number }>();
  for (const move of store.fuelMoves) {
    if (move.farmId !== farmId || move.status !== 'CONFIRMED' || !move.partyId) continue;
    const debt = debts.get(move.partyId) ?? { openMilli: 0, openValue: 0 };
    if (move.kind === 'ISSUE' && move.target === 'EXTERNAL') {
      const taken = takenOf(store, move.id);
      debt.openMilli += taken.takenMilli;
      debt.openValue += taken.takenValue;
    } else if (move.kind === 'RETURN') {
      debt.openMilli -= move.batchMilli ?? 0;
      debt.openValue -= move.batchCost ?? 0;
    } else continue;
    debts.set(move.partyId, debt);
  }
  return [...debts]
    .filter(([, debt]) => debt.openMilli > 0)
    .map(([partyId, debt]) => ({ partyId, ...debt }));
}

/** The line's fuel as a work entry carries it (B-10, AN-67): its issues, tank name and FIFO value. */
export const entryFuel = (store: FuelStore, entryId: string) =>
  store.fuelMoves
    .filter((move) => move.kind === 'ISSUE' && move.workEntryId === entryId)
    .map((move) => ({
      id: move.id,
      docNo: move.docNo,
      tankId: move.tankId,
      businessDate: move.businessDate,
      tankName: store.fuelTanks.find((tank) => tank.id === move.tankId)?.name ?? '',
      litresMilli: move.litresMilli ?? 0,
      value: takenOf(store, move.id).takenValue,
    }));

export type FuelMoveInput = Pick<FuelMoveRecord, 'farmId' | 'tankId' | 'kind' | 'businessDate'> &
  Partial<Omit<FuelMoveRecord, 'farmId' | 'tankId' | 'kind' | 'businessDate'>> & {
    createdByName: string;
  };

/**
 * One YN- movement written as the services write it: the farm's next number; a purchase's amount (litres × price,
 * half up) and batch; an issue's FIFO takes; a count's shortfall takes or surplus batch (F-9: the newest live batch's
 * unit value, else 0); a return's batch out of the party's open debt (F-12). Null when the tank holds less (409 R-47).
 */
export function writeMove(store: FuelStore, input: FuelMoveInput): FuelMoveRecord | null {
  const number = store.fuelMoves.filter((move) => move.farmId === input.farmId).length + 1;
  const docNo = `YN-${String(number).padStart(3, '0')}`;
  const at = input.createdAt ?? new Date().toISOString();
  const move: FuelMoveRecord = {
    id: `fm-${input.farmId}-${docNo}`,
    updatedAt: at,
    litresMilli: null,
    unitPrice: null,
    amount: null,
    payMethod: null,
    isRetro: false,
    partyId: null,
    dueDate: null,
    assignedById: null,
    paidById: null,
    paidByUser: false,
    target: null,
    machineId: null,
    driverId: null,
    objectName: null,
    workEntryId: null,
    parcelId: null,
    viaWorkEntry: false,
    expectedMilli: null,
    countedMilli: null,
    reason: null,
    batchMilli: null,
    batchCost: null,
    lateReason: null,
    status: 'CONFIRMED',
    voidReason: null,
    voidedAt: null,
    ...input,
    docNo,
    createdAt: at,
  };
  let takes: Omit<FuelTakeRecord, 'moveId'>[] = [];
  if (move.kind === 'PURCHASE') {
    move.amount = proportionalValue(move.unitPrice ?? 0, 1000, move.litresMilli ?? 0);
    move.batchMilli = move.litresMilli;
    move.batchCost = move.amount;
  } else if (move.kind === 'ISSUE') {
    const split = allocate(store, move.tankId, move.litresMilli ?? 0);
    if (!split) return null;
    takes = split;
  } else if (move.kind === 'COUNT') {
    const difference = (move.countedMilli ?? 0) - (move.expectedMilli ?? 0);
    if (difference < 0) {
      const split = allocate(store, move.tankId, -difference);
      if (!split) return null;
      takes = split;
    } else if (difference > 0) {
      const newest = liveBatches(store, move.tankId).at(-1);
      move.batchMilli = difference;
      move.batchCost = newest
        ? proportionalValue(newest.batchCost, newest.batchMilli, difference)
        : 0;
    }
  } else {
    const debt = externalDebts(store, move.farmId).find((item) => item.partyId === move.partyId);
    move.batchMilli = move.litresMilli;
    move.batchCost = debt
      ? proportionalValue(debt.openValue, debt.openMilli, move.litresMilli ?? 0)
      : 0;
  }
  store.fuelMoves.push(move);
  store.fuelTakes.push(...takes.map((take) => ({ ...take, moveId: move.id })));
  return move;
}

const tank = (
  record: Pick<FuelTankRecord, 'id' | 'farmId' | 'name'> & Partial<FuelTankRecord>,
): FuelTankRecord => ({
  capacityMilli: null,
  minMilli: null,
  createdAt: '2026-08-01T08:00:00.000Z',
  updatedAt: '2026-08-01T08:00:00.000Z',
  deletedAt: null,
  ...record,
});

const nameOf = (email: string) => USERS.find((user) => user.email === email)?.name ?? '';

/**
 * (mock) The seed, written move by move in day order so every figure is the ledger's own: f1 «Əsas çən» (P:11161;
 * capacity, minimum) with each kind of movement and six open batches; «Ehtiyat çən» (no capacity) with the purchases the
 * completion tests read (1 780 L) and the issue of Sİ-007 (we-2); f3 none; f4 and f5 one tank each.
 */
export function seedFuel(): FuelStore {
  const store: FuelStore = {
    fuelTanks: [
      tank({
        id: 'tk-f1-main',
        farmId: 'f1',
        name: 'Əsas çən',
        capacityMilli: 2_000_000,
        minMilli: 200_000,
      }),
      tank({ id: 'tk-f1-reserve', farmId: 'f1', name: 'Ehtiyat çən', minMilli: 100_000 }),
      tank({ id: 'tk-f4-main', farmId: 'f4', name: 'Sezon çəni', capacityMilli: 1_000_000 }),
      tank({ id: 'tk-f5-main', farmId: 'f5', name: 'Böyük çən', minMilli: 50_000 }),
    ],
    fuelMoves: [],
    fuelTakes: [],
  };
  const owner = nameOf('sahib@shoomla.az');
  const sezon = nameOf('sezon@shoomla.az');
  const write = (input: Omit<FuelMoveInput, 'createdAt' | 'createdByName'>, by = owner) =>
    writeMove(store, {
      ...input,
      createdAt: `${input.businessDate}T09:00:00.000Z`,
      createdByName: by,
    });
  const paid = {
    payMethod: 'CASH',
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
  } as const;
  const credit = { payMethod: 'CREDIT', assignedById: 'emp-f1-1' } as const;
  const f1 = (tankId: string) => ({ farmId: 'f1', tankId });
  const reserve = f1('tk-f1-reserve');
  const main = f1('tk-f1-main');
  write({
    ...reserve,
    kind: 'PURCHASE',
    businessDate: '2026-08-01',
    litresMilli: 1_000_000,
    unitPrice: 115,
    partyId: 'pty-s-01',
    ...paid,
  });
  write({
    ...reserve,
    kind: 'PURCHASE',
    businessDate: '2026-08-15',
    litresMilli: 800_000,
    unitPrice: 118,
    partyId: 'pty-s-01',
    ...credit,
  });
  write({
    ...main,
    kind: 'PURCHASE',
    businessDate: '2026-08-27',
    litresMilli: 300_000,
    unitPrice: 110,
    partyId: 'pty-s-02',
    ...paid,
  });
  write({
    ...main,
    kind: 'PURCHASE',
    businessDate: '2026-09-05',
    litresMilli: 200_000,
    unitPrice: 120,
    partyId: 'pty-s-02',
    ...credit,
  });
  write({
    ...main,
    kind: 'ISSUE',
    businessDate: '2026-09-10',
    litresMilli: 50_000,
    target: 'MACHINE',
    machineId: 'mc-f1-mtz82',
    driverId: 'emp-f1-3',
  });
  write({
    ...main,
    kind: 'ISSUE',
    businessDate: '2026-09-15',
    litresMilli: 30_000,
    target: 'OBJECT',
    objectName: 'Generator',
    parcelId: 'f1k1',
  });
  write({
    ...main,
    kind: 'ISSUE',
    businessDate: '2026-09-20',
    litresMilli: 60_000,
    target: 'EXTERNAL',
    partyId: 'pty-c-02',
  });
  write({
    ...main,
    kind: 'RETURN',
    businessDate: '2026-10-01',
    litresMilli: 20_000,
    partyId: 'pty-c-02',
  });
  write({
    ...main,
    kind: 'COUNT',
    businessDate: '2026-10-10',
    expectedMilli: 380_000,
    countedMilli: 370_000,
    reason: 'Buxarlanma',
  });
  write({
    ...reserve,
    kind: 'ISSUE',
    businessDate: '2026-10-20',
    litresMilli: 20_000,
    target: 'MACHINE',
    machineId: 'mc-f1-mtz82',
    workEntryId: 'we-2',
    parcelId: 'f1k1',
    viaWorkEntry: true,
  });
  write({
    ...main,
    kind: 'PURCHASE',
    businessDate: '2026-10-22',
    litresMilli: 100_000,
    unitPrice: 125,
    partyId: 'pty-s-02',
    ...paid,
  });
  write({
    ...main,
    kind: 'COUNT',
    businessDate: '2026-11-01',
    expectedMilli: 470_000,
    countedMilli: 475_000,
    reason: 'Ölçü xətası',
  });
  write({
    ...main,
    kind: 'PURCHASE',
    businessDate: '2026-11-05',
    litresMilli: 25_000,
    unitPrice: 130,
    partyId: 'pty-s-02',
    ...credit,
  });
  const f4 = { farmId: 'f4', tankId: 'tk-f4-main' };
  write(
    {
      ...f4,
      kind: 'PURCHASE',
      businessDate: '2026-11-10',
      litresMilli: 400_000,
      unitPrice: 120,
      payMethod: 'CASH',
    },
    sezon,
  );
  write(
    {
      ...f4,
      kind: 'ISSUE',
      businessDate: '2026-11-12',
      litresMilli: 40_000,
      target: 'MACHINE',
      machineId: 'mc-f4-deere',
    },
    sezon,
  );
  // (mock, AM5) two short counts in a row, the latest beyond the 2 % tolerance (5 L of 360 L, then 15 L of 355 L): the
  // Texnika streak and variance alerts derive from them (f1's tank figures stay as the fuel tests pin them).
  write(
    {
      ...f4,
      kind: 'COUNT',
      businessDate: '2026-11-20',
      expectedMilli: 360_000,
      countedMilli: 355_000,
      reason: 'Buxarlanma',
    },
    sezon,
  );
  write(
    {
      ...f4,
      kind: 'COUNT',
      businessDate: '2026-11-25',
      expectedMilli: 355_000,
      countedMilli: 340_000,
      reason: 'Sızma',
    },
    sezon,
  );
  write(
    {
      farmId: 'f5',
      tankId: 'tk-f5-main',
      kind: 'PURCHASE',
      businessDate: '2026-11-15',
      litresMilli: 200_000,
      unitPrice: 118,
      payMethod: 'CASH',
    },
    sezon,
  );
  return store;
}
