import { canSee, isSystemRole } from '@/features/auth';
import type { ApiSchemas } from '@/shared/api';
import type { ModuleId } from '@/shared/config/routes';
import { db } from './db';
import { EMPLOYEES } from './fieldWork';
import { STAMP, USERS, type MockUser } from './fixtures';
import { accessOn } from './roles';
import { ACCOUNTS } from './users';

// The organisation journal of the mock backend (`GET /v1/audit`, group LG; spec docs/inventory/drafts/lg1-audit-shell.md
// «MSW mock»). The business rows are derived from the mock's own records on every read (a record gone, its row gone);
// sign-ins and refused reads are append-only in `db.auditLog`, as the backend writes them (lg0-backend :2, :24).

export type AuditRow = ApiSchemas['AuditEntryResponseDTO'];
/** A stored or derived row with its organisation (the backend's `org_id`, never sent). */
export type OrgAuditRow = AuditRow & { orgId: string };

type Actor = Pick<AuditRow, 'actorKind' | 'actorId' | 'actorName' | 'actorRole'>;

const SYSTEM: Actor = { actorKind: 'SYSTEM', actorId: null, actorName: null, actorRole: null };

/** A demo account as a row's actor, its role stamped (a role the Sahib created is null). */
export const actorOf = (user: MockUser): Actor => ({
  actorKind: 'USER',
  actorId: user.id,
  actorName: user.name,
  actorRole: isSystemRole(user.role) ? user.role : null,
});

/** A seed record names its author by name or not at all: then the demo organisation's Sahib wrote it. */
function actorNamed(name: string | null | undefined, farmId: string): Actor {
  const user =
    USERS.find((item) => item.name === name) ??
    USERS.find((item) => item.role === 'OWNER' && orgOfFarm(farmId) === ACCOUNTS[item.id]?.orgId);
  return user ? actorOf(user) : SYSTEM;
}

/** The writer stamped on a record made in this session (`journal.ts` `AUTHORED`), else as `actorNamed` (gate LG G-4). */
function writerOf(entityId: string, farmId: string): Actor {
  const user = USERS.find((item) => item.id === db.auditAuthors.get(entityId));
  return user ? actorOf(user) : actorNamed(null, farmId);
}

/** The organisation a farm belongs to: the organisation of an account that holds it. */
function orgOfFarm(farmId: string) {
  const holder = USERS.find((user) => user.farms.some((farm) => farm.id === farmId));
  return (holder && ACCOUNTS[holder.id]?.orgId) ?? 'org-main';
}

/** Appends a sign-in or a refusal row (the backend's writer; newest first is the read's order). */
export function logAudit(
  user: MockUser,
  row: Pick<AuditRow, 'sourceModule' | 'operation' | 'diff'> &
    Partial<
      Pick<AuditRow, 'farmId' | 'errorCode' | 'rule' | 'sourceEntityId' | 'docNo' | 'reason'>
    >,
) {
  db.auditLog.push({
    id: crypto.randomUUID(),
    occurredAt: new Date().toISOString(),
    ...actorOf(user),
    farmId: null,
    sourceEntityId: null,
    reason: null,
    docNo: null,
    errorCode: null,
    rule: null,
    names: {},
    namesApproximate: false,
    orgId: ACCOUNTS[user.id]?.orgId ?? 'org-main',
    ...row,
  });
}

/** A row about a farm record. */
function recordRow(
  farmId: string,
  at: string,
  actor: Actor,
  module: string,
  operation: string,
  entityId: string,
  diff: AuditRow['diff'],
  extra: Partial<Pick<AuditRow, 'docNo' | 'reason'>> = {},
): OrgAuditRow {
  return {
    id: `${module}:${operation}:${entityId}`,
    occurredAt: at,
    ...actor,
    farmId,
    sourceModule: module,
    sourceEntityId: entityId,
    operation,
    diff,
    reason: extra.reason ?? null,
    docNo: extra.docNo ?? null,
    errorCode: null,
    rule: null,
    names: {},
    namesApproximate: false,
    orgId: orgOfFarm(farmId),
  };
}

const added = (field: string, value: unknown) => ({ field, old: null, new: value });
const farmOfParcel = (parcelId: string) =>
  db.parcels.find((parcel) => parcel.id === parcelId)?.farmId ?? null;

