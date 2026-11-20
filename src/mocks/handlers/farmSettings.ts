import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FARM_SETTINGS, SETTING_DEFAULTS, settingOf, type SettingKey } from '../fixtures';
import { apiError, ok } from '../respond';
import { askedFarmId, userFromRequest } from '../session';
import { ACCOUNTS } from '../users';
import { pendingSalaryMonths } from './finance';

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

/** The defaults under the backend's names (the wage schedule is `wagePayPeriod` / `wagePayWeekday`). */
function defaultsAnswer() {
  const { payPeriod, payDay, ...rest } = SETTING_DEFAULTS;
  return { ...rest, wagePayPeriod: payPeriod, wagePayWeekday: payDay };
}

/**
 * GET answer: `FarmSettingsResponseDTO` (api/openapi.json at 82533ed, BW8d1), every value as the backend reads it
 * (stored, else the default), plus the extras the backend does not store yet (owner Q494 a): the level names (BR-06),
 * the wizard defaults (BR-07), the tara / lot / below-norm days and `defaults` (AN-269), the salary start's who / when
 * (AN-273). The mock keeps its own field names inside (`payPeriod`, `payDay`, `salaryStart`).
 */
export function settingsResponse(farmId: string) {
  const row = FARM_SETTINGS[farmId];
  if (!row) return null;
  const value = <K extends SettingKey>(key: K) => settingOf(farmId, key);
  return {
    farmId,
    timezone: 'Asia/Baku',
    normPct: value('normPct'),
    dosePct: value('dosePct'),
    fuelTolPct: value('fuelTolPct'),
    leaseWarnDays: value('leaseWarnDays'),
    lockDate: row.lockDate,
    salaryStartMonth: row.salaryStart?.month ?? null,
    wagePayPeriod: value('payPeriod'),
    wagePayWeekday: value('payDay'),
    updatedAt: row.updatedAt,
    // The owner's notice of a delegate's move is Z-20 (BW8d2); no farm has one yet, so every role reads null.
    lockNotice: null,
    terminologyL2: row.terminologyL2,
    terminologyL3: row.terminologyL3,
    defaultStartPoint: value('defaultStartPoint'),
    defaultRowSpacingCm: value('defaultRowSpacingCm'),
    taraWarnDays: value('taraWarnDays'),
    lotWarnDays: value('lotWarnDays'),
    belowNormWindowDays: value('belowNormWindowDays'),
    defaults: defaultsAnswer(),
    salaryStartSetByName: row.salaryStart?.setByName ?? null,
    salaryStartSetAt: row.salaryStart?.setAt ?? null,
  };
}

/** Server reason minimum for a pull back or a clear (S16:166); the prototype's 5 is AN-107. */
const MIN_REASON = 3;

const validation = (rule: string, field: string) =>
  apiError(422, 'VALIDATION', `Invalid ${field}`, { rule, details: { field } });

/**
 * Which open items a role reads (BE `openItemsSeenBy`, farm-settings.service.ts:534-542, from the matrix cells of field
 * work, daily attendance, materials and salaries, BE rbac-matrix.ts:92-332); a count the role does not read is null.
 */
const SEES: Record<
  Role,
  { work: boolean; attendance: boolean; materials: boolean; salaries: boolean }
> = {
  OWNER: { work: true, attendance: true, materials: true, salaries: true },
  ACCOUNTANT: { work: true, attendance: true, materials: true, salaries: true },
  MANAGER: { work: true, attendance: true, materials: true, salaries: false },
  AGRONOMIST: { work: false, attendance: false, materials: false, salaries: false },
  OPERATOR: { work: true, attendance: true, materials: true, salaries: false },
  VIEWER: { work: true, attendance: false, materials: true, salaries: false },
};

/** The last day of a `YYYY-MM` month. */
const monthEnd = (month: string) => {
  const [year = 0, number = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
};

/**
 * What a lock on `lockDate` leaves unfinished in the closed period (S16:169, `OpenItemsDTO`); zeros when the lock is
 * cleared; null for a count the role does not read.
 */
function openItems(farmId: string, lockDate: string | null, role: Role) {
  const sees = SEES[role];
  const counts = openCounts(farmId, lockDate);
  return {
    pendingWorkRows: sees.work ? counts.pendingWorkRows : null,
    pendingAttendanceDays: sees.attendance ? counts.pendingAttendanceDays : null,
    unpricedBatches: sees.materials ? counts.unpricedBatches : null,
    unbookedSalaryMonths: sees.salaries ? counts.unbookedSalaryMonths : null,
  };
}

function openCounts(farmId: string, lockDate: string | null) {
  const isClosed = (date: string) => lockDate !== null && date <= lockDate;
  return {
    // A pending salary month is booked on its last day (openapi `OpenItemsDTO`).
    unbookedSalaryMonths: pendingSalaryMonths(farmId).filter((month) => isClosed(monthEnd(month)))
      .length,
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
    const farmId = askedFarmId(request) ?? '';
    const settings = settingsResponse(farmId);
    return settings ? ok(settings) : apiError(404, 'NOT_FOUND', 'Farm not found');
  }),

  // 3.16:58, :89-94: the Sahib only by default (owner Q340 b, BW4; the backend PATCH is owner only, AN-271),
  // optimistic lock, per-field validation; a value equal to the stored one changes nothing (no audit, 3.16:75).
  http.patch(`${env.apiBaseUrl}/v1/farm-settings`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER')
      return apiError(403, 'FORBIDDEN_SCOPE', 'Settings are written by the owner');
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
  // BR-08 (drift entry `pending`): the answer has the backend's `OpenItemsDTO` shape, summed over the farms.
  http.post(`${env.apiBaseUrl}/v1/farm-settings/lock-date/preview`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const body = previewBodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    const { farmIds, lockDate } = body.data;
    const items = farmIds.map((farmId) => openItems(farmId, lockDate, user.role));
    const sum = (key: keyof ReturnType<typeof openItems>) =>
      items.some((item) => item[key] === null)
        ? null
        : items.reduce((total, item) => total + (item[key] ?? 0), 0);
    return ok({
      openItems: {
        pendingWorkRows: sum('pendingWorkRows'),
        pendingAttendanceDays: sum('pendingAttendanceDays'),
        unpricedBatches: sum('unpricedBatches'),
        unbookedSalaryMonths: sum('unbookedSalaryMonths'),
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
      return [{ ...settingsResponse(id), openItems: openItems(id, lockDate, user.role) }];
    });
    return ok({ farms });
  }),
];
