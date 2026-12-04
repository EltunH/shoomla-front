import { http as msw } from 'msw';
import { env } from '@/shared/config/env';
import { auditRows, logAudit } from './audit';
import { db } from './db';
import { accountFromRequest, askedFarmId } from './session';

// The journal rows the built modules' writes add (gate LG G-4): the backend writes one in the same transaction as the
// write (`this.audit.write(manager, orgId, { actor, sourceModule, operation, … })` in each module's service), its
// actor the signed-in user. The module and the operation per route are the backend's literals (`*_AUDIT_MODULE`,
// `*_OPERATION`, `AUDIT_SOURCE`), traced route by route from the controllers on 2026-12-03
// (scripts/parity/gates/lg/BRIEF-R2.md «G-4»). Routes the backend lacks (previews, imports it does not have, …) write
// nothing. The record kinds the journal derives (`auditRows`: parcels, plantings, work entries, day approvals, finance
// events, cash operations, parties, employees) are not listed: those rows come from the records, and the creates whose
// record keeps no author have the writer stamped on the record (`AUTHORED`).

/** `METHOD /path` (the mock route after `/v1`) → [source module, operation]; the first row a write makes. */
export const WRITES: Record<string, readonly [string, string]> = {
  // Finance (fin-categories, opening balances, payments, shipments, damage, cash counts).
  'POST /fin-categories': ['registry:fin-categories', 'fin_category_created'],
  'PATCH /fin-categories/:id': ['registry:fin-categories', 'fin_category_updated'],
  'DELETE /fin-categories/:id': ['registry:fin-categories', 'fin_category_deleted'],
  'POST /finance/opening-balances': ['finance', 'opening_balance_recorded'],
  'POST /finance/opening-balances/:id/cancel': ['finance', 'opening_balance_voided'],
  'POST /purchases/:id/void': ['materials', 'purchase_voided'],
  'PUT /finance/maya/forecast': ['finance', 'maya_forecast_set'],
  'POST /payments': ['finance', 'payment_recorded'],
  'POST /payments/wages': ['finance', 'payment_recorded'],
  'POST /payments/employees': ['finance', 'payment_recorded'],
  'POST /payments/:id/cancel': ['finance', 'payment_voided'],
  'PUT /finance/sales/:id/reminder': ['finance', 'shipment_reminder_set'],
  'POST /finance/sales/:id/close': ['finance', 'shipment_closed'],
  'POST /finance/sales/:id/reopen': ['finance', 'shipment_reopened'],
  'POST /finance/damage-entries': ['finance', 'damage_recorded'],
  'POST /finance/damage-entries/:id/cancel': ['finance', 'damage_voided'],
  'POST /stock-disposals': ['materials', 'disposal_recorded'],
  'POST /cash-counts': ['finance', 'cash_counted'],
  'POST /cash-operations/:id/cancel': ['finance', 'cash_operation_voided'],
  'PUT /farm-settings/initial-investment': ['finance', 'initial_investment_changed'],
  // Materials, tara and the registry catalogues.
  'POST /price-overrides': ['materials', 'price_set'],
  'POST /purchases': ['materials', 'purchase_created'],
  'POST /stocktakes': ['materials', 'stocktake_recorded'],
  'POST /imports/opening-stock': ['materials', 'opening_stock_imported'],
  'POST /materials/catalog': ['registry:materials', 'material_created'],
  'PATCH /materials/catalog/:id': ['registry:materials', 'material_updated'],
  'DELETE /materials/catalog/:id': ['registry:materials', 'material_deleted'],
  'POST /products': ['registry:products', 'product_created'],
  'PATCH /products/:id': ['registry:products', 'product_updated'],
  'DELETE /products/:id': ['registry:products', 'product_deleted'],
  'POST /product-categories': ['registry:products', 'product_category_created'],
  'POST /tara-moves/ships': ['materials', 'tara_move_recorded'],
  'POST /tara-moves/sales': ['materials', 'tara_move_recorded'],
  'POST /tara-moves/returns': ['materials', 'tara_move_recorded'],
  'POST /tara-moves/losses': ['materials', 'tara_move_recorded'],
  'POST /tara-moves/transfers': ['materials', 'tara_move_recorded'],
  'POST /tara-moves/counts': ['materials', 'tara_move_recorded'],
  'POST /tara-types': ['materials', 'tara_type_created'],
  'PATCH /tara-types/:id': ['materials', 'tara_type_updated'],
  'DELETE /tara-types/:id': ['materials', 'tara_type_deleted'],
  'POST /task-types': ['registry:task-types', 'task_type_created'],
  'PATCH /task-types/:id': ['registry:task-types', 'task_type_updated'],
  'DELETE /task-types/:id': ['registry:task-types', 'task_type_deleted'],
  'POST /loss-reasons': ['registry:loss-reasons', 'loss_reason_created'],
  'PATCH /loss-reasons/:id': ['registry:loss-reasons', 'loss_reason_updated'],
  'DELETE /loss-reasons/:id': ['registry:loss-reasons', 'loss_reason_deleted'],
  'POST /units': ['registry:units', 'unit_created'],
  'PATCH /units/:id': ['registry:units', 'unit_updated'],
  'DELETE /units/:id': ['registry:units', 'unit_deleted'],
  'POST /varieties': ['registry:varieties', 'variety_created'],
  'PATCH /varieties/:id': ['registry:varieties', 'variety_updated'],
  'DELETE /varieties/:id': ['registry:varieties', 'variety_deleted'],
  'POST /worker-categories': ['registry:worker-categories', 'worker_category_created'],
  'PATCH /worker-categories/:id': ['registry:worker-categories', 'worker_category_updated'],
  // Pending BR-149 (owner Q707 a): the crew's own pay period, a change of the category.
  'PUT /worker-categories/:id/pay-period': [
    'registry:worker-categories',
    'worker_category_updated',
  ],
  'DELETE /worker-categories/:id': ['registry:worker-categories', 'worker_category_deleted'],
  // Irrigation and the lease.
  'POST /irrigation/plans': ['irrigation', 'irrigation_plan_created'],
  'POST /irrigation/plans/:id/end': ['irrigation', 'irrigation_plan_ended'],
  'DELETE /irrigation/plans/:id': ['irrigation', 'irrigation_plan_archived'],
  'POST /irrigation/logs': ['irrigation', 'irrigation_log_created'],
  'POST /irrigation/logs/:id/cancel': ['irrigation', 'irrigation_log_cancelled'],
  'PATCH /parcels/:id/tenure': ['tenure', 'parcel_tenure_updated'],
  // Field work (plan, complete, cancel and the day approval are derived).
  'POST /work-entries/:id/phi-resolution': ['field-work', 'work_entry_phi_resolved'],
  'POST /work-entries/:id/phi-reopen': ['field-work', 'work_entry_phi_reopened'],
  'PUT /work-entries/:id/water': ['field-work', 'work_entry_water_set'],
  'PUT /attendance-days/:day': ['field-work', 'attendance_day_recorded'],
  // Land and lakes (a parcel's create and edit are derived).
  'POST /farms': ['land', 'farm_created'],
  'DELETE /parcels/:id': ['land', 'parcel_deleted'],
  'POST /lakes': ['registry:lakes', 'lake_created'],
  'PATCH /lakes/:id': ['registry:lakes', 'lake_updated'],
  'DELETE /lakes/:id': ['registry:lakes', 'lake_deleted'],
  // Plantings and seasons (a planting's create is derived).
  'PATCH /plantings/:id': ['plantings', 'planting_updated'],
  'DELETE /plantings/:id': ['plantings', 'planting_deleted'],
  'POST /plantings/:id/losses': ['plantings', 'loss_recorded'],
  'POST /plantings/:id/moves': ['plantings', 'trees_moved'],
  'POST /plantings/:id/losses/:lossId/replant': ['plantings', 'planting_created'],
  'DELETE /plantings/:id/losses/:lossId': ['plantings', 'loss_deleted'],
  'POST /plantings/:id/losses/:lossId/fill': ['plantings', 'loss_filled'],
  'PATCH /seasons/:id/parcels/:parcelId': ['plantings', 'parcel_bearing_year_changed'],
  'POST /seasons/:id/close': ['plantings', 'season_closed'],
  'POST /seasons/:id/reopen': ['plantings', 'season_reopened'],
  'POST /seasons/:id/varieties/:varietyId/harvest-done': [
    'plantings',
    'season_harvest_done_marked',
  ],
  'POST /seasons/:id/varieties/:varietyId/harvest-reopen': [
    'plantings',
    'season_harvest_done_cleared',
  ],
  // Parties and employees (their create is derived).
  'PATCH /parties/:id': ['registry:parties', 'party_updated'],
  'DELETE /parties/:id': ['registry:parties', 'party_deleted'],
  'POST /imports/parties': ['registry:parties', 'party_imported'],
  'PATCH /employees/:id': ['registry:employees', 'employee_updated'],
  'DELETE /employees/:id': ['registry:employees', 'employee_deleted'],
  'PUT /employees/:id/cash-permission': ['registry:employees', 'employee_cash_permission_changed'],
  // Agronomy (`AGRONOMY_AUDIT_MODULE`, `AGRONOMY_OPERATION`, agronomy.constant.ts; agro-task.service.ts:87-127).
  'POST /agro-tasks': ['agronomy', 'agro_task_created'],
  'POST /agro-tasks/:id/done': ['agronomy', 'agro_task_done'],
  // Farm settings.
  'PATCH /farm-settings': ['settings:farm', 'farm_settings_updated'],
  'PUT /farm-settings/salary-start': ['settings:farm', 'salary_start_set'],
  'PUT /farm-settings/lock-date': ['settings:farm', 'period_locked'],
  'PUT /farm-settings/lock-date/forward': ['settings:farm', 'period_locked'],
  'PUT /farm-settings/lock-notice': ['settings:farm', 'period_lock_notice_seen'],
  // Users and roles.
  'PUT /roles/:role/permissions': ['registry:users', 'role_permissions_changed'],
  'PUT /custom-roles/:id/permissions': ['registry:users', 'role_permissions_changed'],
  'POST /custom-roles': ['registry:users', 'custom_role_created'],
  'DELETE /custom-roles/:id': ['registry:users', 'custom_role_deleted'],
  'POST /users': ['registry:users', 'user_created'],
  'PATCH /users/:id': ['registry:users', 'user_updated'],
  'POST /users/:id/deactivate': ['registry:users', 'user_deactivated'],
  'POST /users/:id/activate': ['registry:users', 'user_activated'],
  'POST /users/:id/unlock': ['registry:users', 'user_unlocked'],
  'POST /users/:id/reset-password': ['registry:users', 'user_reset_requested'],
  'POST /users/:id/resend-invite': ['registry:users', 'user_invite_resent'],
  'PUT /users/:id/period-lock-delegate': ['registry:users', 'period_lock_delegated'],
  'PUT /users/:id/cash-permission': ['registry:users', 'user_cash_permission_changed'],
};