/** Every row of every organisation (codes as the backend's `*_OPERATION` constants). */
export function auditRows(): OrgAuditRow[] {
  const land = db.parcels.flatMap((parcel) =>
    (db.parcelHistory.get(parcel.id) ?? []).map((item) => ({
      ...recordRow(
        parcel.farmId,
        item.at,
        actorNamed(item.actorName, parcel.farmId),
        'land',
        item.action === 'CREATED' ? 'parcel_created' : 'parcel_updated',
        parcel.id,
        [
          item.action === 'CREATED'
            ? added('rowSpacingCm', parcel.rowSpacingCm)
            : added('note', item.note ?? null),
        ],
      ),
      id: `land:${item.id}`,
    })),
  );
  const plantings = db.plantings.flatMap((planting) => {
    const farmId = farmOfParcel(planting.parcelId);
    return farmId === null
      ? []
      : [
          recordRow(
            farmId,
            planting.createdAt,
            writerOf(planting.id, farmId),
            'plantings',
            'planting_created',
            planting.id,
            [added('varietyId', planting.varietyId), added('plantDate', planting.plantDate)],
          ),
        ];
  });
  const work = db.workEntries.flatMap((line) => {
    const planned = recordRow(
      line.farmId,
      line.createdAt,
      actorNamed(line.createdBy?.name, line.farmId),
      'field-work',
      'work_entry_planned',
      line.id,
      [added('taskTypeId', line.taskTypeId), added('businessDate', line.businessDate)],
      { docNo: line.docNo },
    );
    const done =
      (line.status === 'COMPLETED' || line.status === 'PARTIAL') && line.completedBy
        ? [
            recordRow(
              line.farmId,
              line.completedBy.at,
              actorNamed(line.completedBy.name, line.farmId),
              'field-work',
              'work_entry_completed',
              line.id,
              [{ field: 'status', old: 'PENDING', new: line.status }],
              { docNo: line.docNo },
            ),
          ]
        : [];
    // The mock keeps no cancel stamp: the row takes the line's own.
    const cancelled =
      line.status === 'CANCELLED'
        ? [
            recordRow(
              line.farmId,
              line.createdAt,
              actorNamed(line.createdBy?.name, line.farmId),
              'field-work',
              'work_entry_cancelled',
              line.id,
              [{ field: 'status', old: 'PENDING', new: 'CANCELLED' }],
              { docNo: line.docNo, reason: line.cancelReason },
            ),
          ]
        : [];
    return [planned, ...done, ...cancelled];
  });
  // An approved attendance day (`attendance_day_approved`, FIELD_WORK_OPERATION): the journal's green badge (P:10181).
  const attendance = db.attendanceDays.flatMap((day) =>
    day.status === 'CONFIRMED' && day.approvedAt
      ? [
          recordRow(
            day.farmId,
            day.approvedAt,
            actorNamed(day.approvedByName, day.farmId),
            'field-work',
            'attendance_day_approved',
            day.id,
            [{ field: 'status', old: 'PENDING', new: 'CONFIRMED' }],
          ),
        ]
      : [],
  );
  const finance = db.financeEvents.flatMap((event) => {
    const author = USERS.find((user) => user.id === event.createdById);
    const actor = author ? actorOf(author) : actorNamed(null, event.farmId);
    const recorded = recordRow(
      event.farmId,
      event.createdAt,
      actor,
      'finance',
      'fin_event_recorded',
      event.id,
      [added('kind', event.kind), added('amount', event.amount)],
      { docNo: event.docNo },
    );
    return event.status === 'VOID'
      ? [
          recorded,
          recordRow(
            event.farmId,
            event.updatedAt ?? event.createdAt,
            actor,
            'finance',
            'fin_event_voided',
            event.id,
            [{ field: 'status', old: 'CONFIRMED', new: 'VOID' }],
            { docNo: event.docNo, reason: event.voidReason },
          ),
        ]
      : [recorded];
  });
  // The opening of a kassa is the seed's own balancing write: the one automatic (SYSTEM) row.
  const cash = db.cashOperations.map((operation) =>
    recordRow(
      operation.farmId,
      operation.createdAt,
      operation.op === 'OPENING' ? SYSTEM : writerOf(operation.id, operation.farmId),
      'finance',
      'cash_operation_recorded',
      operation.id,
      [added('op', operation.op), added('amount', operation.amount)],
      { docNo: operation.docNo },
    ),
  );
  const parties = db.parties.map((party) =>
    recordRow(
      party.farmId,
      party.createdAt,
      writerOf(party.id, party.farmId),
      'registry:parties',
      'party_created',
      party.id,
      [added('type', party.type), added('name', party.name)],
    ),
  );
  const employees = EMPLOYEES.map((person) =>
    recordRow(
      person.farmId,
      person.createdAt ?? STAMP,
      writerOf(person.id, person.farmId),
      'registry:employees',
      'employee_created',
      person.id,
      [added('name', person.name), added('surname', person.surname)],
    ),
  );
  return [
    ...db.auditLog,
    ...land,
    ...plantings,
    ...work,
    ...attendance,
    ...finance,
    ...cash,
    ...parties,
    ...employees,
  ];
}

