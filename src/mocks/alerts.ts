import { db } from './db';
import { EMPLOYEES } from './fieldWork';
import { settingOf, USERS } from './fixtures';
import { MACHINES, tankOf } from './machinery';
import { materialOf, stockRows } from './materials';
import { VARIETIES } from './plantings';
import { tenureCard } from './tenure';

// The «Xəbərdarlıqlar» feed of the mock backend (group BF, BF2; `GET /v1/alerts`, openapi:31659): derived on read, never
// stored, so a solved cause drops its row by itself. The kinds whose module data the mock keeps are derived from it the
// way the backend does (min stock, irrigation schedules, leases, work rows); the others are a fixed demo set per farm
// with days counted from today (the mock keeps no salary drafts, debts by due day, fuel counts or machine counters).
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

const userIdOf = (email: string) => USERS.find((user) => user.email === email)?.id ?? null;
const saleIdOf = (farmId: string, docNo: string) =>
  db.financeEvents.find((event) => event.farmId === farmId && event.docNo === docNo)?.id ?? null;

/** The salary month of last month and its pay day (the 1st of this month), with the days past it. */
function salaryOfLastMonth() {
  const today = dayOf();
  const [year = 0, month = 1] = today.split('-').map(Number);
  const last =
    month === 1
      ? `${String(year - 1)}-12`
      : `${String(year)}-${String(month - 1).padStart(2, '0')}`;
  const due = `${today.slice(0, 7)}-01`;
  return { salaryMonth: last, dueDate: due, overdueDays: daysBetween(due, today) };
}