/** Derived creates whose record keeps no author: the writer is stamped on the new record's id. */
const AUTHORED = new Set([
  'POST /parties',
  'POST /plantings',
  'POST /employees',
  'POST /cash-operations',
]);

/**
 * A delete row lists the record's fields with their old values, read from the answer (the deleted record), as the
 * backend's `FIELDS.map(old: before[field], new: null)` (party.service.ts:26, :208-215, :222; gate LG R2-3).
 */
const DELETED_FIELDS: Record<string, readonly string[]> = {
  'DELETE /parties/:id': [
    'name',
    'type',
    'legalForm',
    'category',
    'phone',
    'address',
    'taxId',
    'note',
    'active',
  ],
};

/**
 * The derived rows of a record a delete takes away (`auditRows` derives them from the records): the backend's journal
 * keeps them, so they are stored before they vanish (gate LG R2-3).
 */
function derivedRowsOf(id: unknown) {
  return typeof id === 'string'
    ? auditRows().filter((row) => row.sourceEntityId === id && !db.auditLog.includes(row))
    : [];
}

/** Request keys that are not a change of the record. */
const NOT_A_CHANGE = new Set(['farmId', 'clientUuid', 'updatedAt', 'reason']);

/** The `METHOD /path` of every write route registered through this module's `http` (test R1-6). */
export const registeredWrites = new Set<string>();

