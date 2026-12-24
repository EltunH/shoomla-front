import { http } from '../journal';
import { z } from 'zod';
import { isSystemRole, type Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FARM_SETTINGS, SETTING_DEFAULTS, settingOf, USERS, type SettingKey } from '../fixtures';
import { apiError, ok } from '../respond';
import { askedFarmId, guard, holdsFarm, toggleOnRequest, userFromRequest } from '../session';
import { ACCOUNTS } from '../users';
import { pendingSalaryMonths } from './finance';

const lockBodySchema = z.object({
  farmId: z.string(),
  lockDate: z.string().nullable(),
  updatedAt: z.string(),
  reason: z.string().max(200).optional(),
  alsoFarms: z.array(z.object({ farmId: z.string(), updatedAt: z.string() })).optional(),
});

/** `ForwardLockDateRequestDTO`: never null, no reason (the contract guard refuses undeclared keys first). */
const forwardBodySchema = z.object({
  farmId: z.string(),
  lockDate: z.string(),
  updatedAt: z.string(),
  alsoFarms: z.array(z.object({ farmId: z.string(), updatedAt: z.string() })).optional(),
});

/** `SeeLockNoticeRequestDTO`. */
const seeNoticeSchema = z.object({ farmId: z.string(), at: z.string() });

/** `LockDatePreviewRequestDTO`: 1 .. 101 farms, each once. */
const previewBodySchema = z.object({
  farmIds: z
    .array(z.string())
    .min(1)
    .max(101)
    .refine((ids) => new Set(ids).size === ids.length),
  lockDate: z.string(),
});

/** `SetInitialInvestmentRequestDTO`: qəpik 0 .. 100000000000. */
const initialInvestmentSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  amount: z.number().int().min(0).max(100_000_000_000),
});

/** Finance READ (BE rbac-matrix.ts: Sahib, Mühasib FULL, Menecer READ, Baxış READ_EXPORT). */
const FINANCE_READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];

