import { http } from '../journal';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { nameKey } from '@/shared/lib/nameKeys';
import { logAudit } from '../audit';
import { db } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { event } from '../finance';
import { MACHINES } from '../machinery';
import {
  externalDebts,
  leftOf,
  proportionalValue,
  takenOf,
  tankFigures,
  writeMove,
  type FuelMoveRecord,
  type FuelTankRecord,
} from '../fuel';
import { apiError, noCashGrant, ok, paged } from '../respond';
import { accountFromRequest, askedFarmId, guard, holdsFarm, seesMoney } from '../session';
import { cashUsersOf } from '../users';
import { isLocked, kassaOf, locked } from './finance';

// «Yanacaq» of the mock backend, as backend `src/modules/machinery/` answers it: the TX6 reads `GET /v1/fuel-tanks`
// (fuel-tank.controller.ts:31-32), `GET /v1/fuel-moves` and `/{id}` (fuel-move.controller.ts:42-57), `GET
// /v1/fuel/external-debts` (fuel-debt.controller.ts:24-25); the TX7 writes: the tank create / edit / delete
// (fuel-tank.service.ts) and the purchase (fuel-purchase.service.ts) with their journal rows written here as the backend
// writes them (not the journal's request-body WRITES table, like the machine writes). `/fuel-tanks/options` stays in
// ./fieldWork (its pickers). TX8: the issue, the count (with the mock-only preview, AN-376) and the return.

const v1 = `${env.apiBaseUrl}/v1`;
/** MACHINERY READ (rbac-matrix.ts:145-383): the Agronomist and the Operator 403. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** MACHINERY CREATE / UPDATE; VOID (the tank delete) is the Owner's. */
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
/** MACHINERY_LIMIT (machinery.constant.ts): a name 1..120, a reason 3..200. */
const NAME_MAX = 120;
const REASON_MIN = 3;
const REASON_MAX = 200;
const KINDS = ['PURCHASE', 'ISSUE', 'COUNT', 'RETURN'];

/** `@FarmScoped(query)`: the role's read, then the asked farm one of the caller's. */
async function farmOf(request: Request) {
  const denied = await guard(request, READERS);
  if (denied) return { denied };
  const farmId = askedFarmId(request);
  if (!farmId || !holdsFarm(request, farmId))
    return { denied: apiError(403, 'FORBIDDEN_SCOPE', 'You have no access to this farm') };
  return { farmId };
}

const refusal = (field: string, constraint: string) =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: [{ field, constraints: [constraint] }],
  });

/** `IsISO8601({ strict: true })` of a day: a real calendar day. */
const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

/** `FuelMoveListQueryDTO` (fuel-move-list-query.dto.ts): the enum and the two days, worded as the pipe words them. */
function queryRefusal(params: URLSearchParams) {
  const kind = params.get('kind');
  if (kind !== null && !KINDS.includes(kind))
    return refusal('kind', `kind must be one of the following values: ${KINDS.join(', ')}`);
  for (const field of ['from', 'to']) {
    const value = params.get(field);
    if (value !== null && !isDay(value))
      return refusal(field, `${field} must be a valid ISO 8601 date string`);
  }
  return null;
}

/** The keys `FuelMoveConverter.toDTO` leaves out for a caller without the farm's «Pul görmək». */
const MOVE_MONEY: readonly string[] = [
  'unitPrice',
  'amount',
  'payMethod',
  'dueDate',
  'assignedById',
  'paidById',
  'paidByUser',
  'batchCost',
  'takenValue',
];

/** `FuelMoveResponseDTO` (fuel-move.converter.ts `toDTO`): what a write answers, without the writer's name. */
function moveSaved(move: FuelMoveRecord, request: Request) {
  const { createdByName: _name, ...row } = { ...move, ...takenOf(db, move.id) };
  if (seesMoney(request)) return row;
  return Object.fromEntries(Object.entries(row).filter(([key]) => !MOVE_MONEY.includes(key)));
}

/** `FuelMoveListItemResponseDTO` (`toListItem`): the row with its writer's name, null with none stored. */
const moveItem = (move: FuelMoveRecord, request: Request) => ({
  ...moveSaved(move, request),
  createdByName: move.createdByName || null,
});

/** A write or a draft that moves the cash box, of a caller without «Pul görmək» (`notAllowed`, §56.17). */
const cashRefusal = (request: Request, body: Body) =>
  isPaid(body) && !seesMoney(request)
    ? apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action')
    : null;

type Body = Record<string, unknown>;

/** MACHINERY write right, then the body's farm one of the caller's (`@FarmScoped(body)`). */
async function writerRefusal(request: Request, farmId: unknown, roles = WRITERS) {
  const denied = await guard(request, roles, typeof farmId === 'string' ? { farmId } : {});
  if (denied) return denied;
  return typeof farmId === 'string' && holdsFarm(request, farmId)
    ? null
    : apiError(403, 'FORBIDDEN_SCOPE', 'You have no access to this farm');
}

/** `forbidNonWhitelisted` (app.module.ts): an unknown key of the DTO is a 422. */
function extraKey(body: Body | URLSearchParams, allowed: readonly string[]) {
  const keys = body instanceof URLSearchParams ? [...body.keys()] : Object.keys(body);
  const extra = keys.find((key) => !allowed.includes(key));
  return extra ? refusal(extra, `property ${extra} should not exist`) : null;
}

