import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { EMPLOYEES, staffName, WORKER_CATEGORIES, type EmployeeRecord } from '../fieldWork';
import { MACHINES } from '../machinery';
import { STAMP } from '../fixtures';
import { apiError, ok, page } from '../respond';
import {
  guard,
  heldFarmsOf,
  holdsFarm,
  seesMoney,
  toggleOnRequest,
  userFromRequest,
} from '../session';
import { employeeBalance, isOwedSalary } from './finance';
import { nameKey } from '../names';

// Mock of `/v1/employees` (S3 RS1, AN-245 .. AN-249), planned on the «Tövsiyəm» line of owner Q301 .. Q311 and the
// backend vault 3.10-registry.md: rights :50 (Sahib Y D S, Mühasib Y D S³, Menecer Y D; Operator reads the name list
// :49 ²), the full name unique per orchard among live rows :93 (422 `3.10.5-unique`), «deaktiv = işdən ayrılma» :50 and
// `leftOn` only on a switched-off row :158 (owner Q306 b), delete rule B3 (OWNER-QERARLAR.md:482): an open balance
// blocks (422 `3.10.5-balance`), history warns and soft-deletes, nothing linked deletes. One list feeds the registry
// tab and every person picker (the pickers read `active`).
const v1 = `${env.apiBaseUrl}/v1`;
// The Agronomist reads no employee (BR-14; BE rbac-matrix.ts:266 `cells(CATALOGUES, NONE)`).
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'OPERATOR', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

/** openapi `salary` / `dayRate` / `hourRate`: 1 .. 100 000 000 qepik. */
const amount = z.number().int().min(1).max(100_000_000).nullable().optional();
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = z.string().regex(ISO_DAY);
const fields = {
  name: z.string(),
  surname: z.string().nullable().optional(),
  gender: z.enum(['MALE', 'FEMALE']),
  position: z.string().nullable().optional(),
  isDriver: z.boolean(),
  payMode: z.enum(['MONTHLY', 'HOURLY', 'DAILY']),
  salary: amount,
  payday: z.string().nullable().optional(),
  hourRate: amount,
  dayRate: amount,
  hiredOn: day.nullable().optional(),
};
const createSchema = z.object({ clientUuid: z.string(), farmId: z.string(), ...fields });
const updateSchema = z
  .object({
    farmId: z.string().optional(),
    updatedAt: z.string(),
    active: z.boolean().optional(),
    leftOn: day.optional(),
  })
  .extend(z.object(fields).partial().shape);

type Fields = z.infer<z.ZodObject<typeof fields>>;

/**
 * W8-26 (OWNER-QERARLAR-2.md:359; backend docs/backend/w9/cmp-registry.md:59, BW4): the Manager may not change a
 * person's salary or pay day, move them into or out of monthly pay, or write a back-dated hire or leave day (mock
 * reading of «back-dated»: before today; owner Q470 a). A value sent back unchanged is not a change.
 */
function managerSalaryChange(
  current: EmployeeRecord,
  merged: Fields,
  hiredOn: string | null | undefined,
  leftOn: string | undefined,
) {
  const changed = (next: unknown, stored: unknown) => next !== undefined && next !== stored;
  const monthly = merged.payMode === 'MONTHLY';
  if (monthly !== (current.payMode === 'MONTHLY')) return true;
  if (monthly && (changed(merged.salary, current.salary) || changed(merged.payday, current.payday)))
    return true;
  if (changed(hiredOn, current.hiredOn) && hiredOn && hiredOn < todayIso()) return true;
  return leftOn !== undefined && leftOn < todayIso();
}

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const fieldError = (field: string, message: string, rule?: string) =>
  apiError(422, 'VALIDATION', message, { ...(rule ? { rule } : {}), details: { field } });

/**
 * «Ödəniş günləri» (P:16401-16403): a day «5» or a range «1-8», each day 1..31, the end not before the start, at most
 * a week apart; the form checks the same while typing (pure input check), the backend decides.
 */
function paydayError(payday: string) {
  const match = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(payday);
  if (!match) return 'format';
  const from = Number(match[1]);
  const to = match[2] === undefined ? from : Number(match[2]);
  if (from < 1 || from > 31 || to < 1 || to > 31) return 'range';
  if (to < from) return 'order';
  return to - from > 7 ? 'span' : null;
}

/**
 * The pay fields of one person, normalised to their mode; an error answer when a required one is missing. The pay day is
 * optional; the stored one sent back is not checked (BE `checkedPayday`).
 */