/** `PUT /v1/farm-settings/salary-start` body (AN-273): a real `YYYY-MM`. */
const salaryStartSchema = z.object({
  farmId: z.string(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

const whole = (min: number, max: number) => z.number().int().min(min).max(max);
/**
 * `PATCH /v1/farm-settings` (`UpdateFarmSettingsRequestDTO`): one or more fields in the backend's ranges. The dose, norm,
 * fuel, lease and wage fields are never null (owner Q516 a, Q517 a); null = back to the default / base for the others
 * (Q337 a, BR-06, BR-07).
 */
const patchFields = {
  normPct: whole(1, 99),
  dosePct: whole(1, 1000),
  fuelTolPct: whole(0, 100),
  leaseWarnDays: whole(1, 366),
  wagePayPeriod: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']),
  wagePayWeekday: whole(0, 6),
  terminologyL2: z.string().max(60).nullable(),
  terminologyL3: z.string().max(60).nullable(),
  defaultStartPoint: z.string().max(200).nullable(),
  defaultRowSpacingCm: whole(1, 10_000).nullable(),
  taraWarnDays: whole(1, 366).nullable(),
  lotWarnDays: whole(1, 366).nullable(),
  belowNormWindowDays: z
    .union([z.literal(0), z.literal(1), z.literal(7), z.literal(30)])
    .nullable(),
};
type PatchKey = keyof typeof patchFields;
/** The mock keeps the wage schedule under its own names (`payPeriod`, `payDay`). */
const STORED_AS: Partial<Record<PatchKey, string>> = {
  wagePayPeriod: 'payPeriod',
  wagePayWeekday: 'payDay',
};

/** openapi `FarmSettingsDefaultsDTO`: the five defaults the placeholders read. */
function defaultsAnswer() {
  const { defaultRowSpacingCm, dosePct, normPct, leaseWarnDays, taraWarnDays } = SETTING_DEFAULTS;
  return { defaultRowSpacingCm, dosePct, normPct, leaseWarnDays, taraWarnDays };
}

/**
 * GET answer: `FarmSettingsResponseDTO`, every value as the backend reads it (stored, else the default). The mock keeps its own field names inside (`payPeriod`, `payDay`, `salaryStart`). The lock notice of a
 * delegate's forward move goes to the owner only (Z-20, BE farm-settings.service.ts:497-507; null to every other role).
 */
export function settingsResponse(farmId: string, role?: string) {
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
    lockNotice: role === 'OWNER' ? noticeOf(row.lockNotice) : null,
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

/** The notice as the backend answers it: the delegate's name as the users list has it now. */
function noticeOf(notice: (typeof FARM_SETTINGS)[string]['lockNotice']) {
  if (!notice) return null;
  const byName = USERS.find((user) => user.id === notice.byUserId)?.name ?? '';
  return {
    byUserId: notice.byUserId,
    byName,
    at: notice.at,
    oldDate: notice.oldDate,
    newDate: notice.newDate,
  };
}

const SALARY_START_RULE = '3.16.5-salary-start';
/** BE settings.constant.ts:59 `salaryStartMonthsBack`. */
const SALARY_START_MONTHS_BACK = 36;

/** `YYYY-MM` moved by `months`. */
function shiftMonth(month: string, months: number) {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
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

const NO_COUNTS = { work: false, attendance: false, materials: false, salaries: false };

/** The last day of a `YYYY-MM` month. */
const monthEnd = (month: string) => {
  const [year = 0, number = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
};

/**
 * What a lock on `lockDate` leaves unfinished in the closed period (S16:169, `OpenItemsDTO`); zeros when the lock is
 * cleared; null for a count the role does not read.
 */
function openItems(farmId: string, lockDate: string | null, role: string) {
  // A role the Sahib created reads no count until the backend's open items follow its levels (group RE5).
  const sees = isSystemRole(role) ? SEES[role] : NO_COUNTS;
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

/** The orchards the user holds, not every demo farm for an empty `farmIds` (gate BG6 G-44). */
const inScope = holdsFarm;

export const farmSettingsHandlers = [
  http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
    if (!userFromRequest(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const farmId = askedFarmId(request) ?? '';
    const settings = settingsResponse(farmId, userFromRequest(request)?.role);
    if (!settings) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    return ok(settings);
  }),

  // 3.16:58, :89-94: the Sahib only by default (owner Q340 b, BW4; the backend PATCH is owner only, AN-271),
  // optimistic lock, per-field validation; a value equal to the stored one changes nothing (no audit, 3.16:75).
  http.patch(`${env.apiBaseUrl}/v1/farm-settings`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER')
      return apiError(403, 'FORBIDDEN_SCOPE', 'Settings are written by the owner');
    // An archived farm: 422 F09-1 (the route has no `@AllowsArchivedFarm`, owner decision 6a; BG1b G-41).
    const archived = await guard(request, ['OWNER']);
    if (archived) return archived;
    const body = (await request.json()) as Record<string, unknown>;
    const farmId = typeof body.farmId === 'string' ? body.farmId : '';
    const current = FARM_SETTINGS[farmId];
    if (!current) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    if (body.updatedAt !== current.updatedAt)
      return apiError(409, 'STALE_UPDATE', 'Settings changed meanwhile', { rule: '3.0.4' });
    const named = Object.keys(body).filter((key) => key !== 'farmId' && key !== 'updatedAt');
    if (named.length === 0)
      return apiError(422, 'VALIDATION', 'Name at least one setting to change', {
        rule: '3.16.5-empty',
      });
    const next = { ...current };
    for (const key of named) {
      // An unknown key (the lock date, a typo) is refused like the backend's whitelist (3.16.4 q.4).
      if (!Object.hasOwn(patchFields, key)) return validation('3.16.5', key);
      const parsed = patchFields[key as PatchKey].safeParse(body[key]);
      if (!parsed.success) return validation('3.16.5', key);
      const value = typeof parsed.data === 'string' ? parsed.data.trim() || null : parsed.data;
      Object.assign(next, { [STORED_AS[key as PatchKey] ?? key]: value });
    }
    const changed = (Object.keys(next) as (keyof typeof next)[]).some(
      (key) => next[key] !== current[key],
    );
    if (changed) FARM_SETTINGS[farmId] = { ...next, updatedAt: new Date().toISOString() };
    return ok(settingsResponse(farmId, user.role));
  }),

  // T-8.1a: the salary start month, the Sahib's only, written once (owner 25.10, `sources/wiki/log.md:204`; Regression
  // Checklist.md:455 «yalnız Sahib, bir dəfə»). As BE farm-settings.service.ts:415-469: a month already written answers
  // first (the same one 200 unchanged, another 409 DUPLICATE naming it), then the window: not after the orchard's
  // current month (owner Q342 a) nor more than 36 before it, 422 with `details {field, min, max}`.
  http.put(`${env.apiBaseUrl}/v1/farm-settings/salary-start`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER') return apiError(403, 'FORBIDDEN_SCOPE', 'Only the owner sets it');
    // An archived farm: 422 F09-1 (BE farm-settings.controller.ts:136-138 has no `@AllowsArchivedFarm`; BG2 G-7).
    const archived = await guard(request, ['OWNER']);
    if (archived) return archived;
    const body = salaryStartSchema.safeParse(await request.json());
    if (!body.success) return validation('3.16.5', 'month');
    const { farmId, month } = body.data;
    const current = FARM_SETTINGS[farmId];
    if (!current) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    const written = current.salaryStart?.month;
    if (written === month) return ok(settingsResponse(farmId, user.role));
    if (written)
      return apiError(
        409,
        'DUPLICATE',
        `The farm’s salary start month is written once: ${written}`,
        {
          rule: SALARY_START_RULE,
          details: { field: 'month', farmId, salaryStartMonth: written },
        },
      );
    const max = todayIso().slice(0, 7);
    const min = shiftMonth(max, -SALARY_START_MONTHS_BACK);
    if (month > max || month < min)
      return apiError(422, 'VALIDATION', `The salary start month is between ${min} and ${max}`, {
        rule: SALARY_START_RULE,
        details: { field: 'month', min, max },
      });
    const stamp = new Date().toISOString();
    FARM_SETTINGS[farmId] = {
      ...current,
      salaryStart: { month, setByName: user.name, setAt: stamp },
      updatedAt: stamp,
    };
    return ok(settingsResponse(farmId, user.role));
  }),

  // «İlkin sərmayə» (Y11, AN-113; BE farm-settings.service.ts:357-403, BW8d5): one farm's figure (null until written)
  // with the farm settings token, or for `all` the sum over the caller's farms (null when none wrote one), no token.
  // Finance READ to read; the figure itself is kept in `db.initialCapital` (the capex summary sums it too, BW8j).
  http.get(`${env.apiBaseUrl}/v1/farm-settings/initial-investment`, async ({ request }) => {
    // Finance READ on the asked farm (group RE5: the farm's level, not the role code).
    const denied = await guard(request, FINANCE_READERS, { module: 'finance' });
    if (denied) return denied;
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const farmId = askedFarmId(request);
    if (farmId === null) {
      const written = user.farms
        .map((farm) => db.initialCapital.get(farm.id))
        .filter((amount) => amount !== undefined);
      const amount = written.length ? written.reduce((sum, value) => sum + value, 0) : null;
      return ok({ farmId: null, amount, updatedAt: null });
    }
    const settings = FARM_SETTINGS[farmId];
    if (!settings) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    return ok({
      farmId,
      amount: db.initialCapital.get(farmId) ?? null,
      updatedAt: settings.updatedAt,
    });
  }),

  // The owner only; an unchanged amount 200 untouched (no token check); a changed one needs the settings token (409
  // STALE_UPDATE rule 3.0.4-1) and moves it. No cash, debt, maya or capex moves.
  http.put(`${env.apiBaseUrl}/v1/farm-settings/initial-investment`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER') return apiError(403, 'FORBIDDEN_SCOPE', 'Only the owner writes it');
    // An archived farm: 422 F09-1 (owner decision 6a).
    const archived = await guard(request, ['OWNER']);
    if (archived) return archived;
    const body = initialInvestmentSchema.safeParse(await request.json());
    if (!body.success) return validation('3.16.5', 'amount');
    const { farmId, updatedAt, amount } = body.data;
    const current = FARM_SETTINGS[farmId];
    if (!current) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    if (db.initialCapital.get(farmId) !== amount) {
      if (updatedAt !== current.updatedAt)
        return apiError(409, 'STALE_UPDATE', 'The settings were changed after you read them', {
          rule: '3.0.4-1',
        });
      db.initialCapital.set(farmId, amount);
      FARM_SETTINGS[farmId] = { ...current, updatedAt: new Date().toISOString() };
    }
    return ok({
      farmId,
      amount: db.initialCapital.get(farmId) ?? null,
      updatedAt: FARM_SETTINGS[farmId]?.updatedAt ?? current.updatedAt,
    });
  }),

  // AN-107, BR-08: the open items before the save, summed over the farms; for who may move the lock.
  http.post(`${env.apiBaseUrl}/v1/farm-settings/lock-date/preview`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const body = previewBodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    const { farmIds, lockDate } = body.data;
    if (
      farmIds.some((farmId) => !inScope(request, farmId)) ||
      (user.role !== 'OWNER' && !mayForward(request, user.id, farmIds))
    ) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action');
    }
    if (lockDate >= todayIso()) return validation('R-52-date', 'lockDate');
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

  // S16:164-169, S16:238-243: Sahib only (a delegate goes through `/forward`, Z-20); one transaction over the farm and
  // `alsoFarms`, each with its own token. The owner's write never touches the lock notice (BE `setLockDate`).
  http.put(`${env.apiBaseUrl}/v1/farm-settings/lock-date`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER')
      return apiError(403, 'FORBIDDEN_SCOPE', 'Only the owner moves the lock');
    const body = lockBodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    return setLock(request, user.role, body.data);
  }),

  // Z-20 (openapi `PUT /v1/farm-settings/lock-date/forward`, BE farm-settings.service.ts:260-351): the owner takes the
  // owner's path with no notice; anyone else needs the Sahib's grant (no grant or deactivated: 403 without a rule), the
  // farms in their scope (403); each farm's date before its today (422 R-52-date); a date before a farm's lock now is
  // 403 R-52-forward and no farm changes; the same date is left alone; a changed farm needs its token (409) and leaves
  // the owner a notice that keeps the first unseen old date (A → C, not B → C).
  http.put(`${env.apiBaseUrl}/v1/farm-settings/lock-date/forward`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const body = forwardBodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    if (user.role === 'OWNER') return setLock(request, user.role, body.data);
    const named = [body.data.farmId, ...(body.data.alsoFarms ?? []).map((farm) => farm.farmId)];
    if (!mayForward(request, user.id, named))
      return apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action');
    const { lockDate } = body.data;
    const targets = targetsOf(request, body.data);
    if (targets instanceof Response) return targets;
    if (lockDate >= todayIso()) return validation('R-52-date', 'lockDate');
    const back = targets.find(({ farmId: id }) => {
      const current = FARM_SETTINGS[id]?.lockDate ?? null;
      return current !== null && lockDate < current;
    });
    if (back) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Moving the lock earlier is the owner’s alone', {
        rule: 'R-52-forward',
        details: { field: 'lockDate', farmId: back.farmId },
      });
    }
    const changed = targets.filter(({ farmId: id }) => FARM_SETTINGS[id]?.lockDate !== lockDate);
    if (changed.some((target) => FARM_SETTINGS[target.farmId]?.updatedAt !== target.updatedAt)) {
      return apiError(409, 'STALE_UPDATE', 'Lock changed meanwhile', { rule: '3.0.4' });
    }
    const stamp = new Date().toISOString();
    for (const { farmId: id } of changed) {
      const current = FARM_SETTINGS[id];
      if (!current) continue;
      const unseen = current.lockNotice ?? null;
      FARM_SETTINGS[id] = {
        ...current,
        lockDate,
        updatedAt: stamp,
        lockNotice: {
          byUserId: user.id,
          at: stamp,
          oldDate: unseen ? unseen.oldDate : current.lockDate,
          newDate: lockDate,
        },
      };
    }
    const farms = targets.map(({ farmId: id }) => ({
      ...settingsResponse(id, user.role),
      openItems: openItems(id, lockDate, user.role),
    }));
    return ok({ farms });
  }),

  // Z-20 «Gördüm» (openapi `PUT /v1/farm-settings/lock-notice`, BE farm-settings.service.ts:477-494): the owner only;
  // cleared only while `at` is the notice read, else 409 and the notice stays; the settings token does not change.
  http.put(`${env.apiBaseUrl}/v1/farm-settings/lock-notice`, async ({ request }) => {
    const user = userFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (user.role !== 'OWNER')
      return apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action');
    const body = seeNoticeSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid body');
    const { farmId, at } = body.data;
    const current = FARM_SETTINGS[farmId];
    if (!current) return apiError(404, 'NOT_FOUND', 'Farm not found');
    if (!inScope(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm out of scope');
    if (current.lockNotice?.at !== at) {
      return apiError(
        409,
        'STALE_UPDATE',
        'The lock notice changed after you read it, or is already seen',
        {
          rule: '3.0.4',
        },
      );
    }
    FARM_SETTINGS[farmId] = { ...current, lockNotice: null };
    return ok(settingsResponse(farmId, user.role));
  }),
];

/**
 * Who but the Sahib moves the lock: the person grant (Z-20 b) or the role's «Dövrü bağlaya bilər» on every farm named
 * (owner Q489 a, group RE5), not when deactivated.
 */
function mayForward(request: Request, userId: string, farmIds: string[]) {
  const meta = ACCOUNTS[userId];
  if (!meta?.active) return false;
  return meta.periodLockDelegate || toggleOnRequest(request, 'finance.LOCK_PERIOD', farmIds);
}

type LockTarget = { farmId: string; updatedAt: string };

/** The farms of a lock PUT in farm id order, or the refusal (a farm named twice, unknown, outside the scope). */
function targetsOf(
  request: Request,
  { farmId, updatedAt, alsoFarms = [] }: LockTarget & { alsoFarms?: LockTarget[] | undefined },
): LockTarget[] | Response {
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
  return targets;
}

/** The owner's set / move / clear (S16:166): the token first, the date before today, a reason on a pull back. */
function setLock(request: Request, role: Role, body: z.infer<typeof lockBodySchema>) {
  const { lockDate, reason } = body;
  const targets = targetsOf(request, body);
  if (targets instanceof Response) return targets;
  // The token first: a pull back is judged against the dates the client saw (3.0.4).
  if (targets.some((target) => FARM_SETTINGS[target.farmId]?.updatedAt !== target.updatedAt)) {
    return apiError(409, 'STALE_UPDATE', 'Lock changed meanwhile', { rule: '3.0.4' });
  }
  if (lockDate !== null && lockDate >= todayIso()) return validation('R-52-date', 'lockDate');
  const isPullBack = targets.some(({ farmId: id }) => {
    const current = FARM_SETTINGS[id]?.lockDate ?? null;
    return current !== null && (lockDate === null || lockDate < current);
  });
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
    return [{ ...settingsResponse(id, role), openItems: openItems(id, lockDate, role) }];
  });
  return ok({ farms });
}
