import { http } from 'msw';
import { z } from 'zod';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FARM_SETTINGS } from '../fixtures';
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
    const settings = FARM_SETTINGS[farmId];
    return settings ? ok(settings) : apiError(404, 'NOT_FOUND', 'Farm not found');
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