const isInt = (value: unknown, min: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= 1e12;

/** The tank DTOs' name and litres (create / update-fuel-tank-request.dto.ts): name trimmed 1..120, capacity ≥ 1, min ≥ 0. */
function tankRefusal(body: Body, nullable: boolean) {
  if ('name' in body) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name === '' || Array.from(name).length > NAME_MAX)
      return refusal('name', 'name should not be empty');
  }
  for (const [field, min] of [
    ['capacityMilli', 1],
    ['minMilli', 0],
  ] as const) {
    const value = body[field];
    if (value === undefined || (nullable && value === null)) continue;
    if (!isInt(value, min)) return refusal(field, `${field} must not be less than ${String(min)}`);
  }
  return null;
}

/** One live name a farm (`UQ_fuel_tanks_org_id_farm_id_name`, by the catalogue key) → 422 3.10.5-unique. */
const nameTaken = (farmId: string, name: string, id?: string) =>
  db.fuelTanks.some(
    (tank) =>
      tank.farmId === farmId &&
      !tank.deletedAt &&
      tank.id !== id &&
      nameKey(tank.name) === nameKey(name),
  )
    ? apiError(422, 'VALIDATION', 'This farm already has a live tank with this name', {
        rule: '3.10.5-unique',
        details: { field: 'name' },
      })
    : null;

const TANK_FIELDS = ['name', 'capacityMilli', 'minMilli'] as const;

/** `FuelTankResponseDTO`: the tank as stored. */
const tankItem = ({ deletedAt: _deleted, ...tank }: FuelTankRecord) => tank;

/** The journal row of a write, its actor the signed-in writer (the guard has passed). */
function audit(request: Request, row: Parameters<typeof logAudit>[1]) {
  const user = accountFromRequest(request);
  if (user) logAudit(user, row);
}

/** A retry key's record (3.0.5): sending it again returns what it created. */
const replays = new Map<string, string>();

/** `CreateFuelPurchaseRequestDTO` (create-fuel-purchase-request.dto.ts:12-72). */
const PURCHASE_KEYS = [
  'clientUuid',
  'farmId',
  'tankId',
  'businessDate',
  'litresMilli',
  'unitPrice',
  'retro',
  'payMethod',
  'partyId',
  'dueDate',
  'assignedById',
  'paidById',
] as const;
const PAY_METHODS = ['CASH', 'BANK_TRANSFER', 'CREDIT'];

const shapeRefusal = (rule: string, message: string, field?: string) =>
  apiError(422, 'VALIDATION', message, { rule, ...(field ? { details: { field } } : {}) });

/** `assertPurchaseShape` (purchase-shape.helper.ts:15-52), the same rule ids as the MA- purchase. */
function purchaseShape(body: Body, today: string) {
  if (String(body.businessDate) > today)
    return shapeRefusal(
      '3.0.9-3',
      `The purchase date ${String(body.businessDate)} is in the future`,
    );
  if (body.retro === true) return null;
  if (body.unitPrice === undefined || body.payMethod === undefined)
    return shapeRefusal(
      'R-04',
      'A purchase that is not an old record has a price and a payment method',
    );
  if (body.assignedById === undefined)
    return shapeRefusal('R-26', 'A purchase names who ordered it', 'assignedById');
  if (body.payMethod === 'CREDIT') {
    if (body.partyId === undefined)
      return shapeRefusal('R-04', 'A credit purchase names its supplier', 'partyId');
    if (body.paidById !== undefined)
      return shapeRefusal('R-26', 'Nobody pays a credit purchase yet', 'paidById');
    return null;
  }
  if (body.paidById === undefined)
    return shapeRefusal('R-26', 'Money that leaves the cash names who paid it', 'paidById');
  return null;
}

/** The DTO's own checks (class-validator): ids, the day, the litres and the price, the method. */
function purchaseDtoRefusal(body: Body) {
  if (typeof body.clientUuid !== 'string')
    return refusal('clientUuid', 'clientUuid must be a UUID');
  if (typeof body.tankId !== 'string') return refusal('tankId', 'tankId must be a UUID');
  if (typeof body.businessDate !== 'string' || !isDay(body.businessDate))
    return refusal('businessDate', 'businessDate must be a valid ISO 8601 date string');
  if (!isInt(body.litresMilli, 1))
    return refusal('litresMilli', 'litresMilli must not be less than 1');
  if (body.unitPrice !== undefined && !isInt(body.unitPrice, 1))
    return refusal('unitPrice', 'unitPrice must not be less than 1');
  if (
    body.payMethod !== undefined &&
    !(typeof body.payMethod === 'string' && PAY_METHODS.includes(body.payMethod))
  )
    return refusal(
      'payMethod',
      `payMethod must be one of the following values: ${PAY_METHODS.join(', ')}`,
    );
  return null;
}

/**
 * R-26 / R-53 and the supplier (fuel-purchase.service.ts `assertPeople`): the orderer a live, active employee of the farm;
 * the payer an employee with the cash grant (else 403 R-53) or a system user of the farm's cash list; the supplier a
 * live, active SUPPLIER of the farm.
 */
function peopleRefusal(request: Request, body: Body, farmId: string) {
  const employee = (id: unknown) =>
    EMPLOYEES.find((item) => item.id === id && item.farmId === farmId && item.active);
  const unusable = (field: string) =>
    apiError(422, 'VALIDATION', `${field} must name a live, active record of this farm`, {
      rule: '3.10.5-fk',
      details: { field },
    });
  if (body.assignedById !== undefined && !employee(body.assignedById))
    return unusable('assignedById');
  if (body.paidById !== undefined) {
    const payer = employee(body.paidById);
    if (payer && !payer.canPayOut) return noCashGrant('paidById', payer.id, 'OUT');
    const caller = accountFromRequest(request)?.id ?? '';
    if (!payer && !cashUsersOf(caller, farmId, 'OUT').some((user) => user.id === body.paidById))
      return unusable('paidById');
  }
  if (
    body.partyId !== undefined &&
    !db.parties.some(
      (party) =>
        party.id === body.partyId &&
        party.farmId === farmId &&
        party.active &&
        party.type === 'SUPPLIER',
    )
  )
    return apiError(422, 'VALIDATION', 'partyId must name a live, active supplier of this farm', {
      rule: '3.10.5-fk',
      details: { field: 'partyId' },
    });
  return null;
}