/** The fixed demo kinds per farm (the ones whose module data the mock does not keep). */
function demoAlerts(farmId: string): MockAlert[] {
  if (farmId === 'f1') {
    const salary = salaryOfLastMonth();
    return [
      alert('period_lock_changed', 'FINANCE', 'AMBER', 'f1', 'lock', {
        userId: userIdOf('muhasib@shoomla.az'),
        lockDateOld: '2026-09-30',
        lockDateNew: '2026-10-31',
        noticeAt: `${dayOf(-1)}T09:30:00.000Z`,
      }),
      alert(
        'salary_pending',
        'FINANCE',
        salary.overdueDays > 0 ? 'RED' : 'AMBER',
        'f1',
        salary.salaryMonth,
        { ...salary, count: 3, amountOpen: 190_000 },
        ['amountOpen'],
      ),
      alert('payday_missing', 'FINANCE', 'AMBER', 'f1', 'payday', {
        count: 2,
        employeeIds: ['emp-f1-2', 'emp-f1-3'],
      }),
      alert(
        'wage_payday_today',
        'FINANCE',
        'AMBER',
        'f1',
        'wage-today',
        {
          businessDate: dayOf(),
          count: 2,
          amountOpen: 45_000,
          names: ['Bağban briqadası', 'Yığımçılar'],
        },
        ['amountOpen'],
      ),
      alert(
        'debt_overdue_out',
        'FINANCE',
        'RED',
        'f1',
        'pty-s-01',
        { partyId: 'pty-s-01', dueDate: dayOf(-92), overdueDays: 92, amountOpen: 120_000 },
        ['amountOpen'],
      ),
      alert(
        'debt_overdue_out',
        'FINANCE',
        'RED',
        'f1',
        'emp-f1-4',
        { partyId: 'emp-f1-4', dueDate: dayOf(-31), overdueDays: 31, amountOpen: 160_000 },
        ['amountOpen'],
      ),
      alert(
        'debt_overdue_in',
        'FINANCE',
        'RED',
        'f1',
        'pty-c-02',
        { partyId: 'pty-c-02', dueDate: dayOf(-12), overdueDays: 12, amountOpen: 820_000 },
        ['amountOpen'],
      ),
      alert(
        'debt_due_today_out',
        'FINANCE',
        'AMBER',
        'f1',
        'pty-s-02',
        { partyId: 'pty-s-02', dueDate: dayOf(), overdueDays: 0, amountOpen: 45_000 },
        ['amountOpen'],
      ),
      alert(
        'debt_due_today_in',
        'FINANCE',
        'AMBER',
        'f1',
        'pty-c-01',
        // The open nisyə is paid; the party still owes on its balance (P:14670 «qalıq borc … (balans)», AN-327).
        {
          partyId: 'pty-c-01',
          dueDate: dayOf(),
          overdueDays: 0,
          amountOpen: 0,
          balance: 1_240_000,
        },
        ['amountOpen', 'balance'],
      ),
      alert('maya_incomplete', 'FINANCE', 'AMBER', 'f1', 'sz-f1-alma-2026', {
        seasonId: 'sz-f1-alma-2026',
        count: 4,
        names: ['Karbamid', 'Bordo qarışığı', 'Topaz 100 EC', 'Mis kuporosu'],
      }),
      alert('attendance_unassigned_today', 'FIELD', 'AMBER', 'f1', 'today', {
        businessDate: dayOf(),
        employeeIds: ['emp-f1-1', 'emp-f1-2'],
      }),
      alert('attendance_pending', 'FIELD', 'AMBER', 'f1', dayOf(-3), {
        businessDate: dayOf(-3),
        count: 2,
        userId: userIdOf('menecer@shoomla.az'),
      }),
      alert('sales_exceed_harvest', 'FINANCE', 'AMBER', 'f1', 'var-f1-golden', {
        seasonId: 'sz-f1-alma-2026',
        varietyId: 'var-f1-golden',
        balanceGram: -1_511_000,
        harvestedGram: 5_000,
        soldGram: 1_516_000,
      }),
      alert('phi_window', 'FIELD', 'AMBER', 'f1', 'f1k1', {
        parcelId: 'f1k1',
        safeOn: dayOf(5),
        materialId: 'mat-f1-topaz',
      }),
      alert('phi_sold', 'FIELD', 'AMBER', 'f1', 'GS-002', {
        docNo: 'GS-002',
        businessDate: dayOf(-4),
        parcelId: 'f1k1',
      }),
      alert('rei_hand_window', 'FIELD', 'AMBER', 'f1', 'f1k1', {
        parcelId: 'f1k1',
        safeOn: dayOf(2),
        materialId: 'mat-f1-topaz',
      }),
      alert('wash_window', 'FIELD', 'AMBER', 'f1', 'f1k2', {
        parcelId: 'f1k2',
        safeOn: dayOf(1),
        materialId: 'mat-f1-copper',
      }),
      alert('machine_service_due', 'MACHINERY', 'AMBER', 'f1', 'mc-f1-mtz82', {
        machineId: 'mc-f1-mtz82',
        counterMilli: 1_250_000,
        targetMilli: 1_200_000,
      }),
      alert('shipment_open_long', 'FINANCE', 'AMBER', 'f1', 'GS-001', {
        saleId: saleIdOf('f1', 'GS-001'),
        docNo: 'GS-001',
        partyId: 'pty-c-01',
        businessDate: dayOf(-40),
        overdueDays: 26,
        count: 1,
        ageDays: 40,
        thresholdDays: 14,
        productName: 'Alma',
      }),
      alert('lot_open_long', 'FINANCE', 'AMBER', 'f1', 'lot-002', {
        lotId: 'lot-002',
        docNo: 'LT-002',
        ageDays: 75,
        thresholdDays: 60,
        productName: 'Alma',
        leftGram: 1_200_000,
        place: 'Soyuducu 1',
        isPurchase: false,
      }),
      alert(
        'lot_maya_incomplete',
        'FINANCE',
        'AMBER',
        'f1',
        'lot-001',
        {
          lotId: 'lot-001',
          docNo: 'LT-001',
          amountOpen: 35_000,
          productName: 'Alma',
          isPurchase: false,
        },
        ['amountOpen'],
      ),
      alert('fuel_tank_low', 'MACHINERY', 'AMBER', 'f1', 'tk-f1-reserve', {
        tankId: 'tk-f1-reserve',
        leftMilli: 40_000,
        minMilli: 100_000,
      }),
      alert('fuel_count_shortage_streak', 'MACHINERY', 'RED', 'f1', 'tk-f1-main', {
        tankId: 'tk-f1-main',
      }),
      alert(
        'fuel_count_variance',
        'MACHINERY',
        'AMBER',
        'f1',
        'tk-f1-main',
        {
          tankId: 'tk-f1-main',
          expectedMilli: 185_000,
          countedMilli: 175_000,
          diffMilli: -10_000,
          pctE1: 54,
          tolPct: 2,
          lossAmount: 1_300,
          docNo: 'YN-005',
        },
        ['lossAmount'],
      ),
      alert('fuel_norm_exceeded', 'MACHINERY', 'AMBER', 'f1', 'mc-f1-mtz82', {
        machineId: 'mc-f1-mtz82',
        litresMilli: 98_000,
        hoursMilli: 10_000,
        normMilli: 7_500,
        lphMilli: 9_800,
      }),
      alert('fuel_recount_due', 'MACHINERY', 'AMBER', 'f1', 'tk-f1-reserve', {
        tankId: 'tk-f1-reserve',
      }),
      alert('machine_inspection_due', 'MACHINERY', 'RED', 'f1', 'mc-f1-sprayer', {
        machineId: 'mc-f1-sprayer',
        inspectionDays: -12,
        dueDate: dayOf(-12),
      }),
      alert('tara_out_long', 'STOCK', 'AMBER', 'f1', 'pty-c-01', {
        partyId: 'pty-c-01',
        ageDays: 111,
        names: ['20 Plastik yeşik'],
      }),
      alert('rows_unplanted', 'LAND', 'AMBER', 'f1', 'f1k4', {
        parcelId: 'f1k4',
        rowsUnplanted: 14,
      }),
    ];
  }
  if (farmId === 'f2') {
    return [alert('salary_start_missing', 'FINANCE', 'AMBER', 'f2', 'start')];
  }
  if (farmId === 'f4') {
    // Past three open shipments a farm gets one row for them all (P:14715; `count`, the oldest sale's day).
    return [
      alert('shipment_open_long', 'FINANCE', 'AMBER', 'f4', 'many', {
        businessDate: dayOf(-64),
        overdueDays: 50,
        count: 15,
        ageDays: 64,
      }),
      alert('machine_inspection_due', 'MACHINERY', 'AMBER', 'f4', 'mc-f4-inspection', {
        machineId: null,
        machineName: 'Belarus MTZ-1221',
        inspectionDays: 10,
        dueDate: dayOf(10),
      }),
    ];
  }
  return [];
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

/** Leases past their end (RED) or within the farm's warning days (P:14751-14757, AN-272). */
function leaseAlerts(farmId: string): MockAlert[] {
  return db.parcels
    .filter((parcel) => parcel.farmId === farmId && parcel.status === 'ACTIVE')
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

/**
 * The work rows (P:14675-14679): below the norm inside the window (`belowNormDays`, else the farm's own window, BR-92),
 * off the dose label (not windowed; the mock does not close seasons), and plans past their day not done.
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
      if (entry.doseDeviation && entry.status !== 'PENDING') {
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
    partyName: partyId ? (db.parties.find((party) => party.id === partyId)?.name ?? null) : null,
    userName: USERS.find((user) => user.id === text('userId'))?.name ?? null,
    materialName: material?.name ?? null,
    unitName: material?.unit ?? null,
    machineName:
      text('machineName') ??
      MACHINES.find((machine) => machine.id === text('machineId'))?.name ??
      null,
    tankName: tankOf(text('tankId') ?? '', row.farmId)?.name ?? null,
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
    ...demoAlerts(farmId).filter((row) => row.code !== 'period_lock_changed' || ownerOn(farmId)),
    ...workAlerts(farmId, windowOf(farmId, asked)),
    ...plans(farmId, userId),
    ...stockAlerts(farmId),
    ...leaseAlerts(farmId),
  ]);
  const rank = (row: MockAlert) =>
    (row.severity === 'RED' ? 0 : 1000) + ALERT_ORDER.indexOf(row.code);
  return rows.map(withNames).sort((a, b) => rank(a) - rank(b));
}

export { alert as mockAlert, daysBetween };
