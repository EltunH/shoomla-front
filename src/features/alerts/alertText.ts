import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { planRuleText } from '@/features/irrigation';
import { parcelLabelOf } from '@/features/land';
import {
  formatDate,
  formatDateLong,
  formatDateTime,
  formatKg,
  formatMoney,
  formatQuantity,
  formatUpTo,
} from '@/shared/lib/format';
import { dosePctText } from '@/shared/lib/dosePct';
import type { Alert } from './schemas';

// The words of a row (map `Alerts Logic.md` §3.1): display only. Every figure, date difference and amount is the
// backend's; a missing one is «—» (AN-326 .. AN-329).

export const DASH = '—';

export type AlertWords = { title: string; sub: string };

/** The kinds whose own text names the farm (P:14660, P:14661, P:14674, P:14711): no farm prefix under «Bütün bağlar». */
export const NAMES_FARM: ReadonlySet<string> = new Set([
  'salary_pending',
  'salary_start_missing',
  'sales_exceed_harvest',
  'stock_below_min',
]);

type Context = {
  t: TFunction;
  /** The row's farm. */
  farmName: string;
  /** «Bütün bağlar»: the salary title names its farm (P:14660). */
  showFarm: boolean;
  /** «Alma bağı · 3-cü kvartal» in the row farm's own term (owner Q128, Q147 b). */
  parcel: string;
};

const text = (value: string | null | undefined) => value ?? DASH;
const whole = (value: number | null | undefined) => (value == null ? DASH : String(value));
const money = (qepik: number | null | undefined) => (qepik == null ? DASH : formatMoney(qepik));
const kg = (gram: number | null | undefined) => (gram == null ? DASH : formatKg(gram));
const day = (iso: string | null | undefined) => (iso ? formatDate(iso) : DASH);

/** The first three names and « +n» for the rest (P:9265 `_tdWkNames`). */
const firstThree = (names: readonly string[] | null | undefined) => {
  if (!names?.length) return DASH;
  const rest = names.length - 3;
  return `${names.slice(0, 3).join(', ')}${rest > 0 ? ` +${String(rest)}` : ''}`;
};

/** «Oktyabr 2026» of a `YYYY-MM` salary month (the salary dialog's month names). */
const monthOf = (t: TFunction, month: string | null) =>
  month
    ? `${t(`finance.salary.months.m${month.slice(5, 7)}` as 'finance.salary.months.m01')} ${month.slice(0, 4)}`
    : DASH;