/** F-11: the tank's latest count day; nothing is written before it (fuel-ledger.service.ts:66-71). */
const lastCountDay = (tankId: string) =>
  db.fuelMoves
    .filter(
      (move) => move.tankId === tankId && move.kind === 'COUNT' && move.status === 'CONFIRMED',
    )
    .map((move) => move.businessDate)
    .sort()
    .at(-1) ?? null;

/** Cash and transfer leave the farm's box now; a credit or an old record does not (fuel-purchase.service.ts:96). */
const isPaid = (body: Body) => body.retro !== true && body.payMethod !== 'CREDIT';

export const fuelHandlers = [
  // `GET /v1/fuel-tanks?farmId`: live tanks by the catalogue name key, then id (fuel-tank.repo.ts:37), each with its
  // figures and its oldest open batches; the value and the prices only with «Pul görmək».
  http.get(`${v1}/fuel-tanks`, async ({ request }) => {
    const { denied, farmId } = await farmOf(request);
    if (denied) return denied;
    return paged(
      db.fuelTanks
        .filter((tank) => tank.farmId === farmId && !tank.deletedAt)
        .sort((a, b) => nameKey(a.name).localeCompare(nameKey(b.name)) || a.id.localeCompare(b.id))
        .map((tank) => {
          const { deletedAt: _deleted, ...dto } = tank;
          const { leftValue, batches, ...figures } = tankFigures(db, tank);
          const money = seesMoney(request);
          return {
            ...dto,
            ...figures,
            ...(money ? { leftValue } : {}),
            batches: batches.map(({ unitPrice, ...batch }) => ({
              ...batch,
              ...(money ? { unitPrice } : {}),
            })),
          };
        }),
      request,
    );
  }),

  // `GET /v1/fuel-moves?farmId&tankId&kind&machineId&partyId&from&to`: newest business day, then newest written first
  // (fuel-move.repo.ts:235); a void purchase stays listed.
  http.get(`${v1}/fuel-moves`, async ({ request }) => {
    const { denied, farmId } = await farmOf(request);
    if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const refused = queryRefusal(params);
    if (refused) return refused;
    const is = (field: 'tankId' | 'kind' | 'machineId' | 'partyId', move: FuelMoveRecord) =>
      params.get(field) === null || move[field] === params.get(field);
    const from = params.get('from');
    const to = params.get('to');
    return paged(
      db.fuelMoves
        .filter(
          (move) =>
            move.farmId === farmId &&
            is('tankId', move) &&
            is('kind', move) &&
            is('machineId', move) &&
            is('partyId', move) &&
            (!from || move.businessDate >= from) &&
            (!to || move.businessDate <= to),
        )
        .sort(
          (a, b) =>
            b.businessDate.localeCompare(a.businessDate) ||
            b.createdAt.localeCompare(a.createdAt) ||
            b.id.localeCompare(a.id),
        )
        .map((move) => moveItem(move, request)),
      request,
    );
  }),

  // `GET /v1/fuel-moves/{id}?farmId`: the movement with its split over the batches, oldest batch first.
  http.get(`${v1}/fuel-moves/:id`, async ({ request, params }) => {
    const { denied, farmId } = await farmOf(request);
    if (denied) return denied;
    const move = db.fuelMoves.find((item) => item.id === params.id && item.farmId === farmId);
    if (!move) return apiError(404, 'NOT_FOUND', 'Fuel movement not found');
    const order = (id: string) => db.fuelMoves.findIndex((item) => item.id === id);
    return ok({
      ...moveItem(move, request),
      takes: db.fuelTakes
        .filter((take) => take.moveId === move.id)
        .sort((a, b) => order(a.batchMoveId) - order(b.batchMoveId))
        .map((take) => ({
          batchMoveId: take.batchMoveId,
          batchDocNo: db.fuelMoves[order(take.batchMoveId)]?.docNo ?? '',
          litresMilli: take.litresMilli,
          ...(seesMoney(request) ? { value: take.value } : {}),
        })),
    });
  }),

  // `GET /v1/fuel/external-debts?farmId`: each party of the farm that owes litres, by name.
  http.get(`${v1}/fuel/external-debts`, async ({ request }) => {
    const { denied, farmId } = await farmOf(request);
    if (denied) return denied;
    return paged(
      externalDebts(db, farmId)
        .map((debt) => ({
          partyId: debt.partyId,
          partyName: db.parties.find((party) => party.id === debt.partyId)?.name ?? '',
          openMilli: debt.openMilli,
          ...(seesMoney(request) ? { openValue: debt.openValue } : {}),
        }))
        .sort((a, b) => nameKey(a.partyName).localeCompare(nameKey(b.partyName))),
      request,
    );
  }),

  // `POST /v1/fuel-tanks` (fuel-tank.controller.ts:59-60, MACHINERY CREATE): a retried key answers its tank.
  http.post(`${v1}/fuel-tanks`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const farmId = String(body.farmId);
    const earlier = db.fuelTanks.find((tank) => tank.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(tankItem(earlier), 201);
    const refused =
      extraKey(body, ['clientUuid', 'farmId', 'name', 'capacityMilli', 'minMilli']) ??
      (typeof body.clientUuid === 'string'
        ? null
        : refusal('clientUuid', 'clientUuid must be a UUID')) ??
      tankRefusal({ name: body.name, ...body }, false);
    if (refused) return refused;
    const name = String(body.name).trim();
    const clash = nameTaken(farmId, name);
    if (clash) return clash;
    const at = new Date().toISOString();
    const tank: FuelTankRecord = {
      id: `tk-${crypto.randomUUID()}`,
      farmId,
      name,
      capacityMilli: (body.capacityMilli as number | undefined) ?? null,
      minMilli: (body.minMilli as number | undefined) ?? null,
      createdAt: at,
      updatedAt: at,
      deletedAt: null,
    };
    db.fuelTanks.push(tank);
    replays.set(String(body.clientUuid), tank.id);
    audit(request, {
      sourceModule: 'machinery',
      operation: 'fuel_tank_created',
      farmId,
      sourceEntityId: tank.id,
      diff: TANK_FIELDS.map((field) => ({ field, old: null, new: tank[field] })),
    });
    return ok(tankItem(tank), 201);
  }),

  // `PATCH /v1/fuel-tanks/{id}` (:72-73, MACHINERY UPDATE): the sent keys, `null` clears; stale `updatedAt` 409.
  http.patch(`${v1}/fuel-tanks/:id`, async ({ request, params }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const refused =
      extraKey(body, ['farmId', 'updatedAt', 'name', 'capacityMilli', 'minMilli']) ??
      (typeof body.updatedAt === 'string' && !Number.isNaN(Date.parse(body.updatedAt))
        ? null
        : refusal('updatedAt', 'updatedAt must be a Date instance')) ??
      tankRefusal(body, true);
    if (refused) return refused;
    const tank = db.fuelTanks.find(
      (item) => item.id === params.id && item.farmId === body.farmId && !item.deletedAt,
    );
    if (!tank) return apiError(404, 'NOT_FOUND', 'Fuel tank not found');
    if (Date.parse(String(body.updatedAt)) !== Date.parse(tank.updatedAt))
      return apiError(409, 'STALE_UPDATE', 'The tank was changed after you read it', {
        rule: '3.0.4',
      });
    const name = typeof body.name === 'string' ? body.name.trim() : undefined;
    const clash = name === undefined ? null : nameTaken(tank.farmId, name, tank.id);
    if (clash) return clash;
    const before = { ...tank };
    Object.assign(tank, {
      ...(name === undefined ? {} : { name }),
      ...('capacityMilli' in body ? { capacityMilli: body.capacityMilli } : {}),
      ...('minMilli' in body ? { minMilli: body.minMilli } : {}),
      updatedAt: new Date().toISOString(),
    });
    audit(request, {
      sourceModule: 'machinery',
      operation: 'fuel_tank_updated',
      farmId: tank.farmId,
      sourceEntityId: tank.id,
      diff: TANK_FIELDS.filter((field) => before[field] !== tank[field]).map((field) => ({
        field,
        old: before[field],
        new: tank[field],
      })),
    });
    return ok(tankItem(tank));
  }),

  // `DELETE /v1/fuel-tanks/{id}?farmId&reason` (:90-91, MACHINERY VOID = the Owner): soft; a tank with any movement stays.
  http.delete(`${v1}/fuel-tanks/:id`, async ({ request, params }) => {
    const query = new URL(request.url).searchParams;
    const farmId = query.get('farmId');
    const denied = await writerRefusal(request, farmId, ['OWNER']);
    if (denied) return denied;
    const reason = (query.get('reason') ?? '').trim();
    const refused =
      extraKey(query, ['farmId', 'reason']) ??
      (Array.from(reason).length < REASON_MIN || Array.from(reason).length > REASON_MAX
        ? refusal(
            'reason',
            `reason must be longer than or equal to ${String(REASON_MIN)} characters`,
          )
        : null);
    if (refused) return refused;
    const tank = db.fuelTanks.find(
      (item) => item.id === params.id && item.farmId === farmId && !item.deletedAt,
    );
    if (!tank) return apiError(404, 'NOT_FOUND', 'Fuel tank not found');
    if (db.fuelMoves.some((move) => move.tankId === tank.id))
      return apiError(422, 'VALIDATION', 'The tank has movements; it stays', {
        rule: '3.12.5-tank-used',
      });
    const before = tankItem(tank);
    tank.deletedAt = new Date().toISOString();
    audit(request, {
      sourceModule: 'machinery',
      operation: 'fuel_tank_deleted',
      farmId: tank.farmId,
      sourceEntityId: tank.id,
      reason,
      diff: TANK_FIELDS.map((field) => ({ field, old: before[field], new: null })),
    });
    return ok(before);
  }),

  // `POST /v1/fuel-moves/purchases/preview` (fuel-purchase-preview.service.ts): the purchase's amount (F-3, half up), the
  // farm's cash box and whether a cash purchase would take it below zero; nothing is written. Without «Pul görmək» a
  // draft that pays from the box is a 403 and the box's figures are left out.
  http.post(`${v1}/fuel-moves/purchases/preview`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const hidden = cashRefusal(request, body);
    if (hidden) return hidden;
    const farmId = String(body.farmId);
    const amount =
      isInt(body.litresMilli, 1) && isInt(body.unitPrice, 1)
        ? proportionalValue(Number(body.unitPrice), 1000, Number(body.litresMilli))
        : null;
    const cashBalance = kassaOf(farmId);
    const isOver = amount !== null && isPaid(body) && amount > cashBalance;
    return ok({
      amount,
      ...(seesMoney(request) ? { cashBalance } : {}),
      overdraft: isOver ? { kind: 'BALANCE', balance: cashBalance } : null,
    });
  }),

  // `POST /v1/fuel-moves/purchases` (fuel-move.controller.ts:74-86, F-3): the YN- move (the new batch) and its
  // expense under the same number in the farm's FUEL category (no MS-), in the backend's order: the retry key, the
  // farm, R-52, the shape, the people, the tank, the count cut-off, the cash.
  http.post(`${v1}/fuel-moves/purchases`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const farmId = String(body.farmId);
    const earlier = db.fuelMoves.find((move) => move.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(moveSaved(earlier, request), 201);
    const dto =
      extraKey(body, PURCHASE_KEYS) ?? purchaseDtoRefusal(body) ?? cashRefusal(request, body);
    if (dto) return dto;
    const businessDate = String(body.businessDate);
    if (isLocked(farmId, businessDate)) return locked([farmId], businessDate);
    const refused = purchaseShape(body, todayIso()) ?? peopleRefusal(request, body, farmId);
    if (refused) return refused;
    const tank = db.fuelTanks.find(
      (item) => item.id === body.tankId && item.farmId === farmId && !item.deletedAt,
    );
    if (!tank) return apiError(404, 'NOT_FOUND', 'Fuel tank not found');
    const lastOn = lastCountDay(tank.id);
    if (lastOn !== null && businessDate < lastOn)
      return apiError(
        422,
        'VALIDATION',
        `The tank was counted on ${lastOn}: nothing is written for it before that day`,
        { rule: 'R-47-cutoff', details: { field: 'businessDate', lastOn } },
      );
    const amount = proportionalValue(Number(body.unitPrice), 1000, Number(body.litresMilli));
    const balance = kassaOf(farmId);
    if (isPaid(body) && amount > balance)
      return apiError(409, 'OVERDRAFT', 'Purchase is over the farm cash balance', {
        rule: 'R-01',
        details: { balance },
      });
    const user = accountFromRequest(request);
    const isUser = (id: unknown) => !EMPLOYEES.some((item) => item.id === id);
    const move = writeMove(db, {
      farmId,
      tankId: tank.id,
      kind: 'PURCHASE',
      businessDate,
      litresMilli: Number(body.litresMilli),
      unitPrice: Number(body.unitPrice),
      payMethod: body.payMethod as FuelMoveRecord['payMethod'],
      isRetro: body.retro === true,
      partyId: (body.partyId as string | undefined) ?? null,
      dueDate: (body.dueDate as string | undefined) ?? null,
      assignedById: (body.assignedById as string | undefined) ?? null,
      paidById: (body.paidById as string | undefined) ?? null,
      paidByUser: body.paidById !== undefined && isUser(body.paidById),
      createdByName: user?.name ?? '',
    });
    // A purchase only adds a batch: `writeMove` is null for a take that does not fit, never here.
    if (!move) throw new Error('A fuel purchase is always written');
    db.financeEvents.push(
      event({
        id: `ev-fuel-${move.id}`,
        farmId,
        docNo: move.docNo,
        kind: 'EXPENSE',
        categoryId: `fc-${farmId}-fuel`,
        amount,
        payment: body.retro === true ? 'RETRO' : isPaid(body) ? 'PAID' : 'OWED',
        businessDate,
        partyId: move.partyId,
        dueDate: move.dueDate,
        assignedById: move.assignedById,
        paidById: move.paidById,
        createdAt: move.createdAt,
        createdById: user?.id ?? null,
      }),
    );
    replays.set(String(body.clientUuid), move.id);
    audit(request, {
      sourceModule: 'machinery',
      operation: 'fuel_purchase_recorded',
      farmId,
      sourceEntityId: move.id,
      docNo: move.docNo,
      diff: (
        ['docNo', 'businessDate', 'tankId', 'litresMilli', 'unitPrice', 'amount'] as const
      ).map((field) => ({ field, old: null, new: move[field] })),
    });
    return ok(moveSaved(move, request), 201);
  }),

  // `POST /v1/fuel-moves/{id}/void` (MACHINERY VOID = the Owner; fuel-purchase.service.ts `voidPurchase`): the farm's
  // move, R-52, a purchase only, fuel used 423 R-13, void already 409; its expense goes with it.
  http.post(`${v1}/fuel-moves/:id/void`, async ({ request, params }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId, ['OWNER']);
    if (denied) return denied;
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    const refused =
      extraKey(body, ['farmId', 'reason']) ??
      (Array.from(reason).length < REASON_MIN || Array.from(reason).length > REASON_MAX
        ? refusal(
            'reason',
            `reason must be longer than or equal to ${String(REASON_MIN)} characters`,
          )
        : null);
    if (refused) return refused;
    const move = db.fuelMoves.find((item) => item.id === params.id && item.farmId === body.farmId);
    if (!move) return apiError(404, 'NOT_FOUND', 'Fuel movement not found');
    if (isLocked(move.farmId, move.businessDate)) return locked([move.farmId], move.businessDate);
    if (move.kind !== 'PURCHASE')
      return apiError(422, 'VALIDATION', 'Only a fuel purchase is voided', { rule: '3.12.5-void' });
    if (move.status === 'CONFIRMED' && db.fuelTakes.some((take) => take.batchMoveId === move.id))
      return apiError(423, 'LOCKED', 'Fuel from this purchase has been used', { rule: 'R-13' });
    if (move.status === 'VOID') return apiError(409, 'STALE_UPDATE', 'Already void');
    const at = new Date().toISOString();
    Object.assign(move, { status: 'VOID', voidReason: reason, voidedAt: at, updatedAt: at });
    db.financeEvents = db.financeEvents.map((item) =>
      item.id === `ev-fuel-${move.id}`
        ? { ...item, status: 'VOID' as const, voidReason: reason }
        : item,
    );
    audit(request, {
      sourceModule: 'machinery',
      operation: 'fuel_purchase_voided',
      farmId: move.farmId,
      sourceEntityId: move.id,
      docNo: move.docNo,
      reason,
      diff: [{ field: 'status', old: 'CONFIRMED', new: 'VOID' }],
    });
    return ok(moveSaved(move, request));
  }),

  // `POST /v1/fuel-moves/issues` (fuel-move.controller.ts:88-100, fuel-issue.service.ts:72-150): the retry key, R-52, the
  // future day, the target shape, the work row (its parcel used), R-07f, the machine (self-propelled, its driver), the
  // parcel, the party, the tank, the count cut-off, the FIFO takes (409 R-47).
  http.post(`${v1}/fuel-moves/issues`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const farmId = String(body.farmId);
    const earlier = db.fuelMoves.find((move) => move.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(moveSaved(earlier, request), 201);
    const dto = extraKey(body, ISSUE_KEYS) ?? issueDtoRefusal(body);
    if (dto) return dto;
    const businessDate = String(body.businessDate);
    if (isLocked(farmId, businessDate)) return locked([farmId], businessDate);
    const refused = futureRefusal(businessDate) ?? targetRefusal(body);
    if (refused) return refused;
    let parcelId = (body.parcelId as string | undefined) ?? null;
    if (body.workEntryId !== undefined) {
      const row = db.workEntries.find(
        (entry) => entry.id === body.workEntryId && entry.farmId === farmId,
      );
      if (!row) return reference('workEntryId');
      if (row.status === 'CANCELLED' || row.machineId !== body.machineId)
        return shapeRefusal('3.12.5-target', 'The work row does not fit the issue', 'workEntryId');
      parcelId = row.parcelId;
    }
    if (
      body.target !== 'EXTERNAL' &&
      lateSeasonOf(farmId, businessDate, parcelId) &&
      !body.lateReason
    )
      return apiError(
        422,
        'VALIDATION',
        'The day is in a closed season: say why it is written late',
        {
          rule: 'R-07f',
          details: { field: 'lateReason' },
        },
      );
    let driverId = (body.driverId as string | undefined) ?? null;
    if (
      driverId !== null &&
      !EMPLOYEES.some((item) => item.id === driverId && item.farmId === farmId && item.active)
    )
      return reference('driverId');
    if (body.machineId !== undefined) {
      const machine = MACHINES.find(
        (item) => item.id === body.machineId && item.farmId === farmId && item.deletedAt === null,
      );
      if (machine?.class !== 'SELF_PROPELLED') return reference('machineId');
      driverId ??= machine.driverId;
    }
    if (
      parcelId !== null &&
      !db.parcels.some(
        (item) => item.id === parcelId && item.farmId === farmId && item.status === 'ACTIVE',
      )
    )
      return reference(body.workEntryId === undefined ? 'parcelId' : 'workEntryId');
    if (
      body.partyId !== undefined &&
      !db.parties.some(
        (party) => party.id === body.partyId && party.farmId === farmId && party.active,
      )
    )
      return reference('partyId');
    const tank = db.fuelTanks.find(
      (item) => item.id === body.tankId && item.farmId === farmId && !item.deletedAt,
    );
    if (!tank) return reference('tankId');
    const cutoff = cutoffRefusal(tank.id, businessDate);
    if (cutoff) return cutoff;
    const litresMilli = Number(body.litresMilli);
    const move = writeMove(db, {
      farmId,
      tankId: tank.id,
      kind: 'ISSUE',
      businessDate,
      litresMilli,
      target: body.target as FuelMoveRecord['target'],
      machineId: (body.machineId as string | undefined) ?? null,
      driverId,
      objectName: typeof body.objectName === 'string' ? body.objectName.trim() : null,
      partyId: (body.partyId as string | undefined) ?? null,
      workEntryId: (body.workEntryId as string | undefined) ?? null,
      parcelId,
      lateReason: (body.lateReason as string | undefined) ?? null,
      createdByName: accountFromRequest(request)?.name ?? '',
    });
    if (!move) return shortOf(tank.id, litresMilli, 'R-47');
    return recorded(request, move, body, 'fuel_issue_recorded', [
      'docNo',
      'businessDate',
      'tankId',
      'litresMilli',
      'target',
      'machineId',
      'objectName',
      'partyId',
      'parcelId',
    ]);
  }),

  // NOT IN BACKEND YET (TX8-29; AN-376 / BR-147, as AN-85): what the tank holds and the count's difference; nothing written.
  http.post(`${v1}/fuel-moves/counts/preview`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const tank = db.fuelTanks.find(
      (item) => item.id === body.tankId && item.farmId === body.farmId && !item.deletedAt,
    );
    if (!tank) return reference('tankId');
    const expectedMilli = leftOf(db, tank.id);
    const differenceMilli = isInt(body.countedMilli, 0)
      ? Number(body.countedMilli) - expectedMilli
      : null;
    return ok({ expectedMilli, differenceMilli });
  }),

  // `POST /v1/fuel-moves/counts` (:102-114, fuel-count.service.ts:50-92): R-52, the future day, R-12, the tank, the
  // cut-off (no count before the tank's latest movement), the stale expected (409), the shortfall takes or the surplus.
  http.post(`${v1}/fuel-moves/counts`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const farmId = String(body.farmId);
    const earlier = db.fuelMoves.find((move) => move.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(moveSaved(earlier, request), 201);
    const dto =
      extraKey(body, COUNT_KEYS) ??
      commonDtoRefusal(body) ??
      (isInt(body.expectedMilli, 0)
        ? null
        : refusal('expectedMilli', 'expectedMilli must not be less than 0')) ??
      (isInt(body.countedMilli, 0)
        ? null
        : refusal('countedMilli', 'countedMilli must not be less than 0')) ??
      reasonRefusal(body.reason, 'reason');
    if (dto) return dto;
    const businessDate = String(body.businessDate);
    if (isLocked(farmId, businessDate)) return locked([farmId], businessDate);
    const future = futureRefusal(businessDate);
    if (future) return future;
    const differenceMilli = Number(body.countedMilli) - Number(body.expectedMilli);
    if (differenceMilli !== 0 && body.reason === undefined)
      return apiError(422, 'VALIDATION', 'The count differs from what was expected: say why', {
        rule: 'R-12',
        details: { field: 'reason', differenceMilli },
      });
    const tank = db.fuelTanks.find(
      (item) => item.id === body.tankId && item.farmId === farmId && !item.deletedAt,
    );
    if (!tank) return reference('tankId');
    const lastOn = lastMoveDay(tank.id);
    if (lastOn !== null && businessDate < lastOn)
      return apiError(
        422,
        'VALIDATION',
        `The tank moved on ${lastOn}: a count is not dated before that day`,
        { rule: 'R-47-cutoff', details: { field: 'businessDate', lastOn } },
      );
    const held = leftOf(db, tank.id);
    if (held !== body.expectedMilli)
      return apiError(
        409,
        'STALE_UPDATE',
        'The tank holds another amount than the count expected; read it again',
        { rule: 'R-47', details: { expectedMilli: body.expectedMilli, availableMilli: held } },
      );
    const move = writeMove(db, {
      farmId,
      tankId: tank.id,
      kind: 'COUNT',
      businessDate,
      expectedMilli: held,
      countedMilli: Number(body.countedMilli),
      reason: typeof body.reason === 'string' ? body.reason.trim() : null,
      createdByName: accountFromRequest(request)?.name ?? '',
    });
    if (!move) return shortOf(tank.id, -differenceMilli, 'R-47');
    return recorded(request, move, body, 'fuel_count_recorded', [
      'docNo',
      'businessDate',
      'tankId',
      'expectedMilli',
      'countedMilli',
      'reason',
    ]);
  }),

  // `POST /v1/fuel-moves/returns` (:116-128, fuel-return.service.ts:45-95): R-52, the future day, the party, the tank, the
  // count cut-off, over the open debt 409 R-48; the value at the debt's share (F-12).
  http.post(`${v1}/fuel-moves/returns`, async ({ request }) => {
    const body = (await request.json()) as Body;
    const denied = await writerRefusal(request, body.farmId);
    if (denied) return denied;
    const farmId = String(body.farmId);
    const earlier = db.fuelMoves.find((move) => move.id === replays.get(String(body.clientUuid)));
    if (earlier) return ok(moveSaved(earlier, request), 201);
    const dto =
      extraKey(body, RETURN_KEYS) ??
      commonDtoRefusal(body) ??
      (typeof body.partyId === 'string' ? null : refusal('partyId', 'partyId must be a UUID'));
    if (dto) return dto;
    const businessDate = String(body.businessDate);
    if (isLocked(farmId, businessDate)) return locked([farmId], businessDate);
    const future = futureRefusal(businessDate);
    if (future) return future;
    if (!db.parties.some((party) => party.id === body.partyId && party.farmId === farmId))
      return reference('partyId');
    const tank = db.fuelTanks.find(
      (item) => item.id === body.tankId && item.farmId === farmId && !item.deletedAt,
    );
    if (!tank) return reference('tankId');
    const cutoff = cutoffRefusal(tank.id, businessDate);
    if (cutoff) return cutoff;
    const litresMilli = Number(body.litresMilli);
    const openMilli =
      externalDebts(db, farmId).find((debt) => debt.partyId === body.partyId)?.openMilli ?? 0;
    if (litresMilli > openMilli)
      return apiError(409, 'STOCK_INSUFFICIENT', 'The party owes less fuel than it gives back', {
        rule: 'R-48',
        details: { partyId: body.partyId, requestedMilli: litresMilli, availableMilli: openMilli },
      });
    const move = writeMove(db, {
      farmId,
      tankId: tank.id,
      kind: 'RETURN',
      businessDate,
      litresMilli,
      partyId: String(body.partyId),
      createdByName: accountFromRequest(request)?.name ?? '',
    });
    // A return only adds a batch: `writeMove` is null for a take that does not fit, never here.
    if (!move) throw new Error('A fuel return is always written');
    return recorded(request, move, body, 'fuel_return_recorded', [
      'docNo',
      'businessDate',
      'tankId',
      'partyId',
      'litresMilli',
      'batchCost',
    ]);
  }),
];