const BASE = `${env.apiBaseUrl}/v1`;
type Record_ = { id?: unknown; farmId?: unknown; docNo?: unknown };
const text = (value: unknown) => (typeof value === 'string' ? value : null);

/** The answer's record(s): `data` an object or a list. */
function recordsOf(answer: unknown): Record_[] {
  const data = (answer as { data?: unknown } | null)?.data;
  if (Array.isArray(data)) return data as Record_[];
  return data !== null && typeof data === 'object' ? [data] : [];
}

/**
 * After a successful write: the row of the route (actor the signed-in user, farm from the answer or the request, the
 * record's id and `docNo`, the request's `reason`). The diff is the request's plain values as new ones: the mock keeps
 * no copy of the record before the write, so an update's old values are not known (the backend's diff has them).
 */
async function journal(
  key: string,
  request: Request,
  sent: Request,
  params: object,
  response: Response,
) {
  const user = accountFromRequest(request);
  if (!user) return;
  const records = recordsOf(
    await response
      .clone()
      .json()
      .catch(() => null),
  );
  if (AUTHORED.has(key)) {
    for (const record of records)
      if (typeof record.id === 'string') db.auditAuthors.set(record.id, user.id);
    return;
  }
  const write = WRITES[key];
  if (!write) return;
  const body = (await sent.json().catch(() => null)) as Record<string, unknown> | null;
  const record = records[0];
  const deleted = DELETED_FIELDS[key];
  logAudit(user, {
    sourceModule: write[0],
    operation: write[1],
    farmId: text(record?.farmId) ?? text(body?.farmId) ?? askedFarmId(request),
    sourceEntityId: text(record?.id) ?? text((params as { id?: unknown }).id),
    docNo: text(record?.docNo),
    reason: text(body?.reason),
    diff: deleted
      ? deleted.map((field) => ({
          field,
          old: (record as Record<string, unknown> | undefined)?.[field] ?? null,
          new: null,
        }))
      : Object.entries(body ?? {})
          .filter(
            ([field, value]) =>
              !NOT_A_CHANGE.has(field) && ['string', 'number', 'boolean'].includes(typeof value),
          )
          .map(([field, value]) => ({ field, old: null, new: value })),
  });
}

type Method = 'post' | 'put' | 'patch' | 'delete';
const journaled = (method: Method) =>
  ((path, resolver, options) => {
    const key =
      typeof path === 'string' ? `${method.toUpperCase()} ${path.replace(BASE, '')}` : null;
    if (key) registeredWrites.add(key);
    return msw[method](
      path,
      async (info) => {
        const sent = info.request.clone();
        const before =
          method === 'delete' ? derivedRowsOf((info.params as { id?: unknown }).id) : [];
        const response = await resolver(info as Parameters<typeof resolver>[0]);
        if (key && response instanceof Response && response.ok) {
          const left = new Set(auditRows().map((row) => row.id));
          db.auditLog.push(...before.filter((row) => !left.has(row.id)));
          await journal(key, info.request, sent, info.params, response);
        }
        return response;
      },
      options,
    );
  }) as typeof msw.post;

/** MSW's `http`, its writes journaled. */
export const http = {
  ...msw,
  post: journaled('post'),
  put: journaled('put'),
  patch: journaled('patch'),
  delete: journaled('delete'),
};
