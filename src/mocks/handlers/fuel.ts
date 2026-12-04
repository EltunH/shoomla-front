import { http } from '../journal';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { nameKey } from '@/shared/lib/nameKeys';
import { db } from '../db';
import { externalDebts, takenOf, tankFigures, type FuelMoveRecord } from '../fuel';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, holdsFarm } from '../session';

// «Yanacaq» reads of the mock backend (TX6), as backend `src/modules/machinery/` answers them: `GET /v1/fuel-tanks`
// (fuel-tank.controller.ts:31-32), `GET /v1/fuel-moves` and `/{id}` (fuel-move.controller.ts:42-57), `GET
// /v1/fuel/external-debts` (fuel-debt.controller.ts:24-25). `/fuel-tanks/options` stays in ./fieldWork (its pickers).
// The writes come with TX7 / TX8.

const v1 = `${env.apiBaseUrl}/v1`;
/** MACHINERY READ (rbac-matrix.ts:145-383): the Agronomist and the Operator 403. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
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

/** `FuelMoveResponseDTO` (fuel-move.converter.ts) + the mock-only `createdByName` (AN-374, TX6-43). */
const moveItem = (move: FuelMoveRecord) => ({ ...move, ...takenOf(db, move.id) });

export const fuelHandlers = [
  // `GET /v1/fuel-tanks?farmId`: live tanks by the catalogue name key, then id (fuel-tank.repo.ts:37), each with its
  // figures; `batches` / `batchCount` are mock-only (AN-373, TX6-18).
  http.get(`${v1}/fuel-tanks`, async ({ request }) => {
    const { denied, farmId } = await farmOf(request);
    if (denied) return denied;
    return paged(
      db.fuelTanks
        .filter((tank) => tank.farmId === farmId && !tank.deletedAt)
        .sort((a, b) => nameKey(a.name).localeCompare(nameKey(b.name)) || a.id.localeCompare(b.id))
        .map((tank) => {
          const { deletedAt: _deleted, ...dto } = tank;
          return { ...dto, ...tankFigures(db, tank) };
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
        .map(moveItem),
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
      ...moveItem(move),
      takes: db.fuelTakes
        .filter((take) => take.moveId === move.id)
        .sort((a, b) => order(a.batchMoveId) - order(b.batchMoveId))
        .map((take) => ({
          batchMoveId: take.batchMoveId,
          batchDocNo: db.fuelMoves[order(take.batchMoveId)]?.docNo ?? '',
          litresMilli: take.litresMilli,
          value: take.value,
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
          openValue: debt.openValue,
        }))
        .sort((a, b) => nameKey(a.partyName).localeCompare(nameKey(b.partyName))),
      request,
    );
  }),
];
