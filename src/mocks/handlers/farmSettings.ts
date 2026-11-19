import { http } from 'msw';
import { z } from 'zod';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FARM_SETTINGS, SETTING_DEFAULTS, settingOf, type SettingKey } from '../fixtures';
import { apiError, ok } from '../respond';
import { userFromRequest } from '../session';
import { ACCOUNTS } from '../users';

const lockBodySchema = z.object({
  farmId: z.string(),
  lockDate: z.string().nullable(),
  updatedAt: z.string(),
  reason: z.string().optional(),
  alsoFarms: z.array(z.object({ farmId: z.string(), updatedAt: z.string() })).optional(),
});

const previewBodySchema = z.object({ farmIds: z.array(z.string()), lockDate: z.string() });

/** `PUT /v1/farm-settings/salary-start` body (AN-273): a real `YYYY-MM`. */
const salaryStartSchema = z.object({
  farmId: z.string(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

const whole = (min: number, max = Number.MAX_SAFE_INTEGER) => z.number().int().min(min).max(max);
/**
 * `PATCH /v1/farm-settings` (3.16-cross-cutting.md:58, AN-270): one or more fields, null = back to the default (owner
 * Q337 a). Ranges: dose 1-1000, norm 1-99 (:147), row space > 0 (:89), fuel 0-100 (3.10-registry.md:153); the day
 * fields whole ≥ 1 (Q337 a, no source range); the start point and the names free text, blank = default / base name.
 */
const patchFields = {
  terminologyL2: z.string().nullable(),
  terminologyL3: z.string().nullable(),
  defaultStartPoint: z.string().nullable(),
  defaultRowSpacingCm: whole(1).nullable(),
  dosePct: whole(1, 1000).nullable(),
  normPct: whole(1, 99).nullable(),
  leaseWarnDays: whole(1).nullable(),
  taraWarnDays: whole(1).nullable(),
  lotWarnDays: whole(1).nullable(),
  fuelTolPct: z.number().min(0).max(100).nullable(),
  belowNormWindowDays: z
    .union([z.literal(0), z.literal(1), z.literal(7), z.literal(30)])
    .nullable(),
  payPeriod: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']).nullable(),
  payDay: whole(0, 6).nullable(),
};
type PatchKey = keyof typeof patchFields;

/** GET answer: every setting as the backend reads it (stored, else the default) and the defaults themselves. */
export function settingsResponse(farmId: string) {
  const row = FARM_SETTINGS[farmId];
  if (!row) return null;
  const effective = Object.fromEntries(
    (Object.keys(SETTING_DEFAULTS) as SettingKey[]).map((key) => [key, settingOf(farmId, key)]),
  );
  return { ...row, ...effective, defaults: SETTING_DEFAULTS };
}

/** Server reason minimum for a pull back or a clear (S16:166); the prototype's 5 is AN-107. */
const MIN_REASON = 3;

const validation = (rule: string, field: string) =>
  apiError(422, 'VALIDATION', `Invalid ${field}`, { rule, details: { field } });

/** What a lock on `lockDate` leaves unfinished in the closed period (S16:169); zeros when the lock is cleared. */
function openItems(farmId: string, lockDate: string | null) {
  const isClosed = (date: string) => lockDate !== null && date <= lockDate;
  return {
    pendingWorkRows: db.workEntries.filter(
      (entry) =>
        entry.farmId === farmId && entry.status === 'PENDING' && isClosed(entry.businessDate),
    ).length,
    pendingAttendanceDays: db.attendanceDays.filter(
      (day) => day.farmId === farmId && day.status === 'PENDING' && isClosed(day.day),
    ).length,
    unpricedBatches: db.stockBatches.filter(
      (batch) =>
        batch.farmId === farmId &&
        batch.unpriced &&
        !batch.isSeedling &&
        batch.inStockMilli > 0 &&
        // An undated opening batch (AN-200) is first in FIFO (Q171 a), so inside every closed period; the prototype
        // counts it (`_lkNoPr` P:16125, gate IM G-4).
        (batch.receivedOn === null ? lockDate !== null : isClosed(batch.receivedOn)),
    ).length,
  };
}

const inScope = (request: Request, farmId: string) => {
  const scope = userFromRequest(request)?.farmIds ?? [];
  return scope.length === 0 || scope.includes(farmId);
};

export const farmSettingsHandlers = [
  http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
    if (!userFromRequest(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const farmId = new URL(request.url).searchParams.get('farmId') ?? '';
    const settings = settingsResponse(farmId);
    return settings ? ok(settings) : apiError(404, 'NOT_FOUND', 'Farm not found');
  }),

  // 3.16:58, :89-94: Sahib and Menecer (owner Q340 a; the backend code still has Menecer `RBAC_PENDING`, AN-271),
  // optimistic lock, per-field validation; a value equal to the stored one changes nothing (no audit, 3.16:75).
  http.patch(`${env.apiBaseUrl}/v1/farm-settings`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER' && user.role !== 'MANAGER')
      return apiError(403, 'FORBIDDEN_SCOPE', 'Settings are written by the owner and the manager');
    const body = (await request.json()) as Record<string, unknown>;
    const farmId = typeof body.farmId === 'string' ? body.farmId : '';
    const current = FARM_SETTINGS[farmId];
    if (!current) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    if (body.updatedAt !== current.updatedAt)
      return apiError(409, 'STALE_UPDATE', 'Settings changed meanwhile', { rule: '3.0.4' });
    const next = { ...current };
    for (const key of Object.keys(body)) {
      if (key === 'farmId' || key === 'updatedAt') continue;
      // An unknown key (the lock date, a typo) is refused like the backend's whitelist (3.16.4 q.4).
      if (!Object.hasOwn(patchFields, key)) return validation('3.16.5', key);
      const parsed = patchFields[key as PatchKey].safeParse(body[key]);
      if (!parsed.success) return validation('3.16.5', key);
      const value = typeof parsed.data === 'string' ? parsed.data.trim() || null : parsed.data;
      Object.assign(next, { [key]: value });
    }
    const changed = (Object.keys(next) as (keyof typeof next)[]).some(
      (key) => next[key] !== current[key],
    );
    if (changed) FARM_SETTINGS[farmId] = { ...next, updatedAt: new Date().toISOString() };
    return ok(settingsResponse(farmId));
  }),

  // AN-273: the salary start month, the Sahib's only, written once (owner 25.10, `sources/wiki/log.md:204`; Regression
  // Checklist.md:455 «yalnız Sahib, bir dəfə»), not after the orchard's current month (owner Q342 a).
  http.put(`${env.apiBaseUrl}/v1/farm-settings/salary-start`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER') return apiError(403, 'FORBIDDEN_SCOPE', 'Only the owner sets it');
    const body = salaryStartSchema.safeParse(await request.json());
    if (!body.success) return validation('3.16.5', 'month');
    const { farmId, month } = body.data;
    const current = FARM_SETTINGS[farmId];
    if (!current) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    if (current.salaryStart)
      return apiError(409, 'DUPLICATE', 'The start month is set already', {
        rule: 'AN-109',
      });
    if (month > todayIso().slice(0, 7)) return validation('Q342', 'month');
    const stamp = new Date().toISOString();
    FARM_SETTINGS[farmId] = {
      ...current,
      salaryStart: { month, setByName: user.name, setAt: stamp },
      updatedAt: stamp,
    };
    return ok(settingsResponse(farmId));
  }),

  // AN-107: the open items before the save (the backend gives them only after it, R52-Q4).
  http.post(`${env.apiBaseUrl}/v1/farm-settings/lock-date/preview`, async ({ request }) => {
    if (!userFromRequest(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const body = previewBodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    const { farmIds, lockDate } = body.data;
    const items = farmIds.map((farmId) => openItems(farmId, lockDate));
    return ok({
      openItems: {
        pendingWorkRows: items.reduce((sum, item) => sum + item.pendingWorkRows, 0),
        pendingAttendanceDays: items.reduce((sum, item) => sum + item.pendingAttendanceDays, 0),
        unpricedBatches: items.reduce((sum, item) => sum + item.unpricedBatches, 0),
      },
    });
  }),

  // S16:164-169, S16:238-243: Sahib only; one transaction over the farm and `alsoFarms`, each with its own token.
  http.put(`${env.apiBaseUrl}/v1/farm-settings/lock-date`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    // R-54 (Backend Handoff.md:304, AN-107): a delegate the Sahib named moves the lock forward only.
    const isDelegate = user.role !== 'OWNER' && ACCOUNTS[user.id]?.lockManager === true;
    if (user.role !== 'OWNER' && !isDelegate)
      return apiError(403, 'FORBIDDEN_SCOPE', 'Only the owner moves the lock');
    const body = lockBodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    const { farmId, lockDate, updatedAt, reason, alsoFarms = [] } = body.data;
    const targets = [{ farmId, updatedAt }, ...alsoFarms].sort((a, b) =>
      a.farmId.localeCompare(b.farmId),
    );
    if (new Set(targets.map((target) => target.farmId)).size !== targets.length) {
      return validation('R-52-farms', 'alsoFarms');
    }
    if (targets.some((target) => !FARM_SETTINGS[target.farmId])) {
      return apiError(404, 'NOT_FOUND', 'Farm not found');
    }
    if (targets.some((target) => !inScope(request, target.farmId))) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    }
    // The token first: a pull back is judged against the dates the client saw (3.0.4).
    if (targets.some((target) => FARM_SETTINGS[target.farmId]?.updatedAt !== target.updatedAt)) {
      return apiError(409, 'STALE_UPDATE', 'Lock changed meanwhile', { rule: '3.0.4' });
    }
    if (lockDate !== null && lockDate >= todayIso()) return validation('R-52-date', 'lockDate');
    const isPullBack = targets.some(({ farmId: id }) => {
      const current = FARM_SETTINGS[id]?.lockDate ?? null;
      return current !== null && (lockDate === null || lockDate < current);
    });
    if (isPullBack && isDelegate) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Only the owner opens a closed period', {
        rule: 'R-54',
      });
    }
    if (isPullBack && (reason?.trim().length ?? 0) < MIN_REASON) {
      return validation('R-52-reason', 'reason');
    }
    const stamp = new Date().toISOString();
    const farms = targets.flatMap(({ farmId: id }) => {
      const current = FARM_SETTINGS[id];
      if (!current) return [];
      // An unchanged value is an idempotent 200 without a new token (S16:166).
      const next =
        current.lockDate === lockDate ? current : { ...current, lockDate, updatedAt: stamp };
      FARM_SETTINGS[id] = next;
      return [{ ...next, farmId: id, openItems: openItems(id, lockDate) }];
    });
    return ok({ farms });
  }),
];
