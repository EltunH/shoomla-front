import { http } from 'msw';
import { z } from 'zod';
import { toggleOn, type Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import {
  alertsOf,
  belowNormRows,
  dayOf,
  daysBetween,
  mockAlert,
  type AlertCategory,
  type MockAlert,
} from '../alerts';
import { db } from '../db';
import { apiError, ok, paged } from '../respond';
import { accessOn, roleOn } from '../roles';
import { accountFromRequest, askedFarmId, guard, userFromRequest } from '../session';
import { isLiveParcel, stateOf } from './irrigation';

// «Xəbərdarlıqlar» reads of the mock backend (group BF, BF2): `GET /v1/alerts` and `/summary` (openapi:31659, :31831)
// over the feed of `../alerts.ts`, plus what the owner's answers add and the backend lacks: the «Görüldü» state per user
// (`seen`, `PUT /v1/alerts/seen`, owner Q632 a, BR-90), no FINANCE row and no amount without money read (P:14656,
// Q611 a, BR-91), the farm's own window when `belowNormDays` is absent (Q635 a, BR-92).

const v1 = `${env.apiBaseUrl}/v1`;
// The prototype's readers (P:7864-7869, map §2): Sahib, Menecer, Mühasib, Aqronom, Baxış. openapi:31661 refuses the
// Agronomist; rbac-matrix gives it ALERTS read (FINAL-2026-12.md:842 BR-14): the app follows the prototype.
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'AGRONOMIST', 'VIEWER'];
const CATEGORIES = ['FINANCE', 'FIELD', 'LAND', 'STOCK', 'MACHINERY', 'IRRIGATION'] as const;
/** The days an «ended by someone else» schedule stays a signal for its author (P:10360). */
const ENDED_DAYS = 7;

/** The running schedules due today or overdue, and the caller's schedules another user ended (P:10358-10360). */
function planAlerts(farmId: string, userId: string): MockAlert[] {
  const today = dayOf();
  return db.irrigationPlans
    .filter(
      (plan) => plan.farmId === farmId && plan.archivedAt === null && isLiveParcel(plan.parcelId),
    )
    .flatMap((plan) => {
      const base = {
        planId: plan.id,
        parcelId: plan.parcelId,
        hoursMilli: plan.hoursMilli,
        everyDays: plan.everyDays,
      };
      if (plan.status === 'ENDED') {
        const isOther =
          plan.createdById === userId && plan.endedById !== null && plan.endedById !== userId;
        return isOther && plan.endedOn !== null && daysBetween(plan.endedOn, today) <= ENDED_DAYS
          ? [
              mockAlert('irrigation_plan_ended_by_other', 'IRRIGATION', 'AMBER', farmId, plan.id, {
                ...base,
                userId: plan.endedById,
                businessDate: plan.endedOn,
                reason: plan.endReason,
              }),
            ]
          : [];
      }
      const { state, overdueSince } = stateOf(plan, today);
      if (overdueSince !== null) {
        return [
          mockAlert('irrigation_overdue', 'IRRIGATION', 'AMBER', farmId, plan.id, {
            ...base,
            businessDate: overdueSince,
            overdueDays: daysBetween(overdueSince, today),
          }),
        ];
      }
      return state === 'DUE'
        ? [
            mockAlert('irrigation_due_today', 'IRRIGATION', 'AMBER', farmId, plan.id, {
              ...base,
              businessDate: today,
            }),
          ]
        : [];
    });
}

/** The caller's «Görüldü» keys (BR-90: per user, owner Q632 a). */
function seenOf(userId: string) {
  let seen = db.alertSeen.get(userId);
  if (!seen) {
    seen = new Map();
    db.alertSeen.set(userId, seen);
  }
  return seen;
}

/** The alerts of the read for its caller: scope, money, category, seen state. */
function readOf(request: Request) {
  const user = userFromRequest(request);
  const account = accountFromRequest(request);
  if (!user || !account) return null;
  const params = new URL(request.url).searchParams;
  const farmId = askedFarmId(request);
  const farmIds = farmId ? [farmId] : user.farms.map((farm) => farm.id);
  const days = params.get('belowNormDays');
  const all = alertsOf(
    farmIds,
    {
      asked: days === null ? null : Number(days),
      userId: account.id,
      ownerOn: (id) => roleOn(account, id) === 'OWNER',
    },
    planAlerts,
  ).flatMap((row) => {
    // No money read on the farm: no FINANCE row at all (P:14656, BR-91) and no amount on the others (Q611 a).
    if (toggleOn(accessOn(account, row.farmId), 'finance.SEE_MONEY')) return [row];
    if (row.category === 'FINANCE') return [];
    return [{ ...row, ...Object.fromEntries(row.money.map((key) => [key, null])) }];
  });
  const seen = seenOf(account.id);
  const wantSeen = params.get('seen') === 'true';
  const visible = all.filter((row) => seen.has(row.seenKey) === wantSeen);
  return { all, visible, farmIds, params };
}

const served = ({ money: _money, ...row }: MockAlert) => row;

const seenBody = z.object({
  farmId: z.string().min(1),
  key: z.string().min(1),
  seen: z.boolean(),
});

export const alertsHandlers = [
  http.get(`${v1}/alerts/summary`, async ({ request }) => {
    const denied = await guard(request, READERS, { module: 'alerts' });
    if (denied) return denied;
    const read = readOf(request);
    if (!read) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const count = (category: AlertCategory) =>
      read.visible.filter((row) => row.category === category).length;
    return ok({
      total: read.visible.length,
      byCategory: Object.fromEntries(CATEGORIES.map((item) => [item.toLowerCase(), count(item)])),
      bySeverity: {
        red: read.visible.filter((row) => row.severity === 'RED').length,
        amber: read.visible.filter((row) => row.severity === 'AMBER').length,
      },
      // AN-328: the scope has a below-norm row on any day (the period row shows only then, P:16879 `naPeriodHas`).
      belowNormRows: read.farmIds.reduce((sum, id) => sum + belowNormRows(id), 0),
    });
  }),

  http.get(`${v1}/alerts`, async ({ request }) => {
    const denied = await guard(request, READERS, { module: 'alerts' });
    if (denied) return denied;
    const read = readOf(request);
    if (!read) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const category = read.params.get('category');
    return paged(
      read.visible.filter((row) => !category || row.category === category).map(served),
      request,
    );
  }),

  // BR-90 (frontend path): the caller marks one alert seen or takes the mark back; each write drops the keys of alerts
  // that are no longer live, so a cause that comes back later is unseen again (P:14771).
  http.put(`${v1}/alerts/seen`, async ({ request }) => {
    const parsed = seenBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid seen mark');
    const denied = await guard(request, READERS, { module: 'alerts', farmId: parsed.data.farmId });
    if (denied) return denied;
    const account = accountFromRequest(request);
    if (!account) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const live = alertsOf(
      account.farms.map((farm) => farm.id),
      { asked: 0, userId: account.id, ownerOn: () => true },
      planAlerts,
    ).map((row) => row.seenKey);
    const seen = seenOf(account.id);
    for (const key of seen.keys()) if (!live.includes(key)) seen.delete(key);
    if (parsed.data.seen) seen.set(parsed.data.key, dayOf());
    else seen.delete(parsed.data.key);
    return ok({ key: parsed.data.key, seen: parsed.data.seen });
  }),
];