function financeWords(row: Alert, { t, farmName, showFarm }: Context): AlertWords | null {
  const party = text(row.partyName);
  switch (row.code) {
    case 'period_lock_changed':
      return {
        title: t('alerts.kinds.period_lock_changed.title', { who: text(row.userName) }),
        sub: t('alerts.kinds.period_lock_changed.sub', {
          old: day(row.lockDateOld),
          new: day(row.lockDateNew),
          when: row.noticeAt ? formatDateTime(row.noticeAt) : DASH,
        }),
      };
    case 'salary_pending': {
      const title = t('alerts.kinds.salary_pending.title', {
        month: monthOf(t, row.salaryMonth),
        n: whole(row.count),
        sum: money(row.amountOpen),
      });
      // `overdueDays`: past the pay day, 0 on it, null before it (openapi:54074).
      const late = row.overdueDays ?? -1;
      const subKey =
        row.dueDate === null ? 'noDay' : late > 0 ? 'late' : late === 0 ? 'today' : 'due';
      return {
        title: showFarm ? t('alerts.withFarm', { title, farm: farmName }) : title,
        sub: t(`alerts.kinds.salary_pending.${subKey}`, {
          date: day(row.dueDate),
          days: whole(row.overdueDays),
        }),
      };
    }
    case 'salary_start_missing':
      return {
        title: t('alerts.kinds.salary_start_missing.title'),
        sub: t('alerts.kinds.salary_start_missing.sub', { farms: farmName || DASH }),
      };
    case 'payday_missing':
      return {
        title: t('alerts.kinds.payday_missing.title', { n: whole(row.count) }),
        sub: t('alerts.kinds.payday_missing.sub', { names: row.names?.join(', ') || DASH }),
      };
    case 'wage_payday_today':
      return {
        title: t('alerts.kinds.wage_payday_today.title', { names: firstThree(row.names) }),
        sub: t('alerts.kinds.wage_payday_today.sub', {
          sum: money(row.amountOpen),
          n: whole(row.count),
        }),
      };
    case 'debt_overdue_out':
    case 'debt_overdue_in':
    case 'debt_due_today_out':
      return {
        title: t(`alerts.kinds.${row.code}.title`, { party, days: whole(row.overdueDays) }),
        sub: t(`alerts.kinds.${row.code}.sub`, { sum: money(row.amountOpen) }),
      };
    case 'debt_due_today_in': {
      // The open nisyə, else what the party owes (P:14670): `balance` in the wire sign, negative = the party owes the
      // farm (AN-327, FF-h-1).
      const isBalance = !row.amountOpen && (row.balance ?? 0) < 0;
      return {
        title: t('alerts.kinds.debt_due_today_in.title', { party }),
        sub: isBalance
          ? t('alerts.kinds.debt_due_today_in.subBalance', { sum: money(-(row.balance ?? 0)) })
          : t('alerts.kinds.debt_due_today_in.sub', { sum: money(row.amountOpen) }),
      };
    }
    case 'maya_incomplete':
      return {
        title: t('alerts.kinds.maya_incomplete.title'),
        // `mayaNoPriceStr` cut to 160 characters (P:12161, P:14671).
        sub: t('alerts.kinds.maya_incomplete.sub', {
          n: whole(row.count),
          names: row.names?.slice(0, 3).join(' · ') || DASH,
          more: (row.count ?? 0) > 3 ? ' …' : '',
        }).slice(0, 160),
      };
    case 'sales_exceed_harvest':
      return {
        title: t('alerts.kinds.sales_exceed_harvest.title', {
          farm: farmName || DASH,
          variety: text(row.varietyName),
        }),
        sub: t('alerts.kinds.sales_exceed_harvest.sub', {
          harvested: kg(row.harvestedGram),
          sold: kg(row.soldGram),
          diff: kg(row.balanceGram),
        }),
      };
    case 'shipment_open_long':
      // Past three, one row for the farm with no sale (openapi:54373, P:14715).
      return (row.count ?? 1) > 1
        ? {
            title: t('alerts.kinds.shipment_open_long.manyTitle', { n: whole(row.count) }),
            sub: t('alerts.kinds.shipment_open_long.manySub', { age: whole(row.ageDays) }),
          }
        : {
            title: t('alerts.kinds.shipment_open_long.title', {
              doc: text(row.docNo),
              age: whole(row.ageDays),
              limit: whole(row.thresholdDays),
            }),
            sub: t('alerts.kinds.shipment_open_long.sub', {
              party,
              product: text(row.productName),
            }),
          };
    case 'lot_open_long':
      return {
        title: t('alerts.kinds.lot_open_long.title', {
          doc: text(row.docNo),
          age: whole(row.ageDays),
          limit: whole(row.thresholdDays),
        }),
        sub: t('alerts.kinds.lot_open_long.sub', {
          product: text(row.productName),
          left: kg(row.leftGram),
          place: text(row.place),
        }),
      };
    case 'lot_maya_incomplete':
      return {
        title: t('alerts.kinds.lot_maya_incomplete.title', { doc: text(row.docNo) }),
        sub: t('alerts.kinds.lot_maya_incomplete.sub', { sum: money(row.amountOpen) }),
      };
    case 'lot_ready_to_close':
      return {
        title: t('alerts.kinds.lot_ready_to_close.title', { doc: text(row.docNo) }),
        sub: t('alerts.kinds.lot_ready_to_close.sub', { product: text(row.productName) }),
      };
    default:
      return null;
  }
}

/** The work row's head «{Sİ-n} · {type}» (P:14676-14679). */
const workHead = (row: Alert) => `${text(row.docNo)} · ${text(row.taskName)}`;

