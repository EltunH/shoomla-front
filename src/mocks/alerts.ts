import { attendanceReport } from './attendance';
import { db, isLive } from './db';
import { EMPLOYEES } from './fieldWork';
import { FARM_SETTINGS, settingOf, USERS } from './fixtures';
import {
  balanceRows,
  dueRows,
  nisyeRows,
  salaryGroups,
  seasonProductBalance,
  shipmentCards,
  storageLotCards,
  wageDue,
  wageRows,
} from './handlers/finance';
import { figuresOf } from './handlers/machinery';
import { partyOf, placeFigures } from './handlers/tara';
import { takenOf, tankOf, tankOptions } from './fuel';
import { MACHINES } from './machinery';
import { materialOf, stockRows } from './materials';
import { latestWait, NO_WASH, washDays } from './phi';
import { parcelRowList, VARIETIES } from './plantings';
import { seasonAt } from './seasonGates';
import { tenureCard } from './tenure';

// The «Xəbərdarlıqlar» feed of the mock backend (group BF, BF2; `GET /v1/alerts`, openapi:31659): derived on read, never
// stored, so a solved cause drops its row by itself. Every kind whose module data the mock keeps is derived from the
// helpers its module reads use (BF gate G-13, G-15 .. G-20): «Maliyyə», attendance, work rows, spray windows, irrigation
// schedules, leases, empty rows, min stock, tara at parties, tank balances, and the Texnika kinds from the machinery and
// fuel mocks (group AM, AM5: the fixed demo set of BF gate G-21 is gone).
// Mock extras beyond `AlertResponseDTO`: the names the row needs (AN-326), the figures of the texts (AN-327 .. AN-329),
// `seenKey` (BR-90) and the codes the contract lacks (BR-93 .. BR-95).

export type AlertCategory = 'FINANCE' | 'FIELD' | 'LAND' | 'STOCK' | 'MACHINERY' | 'IRRIGATION';
type Severity = 'RED' | 'AMBER';

/** The prototype's push order (map `Alerts Logic.md` §3.1, P:14657-14759): the backend's «catalogue order». */
export const ALERT_ORDER = [
  'period_lock_changed',
  'salary_pending',
  'salary_start_missing',
  'payday_missing',
  'wage_payday_today',
  'debt_overdue_out',
  'debt_overdue_in',
  'debt_due_today_out',
  'debt_due_today_in',
  'maya_incomplete',
  'attendance_unassigned_today',
  'attendance_pending',
  'sales_exceed_harvest',
  'norma_below',
  'dose_deviation',
  'plan_overdue',
  'phi_window',
  'phi_sold',
  'irrigation_due_today',
  'irrigation_overdue',
  'irrigation_plan_ended_by_other',
  'rei_hand_window',
  'rei_machine_window',
  'wash_window',
  'machine_service_due',
  'stock_below_min',
  'shipment_open_long',
  'lot_open_long',
  'lot_maya_incomplete',
  'lot_ready_to_close',
  'fuel_tank_low',
  'fuel_count_shortage_streak',
  'fuel_count_variance',
  'fuel_norm_exceeded',
  'fuel_recount_due',
  'machine_inspection_due',
  'tara_out_long',
  'lease_expired',
  'lease_expiring',
  'rows_unplanted',
] as const;
export type AlertCode = (typeof ALERT_ORDER)[number];

/** Every `AlertResponseDTO` field but the four that always carry a value. */
const BLANK = {
  partyId: null,
  workEntryId: null,
  saleId: null,
  docNo: null,
  businessDate: null,
  dueDate: null,
  salaryMonth: null,
  overdueDays: null,
  amountOpen: null,
  seasonId: null,
  varietyId: null,
  balanceGram: null,
  parcelId: null,
  safeOn: null,
  employeeIds: null,
  leaseEnd: null,
  remainingDays: null,
  rowsUnplanted: null,
  materialId: null,
  inStockMilli: null,
  minMilli: null,
  machineId: null,
  counterMilli: null,
  targetMilli: null,
  inspectionDays: null,
  tankId: null,
  leftMilli: null,
  expectedMilli: null,
  countedMilli: null,
  litresMilli: null,
  hoursMilli: null,
  normMilli: null,
  count: null,
  userId: null,
  lockDateOld: null,
  lockDateNew: null,
  noticeAt: null,
  planId: null,
  ageDays: null,
  balance: null,
  diffMilli: null,
  doseLines: null,
  everyDays: null,
  harvestedGram: null,
  isPurchase: null,
  leftGram: null,
  lotId: null,
  lphMilli: null,
  pctE1: null,
  place: null,
  reason: null,
  soldGram: null,
  thresholdDays: null,
  tolPct: null,
} as Record<string, unknown>;

