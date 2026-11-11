import { http } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FARMS } from '../fixtures';
import { apiError, ok } from '../respond';
import { guard, seesMoney } from '../session';
import { taraCalc, type TaraType } from '../tara';
import { farmsOf, paged, READERS, WRITERS } from './materials';

// NOT IN BACKEND YET (AN-90, inferred paths and names): the Tara tab (S3 B11, owner Q49 a). Every figure comes from
// `taraCalc` here, never from the app.
const v1 = `${env.apiBaseUrl}/v1`;
const farmName = (farmId: string) => FARMS.find((farm) => farm.id === farmId)?.name ?? '';

/** The types of the farms in scope with their totals «bağda / kənarda» (P:11481-11482). */
function typeRows(farmIds: string[], money: boolean) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  return db.taraTypes
    .filter((type) => farmIds.includes(type.farmId))
    .map((type) => ({
      id: type.id,
      farmId: type.farmId,
      farmName: farmName(type.farmId),
      name: type.name,
      unit: type.unit,
      // R-63: no money for a role without finance read (owner Q88 a; the prototype shows it to every role).
      price: money ? type.price : null,
      note: type.note,
      lifeYears: type.lifeYears,
      active: type.active,
      inFarmMilli: farmIds.reduce((sum, farm) => sum + calc.balanceOf(`f:${farm}`, type.id), 0),
      outMilli: calc.parties.reduce((sum, party) => sum + calc.ownAt(party, type.id, farmIds), 0),
      hasReceipts: db.taraMoves.some(
        (move) => move.typeId === type.id || move.typeIdTo === type.id,
      ),
    }));
}

/** Balance locations with a non-zero figure (`_locsWithStock`, P:11513): in-scope farms, parties by own share. */
function locationCount(farmIds: string[]) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const types = db.taraTypes.filter((type) => farmIds.includes(type.farmId));
  const farms = farmIds.filter((farm) =>
    db.taraTypes.some((type) => Math.abs(calc.balanceOf(`f:${farm}`, type.id)) > 4),
  );
  const parties = calc.parties.filter((party) =>
    types.some((type) => Math.abs(calc.ownAt(party, type.id, farmIds)) > 4),
  );
  return farms.length + parties.length;
}

const toggleBody = z.object({ active: z.boolean() });

export const taraHandlers = [
  http.get(`${v1}/tara/types`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    return paged(
      typeRows(
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
      ),
      request,
    );
  }),

  http.get(`${v1}/tara/summary`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    return ok({ locationCount: locationCount(farmsOf(request).map((farm) => farm.id)) });
  }),

  // «Aktiv» / «Deaktiv» (P:11489-11491); the backend writes the audit «aktivləşdirildi / deaktiv edildi».
  http.patch(`${v1}/tara/types/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = toggleBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'active is required');
    const type = db.taraTypes.find((item) => item.id === params.id);
    if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    if (!farmsOf(request).some((farm) => farm.id === type.farmId)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    db.taraTypes = db.taraTypes.map((item): TaraType =>
      item.id === type.id ? { ...item, active: body.data.active } : item,
    );
    return ok(typeRows([type.farmId], seesMoney(request)).find((item) => item.id === type.id));
  }),
];