function fieldWords(row: Alert, { t, parcel }: Context): AlertWords | null {
  const material = text(row.materialName);
  const rule = () =>
    row.everyDays == null || row.hoursMilli == null
      ? DASH
      : planRuleText(t, { everyDays: row.everyDays, hoursMilli: row.hoursMilli });
  switch (row.code) {
    case 'attendance_unassigned_today':
      return {
        title: t('alerts.kinds.attendance_unassigned_today.title', {
          n: whole(row.names?.length ?? row.employeeIds?.length),
        }),
        sub: t('alerts.kinds.attendance_unassigned_today.sub', {
          names: row.names?.join(', ') || DASH,
        }),
      };
    case 'attendance_pending':
      return {
        title: t('alerts.kinds.attendance_pending.title', { n: whole(row.count) }),
        sub: t('alerts.kinds.attendance_pending.sub', {
          date: day(row.businessDate),
          who: text(row.userName),
        }),
      };
    case 'norma_below':
      return {
        title: t('alerts.kinds.norma_below.title', { head: workHead(row) }),
        sub: t('alerts.kinds.norma_below.sub', {
          parcel,
          date: day(row.businessDate),
          reason: row.reason || DASH,
        }),
      };
    case 'dose_deviation':
      return {
        title: t('alerts.kinds.dose_deviation.title', { head: workHead(row) }),
        sub: t('alerts.kinds.dose_deviation.sub', {
          parcel,
          date: day(row.businessDate),
          // «{material} ±{pct}%» (P:14678).
          lines:
            row.doseLines
              ?.map((line) => `${line.materialName} ${dosePctText(line.pct, t)}`)
              .join(', ') || DASH,
          reason: row.reason || DASH,
        }),
      };
    case 'plan_overdue':
      return {
        title: t('alerts.kinds.plan_overdue.title', { head: workHead(row) }),
        sub: t('alerts.kinds.plan_overdue.sub', { parcel, date: day(row.businessDate) }),
      };
    case 'phi_window':
      return {
        title: t('alerts.kinds.phi_window.title', { parcel }),
        sub: t('alerts.kinds.phi_window.sub', { material, date: day(row.safeOn) }),
      };
    case 'phi_sold':
      return {
        title: t('alerts.kinds.phi_sold.title', { doc: text(row.docNo) }),
        sub: t('alerts.kinds.phi_sold.sub', { parcel, date: day(row.businessDate) }),
      };
    case 'rei_hand_window':
    case 'rei_machine_window':
    case 'wash_window': {
      const label = t(`alerts.kinds.windows.${row.code}`);
      return {
        title: t(
          row.code === 'wash_window'
            ? 'alerts.kinds.windows.washTitle'
            : 'alerts.kinds.windows.reiTitle',
          { parcel, label },
        ),
        sub: t('alerts.kinds.windows.sub', { material, label, date: day(row.safeOn) }),
      };
    }
    case 'irrigation_due_today':
      return { title: t('alerts.kinds.irrigation_due_today.title', { parcel }), sub: rule() };
    case 'irrigation_overdue':
      return {
        title: t('alerts.kinds.irrigation_overdue.title', { parcel }),
        sub: t('alerts.kinds.irrigation_overdue.sub', {
          date: day(row.businessDate),
          rule: rule(),
        }),
      };
    case 'irrigation_plan_ended_by_other':
      return {
        title: t('alerts.kinds.irrigation_plan_ended_by_other.title', {
          parcel,
          who: text(row.userName),
        }),
        sub: t('alerts.kinds.irrigation_plan_ended_by_other.sub', { reason: row.reason || DASH }),
      };
    case 'lease_expired':
    case 'lease_expiring':
      return {
        title: t(`alerts.kinds.${row.code}.title`, { parcel, days: whole(row.remainingDays) }),
        sub: t(`alerts.kinds.${row.code}.sub`, {
          date: row.leaseEnd ? formatDateLong(row.leaseEnd) : DASH,
        }),
      };
    case 'rows_unplanted':
      return {
        title: t('alerts.kinds.rows_unplanted.title', { parcel, n: whole(row.rowsUnplanted) }),
        sub: t('alerts.kinds.rows_unplanted.sub'),
      };
    default:
      return null;
  }
}