/** `CreateFuelIssueRequestDTO` (create-fuel-issue-request.dto.ts:14-85). */
const ISSUE_KEYS = [
  'clientUuid',
  'farmId',
  'tankId',
  'businessDate',
  'litresMilli',
  'target',
  'machineId',
  'driverId',
  'objectName',
  'partyId',
  'workEntryId',
  'parcelId',
  'lateReason',
] as const;
/** `CreateFuelCountRequestDTO` (create-fuel-count-request.dto.ts:13-50). */
const COUNT_KEYS = [
  'clientUuid',
  'farmId',
  'tankId',
  'businessDate',
  'expectedMilli',
  'countedMilli',
  'reason',
] as const;
/** `CreateFuelReturnRequestDTO` (create-fuel-return-request.dto.ts:9-42). */
const RETURN_KEYS = [
  'clientUuid',
  'farmId',
  'tankId',
  'partyId',
  'businessDate',
  'litresMilli',
] as const;
const TARGETS = ['MACHINE', 'OBJECT', 'EXTERNAL'] as const;

/** 3.10.5-fk: an id that names no live record of the farm. */
const reference = (field: string) =>
  apiError(422, 'VALIDATION', `${field} must name a live record of this farm`, {
    rule: '3.10.5-fk',
    details: { field },
  });