function payOf(data: Fields, storedPayday: string | null = null) {
  const refuse = (field: string, message: string) => fieldError(field, message, '3.10.5-pay-mode');
  if (!data.isDriver && data.payMode !== 'MONTHLY') return refuse('payMode', 'Monthly staff');
  if (data.payMode === 'HOURLY') {
    if (!data.hourRate || data.hourRate <= 0) return refuse('hourRate', 'Rate must be > 0');
    return { salary: null, payday: null, hourRate: data.hourRate, dayRate: null, hiredOn: null };
  }
  if (data.payMode === 'DAILY') {
    if (!data.dayRate || data.dayRate <= 0) return refuse('dayRate', 'Rate must be > 0');
    return { salary: null, payday: null, hourRate: null, dayRate: data.dayRate, hiredOn: null };
  }
  if (!data.salary || data.salary <= 0) return refuse('salary', 'Salary must be > 0');
  const payday = data.payday?.trim() || null;
  if (payday !== null && payday !== storedPayday && paydayError(payday)) {
    return fieldError('payday', 'Pay day', '3.10.5-payday');
  }
  return {
    salary: data.salary,
    payday,
    hourRate: null,
    dayRate: null,
    hiredOn: data.hiredOn ?? null,
  };
}

/**
 * A live person of the orchard with the same folded full name (3.10-registry.md:93, «işçidə tam ad»), or a day-labour
 * category with that name (owner Q304 a, AN-247: one name space for the crew pickers; not a vault rule yet).
 */
function clashOf(farmId: string, full: string, exceptId?: string) {
  const key = nameKey(full);
  const person = EMPLOYEES.find(
    (item) =>
      item.farmId === farmId &&
      item.id !== exceptId &&
      isLive(item) &&
      nameKey(staffName(item)) === key,
  );
  if (person) return { id: person.id, name: staffName(person), active: person.active };
  const category = WORKER_CATEGORIES.find(
    (item) => item.farmId === farmId && isLive(item) && nameKey(item.name) === key,
  );
  return category ? { id: category.id, name: category.name, active: category.active } : null;
}
const clashError = (existing: { id: string; name: string; active: boolean }) =>
  apiError(422, 'VALIDATION', 'Employee name exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing },
  });

/** Live work lines naming the person in the crew or as the driver (P:9860, P:9690: «iş qeydi»). */
const workEntriesOf = (id: string) =>
  db.workEntries.filter(
    (entry) =>
      entry.status !== 'CANCELLED' && (entry.staffIds.includes(id) || entry.driverId === id),
  ).length;

/**
 * (mock) Any record that names the person: work lines, attendance, finance records, payments, kassa operations,
 * machines. Such a person is soft-deleted (B3), the records keep the id and the name.
 */
const recordsOf = (id: string) =>
  [
    db.workEntries,
    db.attendanceDays,
    db.financeEvents,
    db.payments,
    db.cashOperations,
    db.purchases,
    MACHINES,
  ].reduce(
    (count, list: readonly unknown[]) =>
      count + list.filter((item) => JSON.stringify(item).includes(`"${id}"`)).length,
    0,
  );
const isUsed = (id: string) => recordsOf(id) > 0;

/**
 * The API row: openapi `EmployeeResponseDTO` (BW8c3), the money keys and `payModeSince` left out for a role without the
 * finance read; the kassa grants as `cashPay` / `cashReceive` (no grant without the Owner's, AN-91 / AN-116).
 */
function view(person: EmployeeRecord, request: Request) {
  const money = seesMoney(request);
  return {
    id: person.id,
    createdAt: person.createdAt ?? STAMP,
    updatedAt: person.updatedAt,
    farmId: person.farmId,
    name: person.name,
    surname: person.surname,
    position: person.position,
    ...(money
      ? {
          salary: person.salary,
          dayRate: person.dayRate,
          hourRate: person.hourRate,
          payModeSince: null,
          balance: employeeBalance(person),
        }
      : {}),
    isDriver: person.isDriver,
    payMode: person.payMode,
    payday: person.payday,
    gender: person.gender,
    active: person.active,
    leftOn: person.leftOn,
    hiredOn: person.hiredOn,
    employmentBreaks: [],
    cashPay: person.canPayOut === true,
    cashReceive: person.canReceive === true,
    workEntryCount: workEntriesOf(person.id),
  };
}

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

const findPerson = (request: Request, id: unknown) =>
  EMPLOYEES.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));