/** A thousandths figure (hours, litres) as the prototype prints it: its own decimals, up to two. */
const milli = (value: number | null | undefined) =>
  value == null ? DASH : formatUpTo(value / 1000, 2);

function stockMachineWords(row: Alert, { t, farmName }: Context): AlertWords | null {
  const machine = text(row.machineName);
  const tank = text(row.tankName);
  switch (row.code) {
    case 'stock_below_min':
      return {
        title: t('alerts.kinds.stock_below_min.title', { material: text(row.materialName) }),
        sub: t('alerts.kinds.stock_below_min.sub', {
          farm: farmName || DASH,
          left:
            row.inStockMilli == null
              ? DASH
              : formatQuantity(row.inStockMilli, row.unitName ?? null),
          min: milli(row.minMilli),
        }),
      };
    case 'tara_out_long':
      return {
        title: t('alerts.kinds.tara_out_long.title', {
          party: text(row.partyName),
          days: whole(row.ageDays),
        }),
        sub: t('alerts.kinds.tara_out_long.sub', { items: row.names?.join(', ') || DASH }),
      };
    case 'machine_service_due':
      return {
        title: t('alerts.kinds.machine_service_due.title', { machine }),
        sub: t('alerts.kinds.machine_service_due.sub', {
          target: milli(row.targetMilli),
          current: milli(row.counterMilli),
        }),
      };
    case 'machine_inspection_due': {
      // Negative once past: RED (openapi:54278, P:14737-14738).
      const isPast = (row.inspectionDays ?? 0) < 0;
      const key = isPast ? 'past' : 'near';
      return {
        title: t(`alerts.kinds.machine_inspection_due.${key}Title`, { machine }),
        sub: t(`alerts.kinds.machine_inspection_due.${key}Sub`, {
          date: day(row.dueDate),
          days: row.inspectionDays == null ? DASH : String(Math.abs(row.inspectionDays)),
        }),
      };
    }
    case 'fuel_tank_low':
      return {
        title: t('alerts.kinds.fuel_tank_low.title', { tank }),
        sub: t('alerts.kinds.fuel_tank_low.sub', {
          left: milli(row.leftMilli),
          min: milli(row.minMilli),
        }),
      };
    case 'fuel_count_shortage_streak':
    case 'fuel_recount_due':
      return {
        title: t(`alerts.kinds.${row.code}.title`, { tank }),
        sub: t(`alerts.kinds.${row.code}.sub`),
      };
    case 'fuel_count_variance':
      return {
        title: t('alerts.kinds.fuel_count_variance.title', {
          tank,
          diff: milli(row.diffMilli),
          pct: row.pctE1 == null ? DASH : formatUpTo(row.pctE1 / 10, 1),
        }),
        // The loss value only with money read (P:14731; the backend leaves it out, Q611 a).
        sub: t(
          row.lossAmount == null
            ? 'alerts.kinds.fuel_count_variance.sub'
            : 'alerts.kinds.fuel_count_variance.subLoss',
          { tol: whole(row.tolPct), sum: money(row.lossAmount), doc: text(row.docNo) },
        ),
      };
    case 'fuel_norm_exceeded':
      return {
        title: t('alerts.kinds.fuel_norm_exceeded.title', { machine }),
        sub: t('alerts.kinds.fuel_norm_exceeded.sub', {
          lph: milli(row.lphMilli),
          norm: milli(row.normMilli),
        }),
      };
    default:
      return null;
  }
}

export function wordsOf(row: Alert, context: Context): AlertWords {
  return (
    financeWords(row, context) ??
    fieldWords(row, context) ??
    stockMachineWords(row, context) ?? { title: DASH, sub: '' }
  );
}

/** The row's words with its farm's term and name. */
export function useAlertWords(row: Alert, farmName: string, showFarm: boolean): AlertWords {
  const { t } = useTranslation();
  const label = parcelLabelOf(t, useTerm(row.farmId).level2);
  const parcel =
    row.parcelId === null
      ? DASH
      : t('alerts.parcel', {
          product: row.productName ?? DASH,
          label: row.parcelPosition == null ? DASH : label({ position: row.parcelPosition }),
        });
  return wordsOf(row, { t, farmName, showFarm, parcel });
}