type Fields = Record<string, unknown>;

export type MockAlert = {
  code: AlertCode;
  category: AlertCategory;
  severity: Severity;
  farmId: string;
  seenKey: string;
  /** Not served: money in the row (the amount fields), dropped without «Pul məbləğlərini görür» (Q611 a). */
  money: readonly string[];
} & Fields;

/** One alert; `target` makes its seen key (BR-90: the kind, the farm and what it is about, no figures). */
function alert(
  code: AlertCode,
  category: AlertCategory,
  severity: Severity,
  farmId: string,
  target: string,
  fields: Fields = {},
  money: readonly string[] = [],
): MockAlert {
  return {
    code,
    category,
    severity,
    farmId,
    ...BLANK,
    ...fields,
    seenKey: `${code}|${farmId}|${target}`,
    money,
  };
}

/** The mock's local day moved by whole days (the farm's today, as the other handlers read it). */
export function dayOf(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const DAY_MS = 86_400_000;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/**
 * The Texnika kinds of the backend's `machinery_signals` (migration 1790383000000-AddMachineFuelFigures.ts:134-200) from
 * the machinery and fuel mocks. Per live card (its `/machines` figures): the counter at the service target (:170-172),
 * the inspection day within 14 days, RED once past (:174-176), the L/h of its work rows over the norm (:178-180). Per
 * live tank: the latest count off by more than the farm's tolerance either way (:190-193) and the latest two counts both
 * short (:195-199). `fuel_recount_due` has no row: the app voids no fuel purchase (TX7-45 n-a), the state cannot arise
 * (AM5-15). Mock-only text figures: `lphMilli`, `diffMilli`, `pctE1`, `tolPct`, `lossAmount`, `docNo` (AN-327 .. AN-329).
 */
function machineryAlerts(farmId: string): MockAlert[] {
  const rows: MockAlert[] = [];
  for (const machine of MACHINES.filter((item) => item.farmId === farmId && !item.deletedAt)) {
    const figures = figuresOf(machine);
    const machineId = machine.id;
    if (figures.serviceDue) {
      rows.push(
        alert('machine_service_due', 'MACHINERY', 'AMBER', farmId, machineId, {
          machineId,
          counterMilli: figures.counterMilli,
          targetMilli: machine.nextServiceMilli,
        }),
      );
    }
    const days = figures.inspectionDays;
    if (days !== null && days <= 14) {
      rows.push(
        alert(
          'machine_inspection_due',
          'MACHINERY',
          days < 0 ? 'RED' : 'AMBER',
          farmId,
          machineId,
          {
            machineId,
            inspectionDays: days,
            dueDate: machine.inspectionDueOn,
          },
        ),
      );
    }
    if (figures.fuelNormExceeded) {
      rows.push(
        alert('fuel_norm_exceeded', 'MACHINERY', 'AMBER', farmId, machineId, {
          machineId,
          litresMilli: figures.fuelRateLitresMilli,
          hoursMilli: figures.fuelRateHoursMilli,
          normMilli: machine.fuelNormMilli,
          lphMilli: figures.fuelPerHourMilli,
        }),
      );
    }
  }
  const tolPct = settingOf(farmId, 'fuelTolPct');
  for (const tank of tankOptions(db, farmId)) {
    // The tank's counts newest first: business day, written, id (the SQL's `row_number()` order).
    const [last, before] = db.fuelMoves
      .filter((move) => move.tankId === tank.id && move.kind === 'COUNT')
      .toSorted(
        (a, b) =>
          b.businessDate.localeCompare(a.businessDate) ||
          b.createdAt.localeCompare(a.createdAt) ||
          b.id.localeCompare(a.id),
      );
    if (!last) continue;
    const expectedMilli = last.expectedMilli ?? 0;
    const countedMilli = last.countedMilli ?? 0;
    const diffMilli = countedMilli - expectedMilli;
    const fields = { tankId: tank.id, expectedMilli, countedMilli };
    if (diffMilli < 0 && before && (before.countedMilli ?? 0) < (before.expectedMilli ?? 0)) {
      rows.push(alert('fuel_count_shortage_streak', 'MACHINERY', 'RED', farmId, tank.id, fields));
    }
    if (Math.abs(diffMilli) * 100 > tolPct * expectedMilli) {
      rows.push(
        alert(
          'fuel_count_variance',
          'MACHINERY',
          'AMBER',
          farmId,
          tank.id,
          {
            ...fields,
            diffMilli,
            pctE1:
              expectedMilli > 0 ? Math.round((Math.abs(diffMilli) * 1000) / expectedMilli) : null,
            tolPct,
            // The shortfall's FIFO value (the count's takes); a surplus is no loss.
            lossAmount: diffMilli < 0 ? takenOf(db, last.id).takenValue : null,
            docNo: last.docNo,
          },
          ['lossAmount'],
        ),
      );
    }
  }
  return rows;
}

/** The monthly staff of a farm with a salary, as `_salPending` reads them (P:7910, P:7913: an archived card is out). */
const salaryCards = (farmId: string) =>
  EMPLOYEES.filter(
    (person) =>
      person.farmId === farmId &&
      person.payMode === 'MONTHLY' &&
      (person.salary ?? 0) > 0 &&
      isLive(person) &&
      (person.active || person.leftOn !== null),
  );

/** A pay day the salary rule can read: a day number 1-31 (P:7913 `d0`). */
const hasPayday = (payday: string | null) => {
  const day = Number(/\d+/.exec(payday ?? '')?.[0]);
  return day >= 1 && day <= 31;
};

/** The «Maliyyə» debt rows of a farm (P:14665-14670): what we owe by its earliest due day, the nisyə owed to us. */
function debtAlerts(farmId: string, today: string): MockAlert[] {
  // The parties and crews we owe with a record due by today (`/balances/today` for the registry parties); the row
  // carries the party's whole debt (P:14666 `b.balance`), the late days of its earliest due record.
  const out = dueRows(balanceRows([farmId]), -1).map((row) =>
    alert(
      row.overdueDays > 0 ? 'debt_overdue_out' : 'debt_due_today_out',
      'FINANCE',
      row.overdueDays > 0 ? 'RED' : 'AMBER',
      farmId,
      row.partyId,
      {
        partyId: row.partyId,
        partyName: row.partyName,
        dueDate: dayOf(-row.overdueDays),
        overdueDays: row.overdueDays,
        amountOpen: row.partyTotal,
      },
      ['amountOpen'],
    ),
  );
  // The open nisyə records (`/balances/nisye`): the earliest due day by today, the party's open nisyə sum (P:9123).
  const nisye = nisyeRows([farmId]);
  const incoming = [...new Set(nisye.map((row) => row.partyId))].flatMap((partyId) => {
    const own = nisye.filter((row) => row.partyId === partyId);
    const first = own
      .map((row) => row.dueDate)
      .filter((day): day is string => day !== null && day <= today)
      .toSorted()[0];
    if (!first) return [];
    const late = daysBetween(first, today);
    return [
      alert(
        late > 0 ? 'debt_overdue_in' : 'debt_due_today_in',
        'FINANCE',
        late > 0 ? 'RED' : 'AMBER',
        farmId,
        partyId,
        {
          partyId,
          dueDate: first,
          overdueDays: late,
          amountOpen: own.reduce((sum, row) => sum + row.open, 0),
        },
        ['amountOpen'],
      ),
    ];
  });
  return [...out, ...incoming];
}

/**
 * The «Maliyyə» kinds (map §3.1 A1-A9, A13, A24-A26), derived from the helpers the finance reads use, so a row equals
 * the read it opens and goes when the cause is solved (BF gate G-13, G-9). `maya_incomplete` (A10) has no row: the
 * mock's maya prices the season from finance records and keeps no unpriced material use (`/finance/maya/overview`
 * `unpriced: null`), so the Maya tab it opens shows none either.
 */
function financeAlerts(farmId: string): MockAlert[] {
  const today = dayOf();
  const rows: MockAlert[] = [];
  // A1: a delegate's lock move the Sahib has not marked «Gördüm» (Z-20 `lockNotice`, the lock dialog's notice).
  const notice = FARM_SETTINGS[farmId]?.lockNotice;
  if (notice) {
    rows.push(
      alert('period_lock_changed', 'FINANCE', 'AMBER', farmId, 'lock', {
        userId: notice.byUserId,
        lockDateOld: notice.oldDate,
        lockDateNew: notice.newDate,
        noticeAt: notice.at,
      }),
    );
  }
  // A2: one row per pending month (`/finance/salaries/pending`).
  for (const group of salaryGroups([farmId])) {
    rows.push(
      alert(
        'salary_pending',
        'FINANCE',
        group.overdueDays > 0 ? 'RED' : 'AMBER',
        farmId,
        group.month,
        {
          salaryMonth: group.month,
          dueDate: group.dueDate,
          overdueDays: group.overdueDays,
          count: group.count,
          amountOpen: group.amount,
        },
        ['amountOpen'],
      ),
    );
  }
  // A3 / A4: monthly staff and no start month; with one, the cards without a pay day (P:7911-7913).
  const staff = salaryCards(farmId);
  if (staff.length > 0 && !FARM_SETTINGS[farmId]?.salaryStart) {
    rows.push(alert('salary_start_missing', 'FINANCE', 'AMBER', farmId, 'start'));
  } else {
    const noPay = staff.filter(
      (person) => !hasPayday(person.payday) && (person.leftOn === null || person.leftOn >= today),
    );
    if (noPay.length > 0) {
      rows.push(
        alert('payday_missing', 'FINANCE', 'AMBER', farmId, 'payday', {
          count: noPay.length,
          employeeIds: noPay.map((person) => person.id),
        }),
      );
    }
  }
  // A5: the crews with a wage line due today (P:9264-9265; `/finance/payroll-today` `today`), what each owes by today.
  const wageToday = wageRows([farmId], today).flatMap((crew) => {
    const due = wageDue(crew, today);
    if (!due.some((item) => item.dueOn === today)) return [];
    const open = due.reduce((sum, item) => sum + item.open, 0);
    return [{ name: crew.partyName, amount: Math.min(open, -crew.amount) }];
  });
  if (wageToday.length > 0) {
    rows.push(
      alert(
        'wage_payday_today',
        'FINANCE',
        'AMBER',
        farmId,
        'wage-today',
        {
          businessDate: today,
          count: wageToday.length,
          amountOpen: wageToday.reduce((sum, crew) => sum + crew.amount, 0),
          names: wageToday.map((crew) => crew.name),
        },
        ['amountOpen'],
      ),
    );
  }
  rows.push(...debtAlerts(farmId, today));
  // A13: per open season (the Gəlir tab's `/finance/product-balance`), a variety sold beyond its harvest.
  for (const season of db.seasons.filter(
    (item) => item.farmId === farmId && item.status === 'OPEN',
  )) {
    for (const line of seasonProductBalance(season).filter((item) => item.remainingGram < 0)) {
      rows.push(
        alert('sales_exceed_harvest', 'FINANCE', 'AMBER', farmId, line.varietyId, {
          seasonId: season.id,
          varietyId: line.varietyId,
          balanceGram: line.remainingGram,
          harvestedGram: line.harvestedGram,
          soldGram: line.soldGram,
        }),
      );
    }
  }
  // A24: open loads past their reminder days (the Göndərmələr cards); past three, one row for them all (P:14715).
  const loads = shipmentCards([farmId]).filter((card) => card.isOverdue);
  if (loads.length > 3) {
    const oldest = loads.reduce((a, b) => (b.ageDays > a.ageDays ? b : a));
    rows.push(
      alert('shipment_open_long', 'FINANCE', 'AMBER', farmId, 'many', {
        businessDate: oldest.businessDate,
        overdueDays: oldest.ageDays - oldest.reminderDays,
        count: loads.length,
        ageDays: oldest.ageDays,
      }),
    );
  } else {
    for (const card of loads) {
      rows.push(
        alert('shipment_open_long', 'FINANCE', 'AMBER', farmId, card.docNo, {
          saleId: card.id,
          docNo: card.docNo,
          partyId: db.financeEvents.find((event) => event.id === card.id)?.partyId ?? null,
          businessDate: card.businessDate,
          overdueDays: card.ageDays - card.reminderDays,
          count: 1,
          ageDays: card.ageDays,
          thresholdDays: card.reminderDays,
          productName: card.product,
        }),
      );
    }
  }
  // A25 / A26: open lots past their own warning days; lots with linked costs and no production maya (the lot cards).
  for (const lot of storageLotCards([farmId]).filter((item) => item.status === 'OPEN')) {
    const lotFields = {
      lotId: lot.id,
      docNo: lot.docNo,
      productName: lot.product,
      isPurchase: lot.isPurchase,
    };
    if (lot.isOverdue) {
      rows.push(
        alert('lot_open_long', 'FINANCE', 'AMBER', farmId, lot.id, {
          ...lotFields,
          ageDays: lot.ageDays,
          thresholdDays: lot.warnDays,
          leftGram: Math.max(0, lot.remainingGram),
          place: lot.location.name,
        }),
      );
    }
    const linked = lot.expenses.reduce((sum, line) => sum + line.amount, 0);
    if (linked > 0 && !lot.isComplete) {
      rows.push(
        alert(
          'lot_maya_incomplete',
          'FINANCE',
          'AMBER',
          farmId,
          lot.id,
          { ...lotFields, amountOpen: linked },
          ['amountOpen'],
        ),
      );
    }
  }
  return rows;
}

/** Materials below their catalogue minimum, only where the farm holds a batch of them (owner 07-09, P:14707-14708). */
function stockAlerts(farmId: string): MockAlert[] {
  return stockRows(farmId, db.stockBatches)
    .filter((row) => row.belowMinimum && row.hasBatches && !db.deleted.has(row.materialId))
    .map((row) =>
      alert('stock_below_min', 'STOCK', 'AMBER', farmId, row.materialId, {
        materialId: row.materialId,
        inStockMilli: row.inStockMilli,
        minMilli: materialOf(row.materialId)?.minStockMilli ?? null,
      }),
    );
}

/**
 * Leases past their end (RED) or within the farm's warning days (P:14751-14757, AN-272); an archived kvartal keeps its
 * lease (vault 3.13 #22, gate BF G-23).
 */
function leaseAlerts(farmId: string): MockAlert[] {
  return db.parcels
    .filter((parcel) => parcel.farmId === farmId)
    .flatMap((parcel) => {
      const card = tenureCard(parcel.id);
      if (card.banner === null) return [];
      const fields = {
        parcelId: parcel.id,
        leaseEnd: card.leaseEnd,
        remainingDays: card.remainingDays,
      };
      return [
        card.banner === 'EXPIRED'
          ? alert('lease_expired', 'LAND', 'RED', farmId, parcel.id, fields)
          : alert('lease_expiring', 'LAND', 'AMBER', farmId, parcel.id, fields),
      ];
    });
}

/** Kvartals with rows no planting touches (P:14758-14759): the rows card's `emptyRowCount` (`/parcels/:id/row-list`). */
function rowsAlerts(farmId: string): MockAlert[] {
  return db.parcels
    .filter((parcel) => parcel.farmId === farmId && parcel.status === 'ACTIVE')
    .flatMap((parcel) => {
      const empty = parcelRowList(parcel, db.plantings, db.losses).emptyRowCount;
      return empty > 0
        ? [
            alert('rows_unplanted', 'LAND', 'AMBER', farmId, parcel.id, {
              parcelId: parcel.id,
              rowsUnplanted: empty,
            }),
          ]
        : [];
    });
}

/**
 * The attendance rows: today's staff that no completed work of today has (P:14648-14650, the sheet's
 * `unassignedStaffIds`), and the records waiting for the Sahib, the oldest day first (P:14605, P:14673).
 */
function attendanceAlerts(farmId: string): MockAlert[] {
  const today = dayOf();
  const rows: MockAlert[] = [];
  const sheet = attendanceReport(
    [farmId],
    today.slice(0, 7),
    db.workEntries,
    db.attendanceDays,
    false,
  );
  const idle = sheet.days.find((item) => item.date === today)?.unassignedStaffIds ?? [];
  if (idle.length > 0) {
    rows.push(
      alert('attendance_unassigned_today', 'FIELD', 'AMBER', farmId, 'today', {
        businessDate: today,
        employeeIds: idle,
      }),
    );
  }
  const pending = db.attendanceDays
    .filter((item) => item.farmId === farmId && item.status === 'PENDING')
    .toSorted((a, b) => a.day.localeCompare(b.day));
  const first = pending[0];
  if (first) {
    rows.push(
      alert('attendance_pending', 'FIELD', 'AMBER', farmId, 'pending', {
        businessDate: first.day,
        count: pending.length,
        // The mock's record keeps its writer by name only (AN-298): the user of that name.
        userId: USERS.find((user) => user.name === first.updatedByName)?.id ?? null,
      }),
    );
  }
  return rows;
}

/** The waits after a spray, per kind: the preparation's catalogue days (P:14680-14698, `phi.ts`). */
const WAITS: [AlertCode, Parameters<typeof latestWait>[1]][] = [
  ['phi_window', (material) => material.phiDays],
  ['rei_hand_window', (material) => material.reEntryHandDays],
  ['rei_machine_window', (material) => material.reEntryMachineDays],
  ['wash_window', washDays],
];

/**
 * Per kvartal and kind, the latest wait of its completed / partial sprays still running after today (P:14680-14698;
 * no wash wait on drip / canal water, P:14694). `phi_sold` has no row: it names the sales a LATE spray found already
 * taken from a harvest (`soldSales`, vault 3.06 W4-6), and the mock flags a harvest only at its own «Tamamla». An
 * archived kvartal keeps its field signals (vault 3.13 #22, gate BF G-23); only «cərgə sortsuz» is ACTIVE only (#15).
 */
function sprayAlerts(farmId: string): MockAlert[] {
  const today = dayOf();
  return db.parcels
    .filter((parcel) => parcel.farmId === farmId)
    .flatMap((parcel) =>
      WAITS.flatMap(([code, daysOf]) => {
        if (code === 'wash_window' && parcel.irrigation && NO_WASH.has(parcel.irrigation)) {
          return [];
        }
        const line = { farmId, parcelId: parcel.id, businessDate: today, taskTypeId: '' };
        const worst = latestWait({ ...line, machineId: null }, daysOf);
        return worst
          ? [
              alert(code, 'FIELD', 'AMBER', farmId, parcel.id, {
                parcelId: parcel.id,
                safeOn: worst.wait.safeFrom,
                materialId: worst.material.id,
              }),
            ]
          : [];
      }),
    );
}

/** Parties holding the farm's tara past its warning days (P:14739-14750): the places the Tara balance read flags. */
function taraAlerts(farmId: string): MockAlert[] {
  return [...placeFigures([farmId]).values()]
    .filter((place) => place.isParty && place.isWarn)
    .map((place) => {
      const party = partyOf(place.loc, farmId);
      return alert('tara_out_long', 'STOCK', 'AMBER', farmId, party.id, {
        partyId: party.id,
        partyName: party.name,
        ageDays: place.ageDays,
        names: place.items
          .filter((item) => item.qtyMilli > 4)
          .map(
            (item) =>
              `${String(item.qtyMilli / 1000)} ${db.taraTypes.find((type) => type.id === item.typeId)?.name ?? ''}`,
          ),
      });
    });
}

/** Tanks under their minimum (P:14725): the balance of the tank read `/fuel-tanks/options`. */
function fuelAlerts(farmId: string): MockAlert[] {
  return tankOptions(db, farmId).flatMap((tank) => {
    const min = tankOf(db, tank.id, farmId)?.minMilli ?? 0;
    return min > 0 && tank.leftMilli < min
      ? [
          alert('fuel_tank_low', 'MACHINERY', 'AMBER', farmId, tank.id, {
            tankId: tank.id,
            leftMilli: tank.leftMilli,
            minMilli: min,
          }),
        ]
      : [];
  });
}

/**
 * The work rows (P:14675-14679): below the norm inside the window (`belowNormDays`, else the farm's own window, BR-92),
 * off the dose label while the season of its day is open (not windowed), and plans past their day not done.
 */
function workAlerts(farmId: string, windowDays: number): MockAlert[] {
  const today = dayOf();
  const inWindow = (day: string) => windowDays === 0 || daysBetween(day, today) < windowDays;
  return db.workEntries
    .filter((entry) => entry.farmId === farmId && entry.status !== 'CANCELLED')
    .flatMap((entry) => {
      const base = {
        workEntryId: entry.id,
        docNo: entry.docNo,
        businessDate: entry.businessDate,
        parcelId: entry.parcelId,
        taskName: entry.taskName,
      };
      const rows: MockAlert[] = [];
      if (entry.belowNorm && entry.status !== 'PENDING' && inWindow(entry.businessDate)) {
        rows.push(
          alert('norma_below', 'FIELD', 'AMBER', farmId, entry.id, {
            ...base,
            reason: entry.belowNorm.reason || null,
          }),
        );
      }
      if (
        entry.doseDeviation &&
        entry.status !== 'PENDING' &&
        seasonAt(entry)?.status !== 'CLOSED'
      ) {
        rows.push(
          alert('dose_deviation', 'FIELD', 'AMBER', farmId, entry.id, {
            ...base,
            reason: entry.doseDeviation.reason || null,
            doseLines: entry.doseDeviation.items.map((item) => ({
              materialName: item.materialName,
              pct: item.deviationPct,
            })),
          }),
        );
      }
      if (entry.status === 'PENDING' && entry.businessDate < today) {
        rows.push(alert('plan_overdue', 'FIELD', 'AMBER', farmId, entry.id, base));
      }
      return rows;
    });
}

/** The norma-altı rows of the farm over every day (AN-328 `belowNormRows`: the period row shows only with one). */
export const belowNormRows = (farmId: string) =>
  workAlerts(farmId, 0).filter((row) => row.code === 'norma_below').length;

/** The window a read uses: the asked one, else the farm's own setting (BR-92, owner Q635 a). */
export const windowOf = (farmId: string, asked: number | null) =>
  asked ?? settingOf(farmId, 'belowNormWindowDays');

/** The names a row needs, joined as the backend would send them (AN-326). */
function withNames(row: MockAlert): MockAlert {
  const text = (key: string) => {
    const value = row[key];
    return typeof value === 'string' ? value : null;
  };
  const partyId = text('partyId');
  const parcel = db.parcels.find((item) => item.id === text('parcelId'));
  const material = materialOf(text('materialId') ?? '');
  const employees = Array.isArray(row.employeeIds) ? row.employeeIds.map(String) : null;
  const names = Array.isArray(row.names) ? row.names.map(String) : null;
  return {
    ...row,
    // A crew is no registry party: its debt row brings the category's name (P:14666 `b.party`).
    partyName: partyId
      ? (db.parties.find((party) => party.id === partyId)?.name ?? text('partyName'))
      : null,
    userName: USERS.find((user) => user.id === text('userId'))?.name ?? null,
    materialName: material?.name ?? null,
    unitName: material?.unit ?? null,
    machineName:
      text('machineName') ??
      MACHINES.find((machine) => machine.id === text('machineId'))?.name ??
      null,
    tankName: tankOf(db, text('tankId') ?? '', row.farmId)?.name ?? null,
    varietyName: VARIETIES.find((variety) => variety.id === text('varietyId'))?.name ?? null,
    productName: text('productName') ?? parcel?.productName ?? null,
    parcelPosition: parcel?.position ?? null,
    taskName: text('taskName'),
    names:
      names ??
      employees?.map((employeeId) => {
        const person = EMPLOYEES.find((item) => item.id === employeeId);
        return person ? `${person.name} ${person.surname ?? ''}`.trim() : '—';
      }) ??
      null,
  };
}

/**
 * Every live alert of the farms for one caller, RED first, then the catalogue order (openapi:31661). `ownerOn` says on
 * which farms the caller is the Sahib (the lock notice is the owner's, openapi:54385); `userId` reads the schedules the
 * caller wrote (P:10360).
 */
export function alertsOf(
  farmIds: readonly string[],
  {
    asked,
    userId,
    ownerOn,
  }: { asked: number | null; userId: string; ownerOn: (farmId: string) => boolean },
  plans: (farmId: string, userId: string) => MockAlert[],
): MockAlert[] {
  const rows = farmIds.flatMap((farmId) => [
    ...financeAlerts(farmId).filter((row) => row.code !== 'period_lock_changed' || ownerOn(farmId)),
    ...machineryAlerts(farmId),
    ...attendanceAlerts(farmId),
    ...workAlerts(farmId, windowOf(farmId, asked)),
    ...sprayAlerts(farmId),
    ...plans(farmId, userId),
    ...stockAlerts(farmId),
    ...taraAlerts(farmId),
    ...fuelAlerts(farmId),
    ...leaseAlerts(farmId),
    ...rowsAlerts(farmId),
  ]);
  const rank = (row: MockAlert) =>
    (row.severity === 'RED' ? 0 : 1000) + ALERT_ORDER.indexOf(row.code);
  return rows.map(withNames).sort((a, b) => rank(a) - rank(b));
}

export { alert as mockAlert, daysBetween };