export const employeesHandlers = [
  // The orchard's staff in registry order; no `farmId` = every held orchard («Bütün bağlar», AN-5); the pickers read
  // the same rows (`active`); a deleted person is not listed, records keep the name (`includeDeleted` is 422, Q450 a).
  http.get(`${v1}/employees`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // openapi `active` (true: the rows a form may offer) and `cashDirection` (OUT: who may pay out of the farm's cash,
    // IN: who may take cash in; DD:83), read by the kassa payer lists (BW8j1).
    const query = new URL(request.url).searchParams;
    const active = query.get('active');
    const cash = query.get('cashDirection');
    const rows = farms
      .flatMap((farm) => EMPLOYEES.filter((item) => item.farmId === farm.id))
      .filter((item) => active === null || item.active === (active === 'true'))
      .filter(
        (item) =>
          cash === null || (cash === 'OUT' ? item.canPayOut === true : item.canReceive === true),
      );
    return paged(
      listed(request, rows, staffName).map((person) => view(person, request)),
      request,
    );
  }),

  // «Yeni işçi» (P:16540-16550): stamped with the form's orchard; the pay fields of the mode only.
  http.post(`${v1}/employees`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, ...data } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the employee it created» (openapi).
    const retry = EMPLOYEES.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry, request), 201);
    const name = data.name.trim();
    const surname = data.surname?.trim() || null;
    if (name.length < 2) return fieldError('name', 'Name too short');
    if (data.hiredOn && data.hiredOn > todayIso()) {
      return fieldError('hiredOn', 'The day has not come yet', '3.10.5-hired');
    }
    const pay = payOf(data);
    if (pay instanceof Response) return pay;
    const existing = clashOf(farmId, staffName({ name, surname }));
    if (existing) return clashError(existing);
    const created: EmployeeRecord = {
      id: `emp-${farmId}-${crypto.randomUUID()}`,
      farmId,
      name,
      surname,
      gender: data.gender,
      position: data.isDriver ? null : data.position?.trim() || null,
      isDriver: data.isDriver,
      payMode: data.payMode,
      ...pay,
      leftOn: null,
      active: true,
      // A new person may not move kassa money until the Owner allows it (P:9596, AN-91 / AN-116).
      canPayOut: false,
      canReceive: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    EMPLOYEES.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created, request), 201);
  }),

  // The edit form and the status switch (BE `leftOnOf`, `assertHiredBeforeLeft`): `active: false` of an active person
  // writes the given day or today (after today 422 `3.10.5-left`, before the hire day 422 `3.10.5-hired`), `active: true`
  // clears it; another day of a person already out, or `leftOn` alone, is 422 `3.10.5-left`.
  http.patch(`${v1}/employees/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findPerson(request, params.id);
    // The backend reads the row of the body's orchard (`lockLive(farmId, id)`): another orchard's is not found.
    if (!current || (body.data.farmId !== undefined && body.data.farmId !== current.farmId)) {
      return apiError(404, 'NOT_FOUND', 'Employee not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Employee was changed by someone else');
    }
    const { active, leftOn: askedLeftOn, updatedAt: _stamp, farmId: _farm, ...patch } = body.data;
    const deactivates = active === false && current.active;
    if (askedLeftOn !== undefined && askedLeftOn !== current.leftOn && !deactivates) {
      return fieldError('leftOn', 'Leave day only with a switch-off', '3.10.5-left');
    }
    const merged: Fields = {
      name: patch.name ?? current.name,
      surname: patch.surname === undefined ? current.surname : patch.surname,
      gender: patch.gender ?? current.gender,
      position: patch.position === undefined ? current.position : patch.position,
      isDriver: current.isDriver,
      payMode: patch.payMode ?? current.payMode,
      salary: patch.salary === undefined ? current.salary : patch.salary,
      payday: patch.payday === undefined ? current.payday : patch.payday,
      hourRate: patch.hourRate === undefined ? current.hourRate : patch.hourRate,
      dayRate: patch.dayRate === undefined ? current.dayRate : patch.dayRate,
      hiredOn: patch.hiredOn === undefined ? current.hiredOn : patch.hiredOn,
    };
    if (
      // «Maaşı dəyişə bilər» on the person's farm (W8-26; off for the Menecer by default, Q575 c; group RE5).
      !toggleOnRequest(request, 'registry.SET_SALARY', [current.farmId]) &&
      managerSalaryChange(current, merged, patch.hiredOn, deactivates ? askedLeftOn : undefined)
    ) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Salary fields are the salary roles', {
        rule: '3.10.5-pending-salary',
      });
    }
    const name = merged.name.trim();
    const surname = merged.surname?.trim() || null;
    if (name.length < 2) return fieldError('name', 'Name too short');
    if (patch.hiredOn && patch.hiredOn !== current.hiredOn && patch.hiredOn > todayIso()) {
      return fieldError('hiredOn', 'The day has not come yet', '3.10.5-hired');
    }
    const pay = payOf(merged, current.payday);
    if (pay instanceof Response) return pay;
    const existing = clashOf(current.farmId, staffName({ name, surname }), current.id);
    if (existing) return clashError(existing);
    const nextActive = active ?? current.active;
    let leftOn = current.leftOn;
    if (active === true) leftOn = null;
    if (deactivates) {
      leftOn = askedLeftOn ?? todayIso();
      if (leftOn > todayIso()) return fieldError('leftOn', 'Leave day', '3.10.5-left');
    }
    if (leftOn !== null && pay.hiredOn !== null && leftOn < pay.hiredOn) {
      const moved = pay.hiredOn !== current.hiredOn ? 'hiredOn' : 'leftOn';
      return fieldError(moved, 'Hired after the leaving day', '3.10.5-hired');
    }
    // A deactivated employee keeps no cash grant; reactivated, it starts ungranted (BE employee.service.ts:202-220).
    Object.assign(current, {
      ...(deactivates ? { canPayOut: false, canReceive: false } : {}),
      name,
      surname,
      gender: merged.gender,
      position: current.isDriver ? null : merged.position?.trim() || null,
      payMode: merged.payMode,
      ...pay,
      active: nextActive,
      leftOn,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current, request));
  }),

  // B3: an open balance blocks; a person any record names is soft-deleted, a free one removed; 200 with the row as
  // deleted (openapi). The row of the `?farmId` orchard only (the backend's `findLive(farmId, id)`). The driver block
  // (422 `3.10.5-driver`, BE employee.service.ts:385-391) is not modelled here (test-stubbed).
  http.delete(`${v1}/employees/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS, { toggle: 'registry.DELETE' });
    if (denied) return denied;
    const current = findPerson(request, params.id);
    const farmId = new URL(request.url).searchParams.get('farmId');
    if (!current || current.farmId !== farmId) {
      return apiError(404, 'NOT_FOUND', 'Employee not found');
    }
    const balance = employeeBalance(current);
    if (balance !== 0) {
      return apiError(422, 'VALIDATION', 'Open balance', {
        rule: '3.10.5-balance',
        details: { balance },
      });
    }
    // A role without the salary cell deletes no employee still owed a month (bx1-c:84, BE employee.service.ts delete,
    // 1a5a53e9; not in openapi on this route, BR-106); the salary toggle stands for the cell as on the PATCH above.
    if (
      !toggleOnRequest(request, 'registry.SET_SALARY', [current.farmId]) &&
      isOwedSalary(current)
    ) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'The employee is owed salary months', {
        rule: '3.10.5-pending-salary',
      });
    }
    const answer = view(current, request);
    if (isUsed(current.id)) softDelete(current);
    else EMPLOYEES.splice(EMPLOYEES.indexOf(current), 1);
    return ok(answer);
  }),

  // «Kassa icazəsi» (openapi `PUT /v1/employees/{id}/cash-permission`, BE employee.service.ts:331-345): the Owner only
  // (`CASH_PERMISSIONS` UPDATE, others 403 FORBIDDEN_SCOPE); both flags at once on the row of the body's orchard
  // (another's 404); a deactivated person 422 `3.10.5-inactive`; answers the employee row.
  http.put(`${v1}/employees/:id/cash-permission`, async ({ request, params }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER') return apiError(403, 'FORBIDDEN_SCOPE', 'The owner grants cash');
    const body = z
      .object({ farmId: z.string(), pay: z.boolean(), receive: z.boolean() })
      .safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findPerson(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Employee not found');
    }
    if (!current.active) {
      return apiError(422, 'VALIDATION', 'A deactivated employee is granted nothing', {
        rule: '3.10.5-inactive',
        details: { field: 'id' },
      });
    }
    // The same grants again change nothing (no new `updatedAt`).
    if (
      (current.canPayOut === true) !== body.data.pay ||
      (current.canReceive === true) !== body.data.receive
    ) {
      Object.assign(current, {
        canPayOut: body.data.pay,
        canReceive: body.data.receive,
        updatedAt: nextStamp(current.updatedAt),
      });
    }
    return ok(view(current, request));
  }),

  http.get(`${v1}/employees/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS, { toggle: 'registry.DELETE' });
    if (denied) return denied;
    const current = findPerson(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Employee not found');
    const balance = employeeBalance(current);
    return ok({
      // Every record kind that names the person, one number (owner Q350 b, B3; BG1b G-1; BR-25).
      linkedCount: recordsOf(current.id),
      ...(balance === 0 ? { balance: null } : { blocked: true, balance }),
    });
  }),
];