/** A text 3..200 when sent (`MinLength` / `MaxLength`). */
function reasonRefusal(value: unknown, field: string) {
  if (value === undefined) return null;
  const length = typeof value === 'string' ? Array.from(value.trim()).length : 0;
  return length < REASON_MIN || length > REASON_MAX
    ? refusal(field, `${field} must be longer than or equal to ${String(REASON_MIN)} characters`)
    : null;
}

/** The DTO checks every fuel write shares: the key, the tank, the day, the litres (≥ 1 where sent). */
function commonDtoRefusal(body: Body) {
  if (typeof body.clientUuid !== 'string')
    return refusal('clientUuid', 'clientUuid must be a UUID');
  if (typeof body.tankId !== 'string') return refusal('tankId', 'tankId must be a UUID');
  if (typeof body.businessDate !== 'string' || !isDay(body.businessDate))
    return refusal('businessDate', 'businessDate must be a valid ISO 8601 date string');
  if ('litresMilli' in body && !isInt(body.litresMilli, 1))
    return refusal('litresMilli', 'litresMilli must not be less than 1');
  return null;
}

function issueDtoRefusal(body: Body) {
  return (
    commonDtoRefusal(body) ??
    (isInt(body.litresMilli, 1)
      ? null
      : refusal('litresMilli', 'litresMilli must not be less than 1')) ??
    (TARGETS.includes(body.target as (typeof TARGETS)[number])
      ? null
      : refusal('target', `target must be one of the following values: ${TARGETS.join(', ')}`)) ??
    reasonRefusal(body.lateReason, 'lateReason')
  );
}

