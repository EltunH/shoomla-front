import { accessOf, canSee } from '@/features/auth';
import { MODULE_PATHS, MODULES, ROUTES } from '@/shared/config/routes';
import type { Alert } from './schemas';

/**
 * Where a row click goes (map `Alerts Logic.md` §3.1 «click», P:2346): a path with an optional navigation state the
 * target screen reads once, or the salary dialog over this page (P:14660, live K).
 */
export type AlertTarget =
  { kind: 'path'; to: string; state?: unknown } | { kind: 'salary'; farmId: string; month: string };

const finance = (tab: string, section?: 'payable' | 'receivable') =>
  `${MODULE_PATHS.finance}?tab=${tab}${section ? `&section=${section}` : ''}`;

const path = (to: string, state?: unknown): AlertTarget =>
  state === undefined ? { kind: 'path', to } : { kind: 'path', to, state };

/** The work row's detail on «Sahə işləri» (the navigation state FieldWorkView reads, as the header search, AU5). */
const entry = (row: Alert) =>
  row.workEntryId
    ? path(MODULE_PATHS.fieldWork, { openEntry: { id: row.workEntryId, farmId: row.farmId } })
    : path(MODULE_PATHS.fieldWork);

const parcel = (row: Alert) =>
  row.parcelId ? path(ROUTES.parcel(row.parcelId)) : path(MODULE_PATHS.orchards);

/**
 * Whether the caller opens the row's page on the row's farm: a FINANCE row follows the money right, not the Finance level
 * (backend `alert-visibility.helper.ts:20-25`), so a role may read a row whose page it cannot open.
 */
export function canOpenAlert(row: Alert, user: Parameters<typeof accessOf>[0]) {
  const target = alertTarget(row);
  if (target === null) return false;
  const to = target.kind === 'path' ? target.to : MODULE_PATHS.finance;
  const module = MODULES.find((id) => id !== 'dashboard' && to.startsWith(MODULE_PATHS[id]));
  return module !== undefined && canSee(accessOf(user, row.farmId), module);
}

export function alertTarget(row: Alert): AlertTarget | null {
  switch (row.code) {
    case 'period_lock_changed':
      // Maliyyə with the lock modal (`lockAsk`, P:14657).
      return path(MODULE_PATHS.finance, { openLock: true });
    case 'salary_pending':
      return row.salaryMonth
        ? { kind: 'salary', farmId: row.farmId, month: row.salaryMonth }
        : path(finance('opex'));
    case 'salary_start_missing':
      return path(ROUTES.registryTab('config'));
    case 'payday_missing':
      return path(ROUTES.registryTab('staff'));
    case 'wage_payday_today':
      // Kassa & Balanslar, section «Bu gün» (the default section, `kbSec today`).
      return path(finance('cash'));
    case 'debt_overdue_out':
    case 'debt_due_today_out':
      return path(finance('cash', 'payable'));
    case 'debt_overdue_in':
    case 'debt_due_today_in':
      return path(finance('cash', 'receivable'));
    case 'maya_incomplete':
      return path(finance('cost-price'));
    case 'sales_exceed_harvest':
      return path(finance('income'));
    case 'shipment_open_long':
      // One sale: its card (P:14714 `finDetail`); past three: the open list from page 1 (P:14715, the tab's default).
      return row.saleId && row.docNo
        ? path(finance('shipments'), {
            openShipment: { id: row.saleId, docNo: row.docNo, product: row.productName ?? '' },
          })
        : path(finance('shipments'));
    case 'lot_open_long':
    case 'lot_maya_incomplete':
    case 'lot_ready_to_close':
      // The lot's card (P:14716-14721 `goL`); an alert names an open lot only.
      return row.lotId && row.docNo
        ? path(finance('storage-lots'), {
            openLot: {
              id: row.lotId,
              docNo: row.docNo,
              product: row.productName ?? '',
              status: 'OPEN',
              farmId: row.farmId,
              isPurchase: row.isPurchase ?? false,
            },
          })
        : path(finance('storage-lots'));
    case 'attendance_unassigned_today':
    case 'attendance_pending':
      return path(MODULE_PATHS.fieldWork, {
        openAttendance: { farmId: row.farmId, day: row.businessDate },
      });
    case 'norma_below':
    case 'dose_deviation':
    case 'plan_overdue':
    case 'phi_sold':
      return entry(row);
    case 'phi_window':
    case 'rei_hand_window':
    case 'rei_machine_window':
    case 'wash_window':
      return path(MODULE_PATHS.fieldWork);
    case 'irrigation_due_today':
    case 'irrigation_overdue':
    case 'irrigation_plan_ended_by_other':
      // «Suvarma & Göllər» › «Suvarma qrafiki» (P:14688 `irTab:'qrafik'`), the view's own `?tab=` link.
      return path(`${MODULE_PATHS.irrigation}?tab=schedule`);
    case 'stock_below_min':
      return path(MODULE_PATHS.materials, {
        stockRow: { state: 'IN_STOCK', rowId: row.materialId ?? '' },
      });
    case 'tara_out_long':
      return path(MODULE_PATHS.materials, { materialsTab: 'tara' });
    case 'lease_expired':
    case 'lease_expiring':
    case 'rows_unplanted':
      return parcel(row);
    case 'machine_service_due':
    case 'machine_inspection_due':
      // A22, A32: `{view 'texnika', mxTab 'texnika'}` (P:14722-14738, Machinery Logic §11).
      return path(`${MODULE_PATHS.machinery}?tab=machines`);
    case 'fuel_tank_low':
    case 'fuel_count_shortage_streak':
    case 'fuel_count_variance':
    case 'fuel_norm_exceeded':
    case 'fuel_recount_due':
      // A28-A31: `{mxTab 'yanacaq'}`.
      return path(`${MODULE_PATHS.machinery}?tab=fuel`);
    default:
      // A code this app does not know yet: no target.
      return null;
  }
}