/**
 * The app module whose read a row's `source_module` needs (backend `AUDIT_SOURCE_SUBJECTS`, audit-reader.helper.ts:22-49;
 * refusal rows store the route's subject); null = the owner's alone (sign-ins, the platform, the users tab, unknown).
 */
const READ_MODULE: Record<string, ModuleId> = {
  land: 'orchards',
  tenure: 'orchards',
  plantings: 'plantings',
  'field-work': 'fieldWork',
  finance: 'finance',
  materials: 'materials',
  agronomy: 'agronomy',
  irrigation: 'irrigation',
  machinery: 'machinery',
  fuel: 'machinery',
  'registry:parties': 'registry',
  'registry:employees': 'registry',
  dashboard: 'dashboard',
  alerts: 'alerts',
  audit: 'audit',
};

/**
 * Codes read with several cells or with none (audit-reader.helper.ts:30-31, gate LG R2-2): an export row needs every
 * cell of the exports it may be (attendance days and land); the farm settings are read by every role
 * (`SettingsSubject.FARM_SETTINGS`, grant-rules.ts:59, :72).
 */
const READ_MODULES: Record<string, readonly ModuleId[]> = {
  report: ['fieldWork', 'orchards'],
  'settings:farm': [],
};

/** The backend subject of an app module, stored on a refused read's row. */
export const SUBJECT_CODE: Record<ModuleId, string> = {
  dashboard: 'dashboard',
  orchards: 'land',
  plantings: 'plantings',
  fieldWork: 'field-work',
  materials: 'materials',
  finance: 'finance',
  agronomy: 'agronomy',
  irrigation: 'irrigation',
  machinery: 'machinery',
  registry: 'registry:parties',
  alerts: 'alerts',
  audit: 'audit',
};

/**
 * The rows a reader may see (audit-reader.helper.ts:14-69, repo :28-51): its own organisation; the Sahib every row of
 * its farms and the organisation rows; any other reader the rows of its farms whose module it reads there, no
 * organisation row unless it reads every farm, never a sign-in, platform or users-tab row.
 */
export function readableBy(user: MockUser) {
  const orgId = ACCOUNTS[user.id]?.orgId;
  const farmIds = user.farms.map((farm) => farm.id);
  const isOwner = user.role === 'OWNER';
  const allFarms = user.farmIds.length === 0;
  return (row: OrgAuditRow) => {
    if (row.orgId !== orgId) return false;
    if (row.farmId !== null && !farmIds.includes(row.farmId)) return false;
    if (isOwner) return true;
    // Every registry catalogue but the users tab is read with Reyestr (backend `registry:*` subjects, G-4 writes).
    const module =
      READ_MODULE[row.sourceModule] ??
      (row.sourceModule.startsWith('registry:') && row.sourceModule !== 'registry:users'
        ? 'registry'
        : undefined);
    const modules = READ_MODULES[row.sourceModule] ?? (module ? [module] : null);
    if (!modules) return false;
    const reads = (farmId: string) =>
      modules.every((item) => canSee([accessOn(user, farmId)], item));
    if (row.farmId === null) return allFarms && farmIds.some(reads);
    return reads(row.farmId);
  };
}