/** «The day … has not come yet» (FUEL_RULE.date). */
const futureRefusal = (businessDate: string) => {
  const today = todayIso();
  return businessDate > today
    ? apiError(422, 'VALIDATION', `The day ${businessDate} has not come yet`, {
        rule: '3.0.9-3',
        details: { field: 'businessDate', today },
      })
    : null;
};

/** F-5 `assertTargetShape` (fuel-issue.service.ts:262-284): what each target needs and must not carry. */
function targetRefusal(body: Body) {
  const target = body.target as (typeof TARGETS)[number];
  const required = { MACHINE: 'machineId', OBJECT: 'objectName', EXTERNAL: 'partyId' }[target];
  const forbidden = {
    MACHINE: ['objectName', 'partyId'],
    OBJECT: ['machineId', 'driverId', 'partyId', 'workEntryId'],
    EXTERNAL: ['machineId', 'driverId', 'objectName', 'workEntryId', 'parcelId', 'lateReason'],
  }[target];
  if (body[required] === undefined)
    return shapeRefusal('3.12.5-target', `A ${target} issue names its ${required}`, required);
  const extra = forbidden.find((field) => body[field] !== undefined);
  if (extra) return shapeRefusal('3.12.5-target', `A ${target} issue carries no ${extra}`, extra);
  if (typeof body.objectName === 'string' && Array.from(body.objectName.trim()).length < 2)
    return shapeRefusal('3.12.5-target', 'An object is named in 2 letters at least', 'objectName');
  return null;
}

/** R-07f: a closed season of the products the cost lands on (the parcel's, or the farm's) holds the day. */
function lateSeasonOf(farmId: string, date: string, parcelId: string | null) {
  const products = parcelId
    ? [db.parcels.find((item) => item.id === parcelId)?.productId]
    : db.parcels.filter((item) => item.farmId === farmId).map((item) => item.productId);
  return db.seasons.some(
    (season) =>
      season.farmId === farmId &&
      season.status === 'CLOSED' &&
      products.includes(season.productId) &&
      season.startOn <= date &&
      season.endOn !== null &&
      date <= season.endOn,
  );
}

/** F-11: nothing is written before the tank's latest count (422 R-47-cutoff). */
function cutoffRefusal(tankId: string, businessDate: string) {
  const lastOn = lastCountDay(tankId);
  return lastOn !== null && businessDate < lastOn
    ? apiError(
        422,
        'VALIDATION',
        `The tank was counted on ${lastOn}: nothing is written for it before that day`,
        { rule: 'R-47-cutoff', details: { field: 'businessDate', lastOn } },
      )
    : null;
}

/** F-11: the tank's latest standing movement day (a count is not dated before it). */
const lastMoveDay = (tankId: string) =>
  db.fuelMoves
    .filter((move) => move.tankId === tankId && move.status === 'CONFIRMED')
    .map((move) => move.businessDate)
    .sort()
    .at(-1) ?? null;

/** 409 STOCK_INSUFFICIENT (fuel-ledger.service.ts:43-47): what was asked and what the tank holds. */
const shortOf = (tankId: string, requestedMilli: number, rule: string) =>
  apiError(409, 'STOCK_INSUFFICIENT', 'The tank holds less fuel than asked for', {
    rule,
    details: { tankId, requestedMilli, availableMilli: leftOf(db, tankId) },
  });

/** The 201 of a YN- write: the retry key kept, the journal row the backend writes, the move with its takes. */
function recorded(
  request: Request,
  move: FuelMoveRecord,
  body: Body,
  operation: string,
  fields: readonly (keyof FuelMoveRecord)[],
) {
  replays.set(String(body.clientUuid), move.id);
  audit(request, {
    sourceModule: 'machinery',
    operation,
    farmId: move.farmId,
    sourceEntityId: move.id,
    docNo: move.docNo,
    ...(move.lateReason ? { reason: move.lateReason } : {}),
    diff: fields.map((field) => ({ field, old: null, new: move[field] })),
  });
  return ok(moveSaved(move, request), 201);
}
