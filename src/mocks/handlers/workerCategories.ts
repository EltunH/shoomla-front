import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import {
  EMPLOYEES,
  staffName,
  WORKER_CATEGORIES,
  type PaySchedule,
  type WorkerCategoryRecord,
} from '../fieldWork';
import { settingOf } from '../fixtures';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, seesMoney, userFromRequest } from '../session';
import { categoryBalance } from './finance';
import { csvText, formulaSafe } from './exports';
import { csvRecords, farmScopedRecords, importBodyTooLarge, importCapRefusal } from './parties';
import { nameKey } from '../names';

// Mock of `/v1/worker-categories` as openapi at 82533ed (BW8b4: DTOs `WorkerCategoryResponseDTO`,
// `CreateWorkerCategoryRequestDTO`, `UpdateWorkerCategoryRequestDTO`; the records keep `kind` / `schedule` the other
// mocks read, the API answers `payType` / `paySchedule`; the live relations `entryCount` / `balance` stay as BR-30 /
// BR-25 extras, the delete impact keeps being served, owner Q494 a). Built first in S3 RS2 (AN-253 .. AN-256), planned
// on the «Tövsiyəm» line of owner Q312 .. Q320 and
// the backend vault 3.10-registry.md: rights :51-52 (read: Sahib, Mühasib, Menecer, Baxış, Operator's form read without
// money ²; write: Sahib Y D S, Menecer Y D, Mühasib —), `ptype` fixed on an edit :77 (no kind in a PATCH), rate > 0 and
// rateF > 0 or empty :91, the name unique per orchard among live rows :93 (422 `3.10.5-unique`; owner Q318 a adds the
// orchard's named staff, AN-255), delete rule B3 (OWNER-QERARLAR.md:482): a wage balance blocks (422
// `3.10.5-balance`), work lines warn and soft-delete, nothing linked deletes. One list feeds the registry tab and the
// crew pickers (the pickers read `active` and `kind`).
const v1 = `${env.apiBaseUrl}/v1`;
const READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'OPERATOR',
  'VIEWER',
  'AGRONOMIST',
];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER'];
/** A pay schedule is the owner's to change (BE `writesPaySchedules`, worker-category.service.ts:222-225). */
const SCHEDULE_WRITERS: readonly Role[] = ['OWNER'];

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A real calendar day (owner Q315 a): «2026-13-32» is refused. */
const isRealDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    ISO_DAY.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
  );
};
const scheduleSchema = z
  .union([
    z.object({ everyDays: z.number(), startOn: z.string() }).strict(),
    z.object({ weekdays: z.array(z.number()) }).strict(),
  ])
  .nullable();
const payPeriodSchema = z
  .object({ farmId: z.string(), period: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']).nullable() })
  .strict();
const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
  payType: z.enum(['DAILY', 'MONTHLY']),
  rate: z.number().int().nullable().optional(),
  rateFemale: z.number().int().nullable().optional(),
  paySchedule: scheduleSchema.optional(),
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  payType: z.enum(['DAILY', 'MONTHLY']).optional(),
  rate: z.number().int().nullable().optional(),
  rateFemale: z.number().int().nullable().optional(),
  active: z.boolean().optional(),
  paySchedule: scheduleSchema.optional(),
});

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const fieldError = (field: string, message: string) =>
  apiError(422, 'VALIDATION', message, { details: { field } });

const scheduleError = (field: string, extra: Record<string, unknown> = {}) =>
  apiError(422, 'VALIDATION', 'Pay schedule', {
    rule: '3.10.5-pay-schedule',
    details: { field, ...extra },
  });
const dayShift = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * The schedule as stored (AN-254; openapi T-8.3a, BE worker-category.service.ts:214-243): every 1..60 whole days from a
 * real first day between the farm's today − 366 and today + N (the device's day here), or at least one weekday 0..6
 * (sorted, once each); null = the general schedule. A 422 rule 3.10.5-pay-schedule otherwise.
 */
function scheduleOf(raw: z.infer<typeof scheduleSchema>): PaySchedule | null | Response {
  if (!raw) return null;
  if ('everyDays' in raw) {
    const { everyDays, startOn } = raw;
    if (!Number.isInteger(everyDays) || everyDays < 1 || everyDays > 60) {
      return scheduleError('paySchedule.everyDays');
    }
    const today = todayIso();
    const min = dayShift(today, -366);
    const max = dayShift(today, everyDays);
    if (!isRealDay(startOn) || startOn < min || startOn > max) {
      return scheduleError('paySchedule.startOn', { min, max });
    }
    return { mode: 'EVERY_N', everyDays, startDate: startOn };
  }
  const weekdays = [...new Set(raw.weekdays)].toSorted((a, b) => a - b);
  if (
    weekdays.length === 0 ||
    weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
  ) {
    return scheduleError('paySchedule.weekdays');
  }
  return { mode: 'WEEKDAYS', weekdays };
}

/** The API shape of a stored schedule (openapi `PayEveryDaysDTO` | `PayWeekdaysDTO`). */
const apiSchedule = (schedule: PaySchedule | null) =>
  !schedule
    ? null
    : schedule.mode === 'EVERY_N'
      ? { everyDays: schedule.everyDays, startOn: schedule.startDate }
      : { weekdays: schedule.weekdays };

/** The schedule is the Owner's, the role that writes the farm's settings (W8-49 c): 403 naming only the field. */
const scheduleForbidden = () =>
  apiError(403, 'FORBIDDEN_SCOPE', "Pay schedule is the owner's", {
    rule: '3.10.5-pay-schedule',
    details: { field: 'paySchedule' },
  });
const isOwner = (request: Request) => userFromRequest(request)?.role === 'OWNER';

/**
 * A live category or a live person of the orchard with the same folded name (3.10-registry.md:93; owner Q318 a, AN-255:
 * one name space for the crew pickers, as the staff side, Q304 a). `kind` tells the plan drawer whether the existing
 * one can go into a crew line.
 */
function clashOf(farmId: string, name: string, exceptId?: string) {
  const key = nameKey(name);
  const category = WORKER_CATEGORIES.find(
    (item) =>
      item.farmId === farmId && item.id !== exceptId && isLive(item) && nameKey(item.name) === key,
  );
  if (category) {
    return { id: category.id, name: category.name, active: category.active, kind: 'CATEGORY' };
  }
  const person = EMPLOYEES.find(
    (item) => item.farmId === farmId && isLive(item) && nameKey(staffName(item)) === key,
  );
  return person
    ? { id: person.id, name: staffName(person), active: person.active, kind: 'PERSON' }
    : null;
}
const clashError = (existing: NonNullable<ReturnType<typeof clashOf>>) =>
  apiError(422, 'VALIDATION', 'Worker category name exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing },
  });

/** Live work lines with the category in the crew (P:9896: «iş qeydi»). */
const workEntriesOf = (id: string) =>
  db.workEntries.filter(
    (entry) => entry.status !== 'CANCELLED' && entry.crew.some((line) => line.categoryId === id),
  ).length;

/** (mock) Any record that names the category: work lines, attendance, payments. Such a row is soft-deleted (B3). */
const isUsed = (id: string) =>
  JSON.stringify([db.workEntries, db.attendanceDays, db.payments]).includes(`"${id}"`);

/**
 * The row as openapi `WorkerCategoryResponseDTO`: the rates only to a finance reader (the keys are left out otherwise,
 * 04 §4.5.1), and the live relations as BR-30 / BR-25 extras (the balance only to a finance reader).
 */
function view(row: WorkerCategoryRecord, request: Request) {
  const money = seesMoney(request);
  return {
    id: row.id,
    createdAt: row.createdAt ?? row.updatedAt,
    updatedAt: row.updatedAt,
    farmId: row.farmId,
    name: row.name,
    payType: row.kind,
    ...(money ? { rate: row.rate, rateFemale: row.rateFemale } : {}),
    active: row.active,
    paySchedule: apiSchedule(row.schedule),
    payPeriod: row.payPeriod ?? null,
    entryCount: workEntriesOf(row.id),
    ...(money ? { balance: categoryBalance(row) } : {}),
  };
}

const findCategory = (request: Request, id: unknown) =>
  WORKER_CATEGORIES.find(
    (item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId),
  );

/**
 * Rates: rate > 0, rateF > 0 or none (3.10-registry.md:91; openapi rule 3.10.5-rate); neither above `RATE_MAX`
 * (openapi `maximum` 100 000 000, a DTO 422 VALIDATION on the field; FX5b-14).
 */
function ratesOf(rate: number | null | undefined, rateFemale: number | null | undefined) {
  if (!rate || rate <= 0) return fieldError('rate', 'Rate must be > 0');
  if (rate > RATE_MAX) return fieldError('rate', 'Rate must not be greater than 100000000');
  if (rateFemale !== null && rateFemale !== undefined && rateFemale <= 0) {
    return fieldError('rateFemale', 'Rate must be > 0');
  }
  if ((rateFemale ?? 0) > RATE_MAX) {
    return fieldError('rateFemale', 'Rate must not be greater than 100000000');
  }
  return { rate, rateFemale: rateFemale ?? null };
}

// BR-99 (BF1b, owner Q250 a): the catalogue import on the template CSV of the owner's file (Q164 a,
// `sources/import-sablonlar/3-gunemuzd-kateqoriyalari.csv`), the materials import's shape (BR-96).
const IMPORT_HEADER = ['Kateqoriya adı', 'Kişi ₼/gün', 'Qadın ₼/gün'] as const;
/** The form's name limit (owner Q542 b: `NAME_MAX` 120). */
const IMPORT_NAME_MAX = 120;
/** The contract's rate limit, qepik (`CreateWorkerCategoryRequestDTO.rate` 1 .. 100 000 000). */
const RATE_MAX = 100_000_000;
const importSchema = z.object({
  farmId: z.string().min(1),
  csv: z.string(),
  dryRun: z.boolean().optional(),
});
const importFormat = (line: number, message: string) =>
  apiError(422, 'VALIDATION', message, {
    rule: 'IM-format',
    details: { errors: [{ line, message }] },
  });
/** A manat cell in qepik (P:9488 `_pnum`: «22,5» = 2250): empty = null; not a number or below 0 = NaN. */
const importQepik = (cell: string) => {
  if (cell === '') return null;
  const value = Number(cell.replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : Number.NaN;
};

/**
 * BR-99: every row checked first (name 2 .. 120, a name an earlier line holds, a name a person of the orchard holds
 * (owner Q318 a one name space, Q650 a), the men's rate required and 0.01 .. 1 000 000 ₼ (Q641 a, rule 3.10.5-rate),
 * the women's rate a number up to the same limit, 0 = none), all broken rows under 422 `IM-rows`; then a name a live
 * category of the orchard holds (on or off) is skipped EXISTS (owner Q160 b: never filled). A new row is DAILY on the
 * farm's general schedule (P:9531).
 */
function planWorkerImport(
  { farmId, csv }: z.infer<typeof importSchema>,
  farms: readonly { id: string; name: string }[],
) {
  const capped = importCapRefusal(csv);
  if (capped) return { refusal: capped };
  const parsed = csvRecords(csv.startsWith('﻿') ? csv.slice(1) : csv);
  if (!parsed) return { refusal: importFormat(1, 'A quoted cell is never closed') };
  // Owner Q651 a: the «Bağ» column of a «Bütün bağlar» file; another orchard's rows skipped OTHER_FARM.
  const scope = farmScopedRecords(parsed, IMPORT_HEADER.length, farmId, farms);
  if ('refusal' in scope) return scope;
  const { records } = scope;
  if (records[0]?.cells.map((cell) => cell.trim()).join(';') !== IMPORT_HEADER.join(';')) {
    return {
      refusal: importFormat(
        1,
        `The first line must be the template’s header: ${IMPORT_HEADER.join(';')}`,
      ),
    };
  }
  const errors: { line: number; column: string; message: string }[] = [...scope.errors];
  const rows: { line: number; name: string; rate: number; rateFemale: number | null }[] = [];
  const seen = new Set<string>();
  for (const record of records.slice(1)) {
    if (record.cells.every((cell) => cell.trim() === '')) continue;
    if (record.cells.length !== IMPORT_HEADER.length) {
      return {
        refusal: importFormat(
          record.line,
          `The line has ${record.cells.length} cells; the template has ${IMPORT_HEADER.length}`,
        ),
      };
    }
    const { line } = record;
    const [name = '', rateText = '', femaleText = ''] = record.cells.map((cell) => cell.trim());
    const refuse = (column: string, message: string) => errors.push({ line, column, message });
    const clash = clashOf(farmId, name);
    if (name.length < 2) refuse('Kateqoriya adı', 'A category has a name of at least 2 characters');
    else if (name.length > IMPORT_NAME_MAX) {
      refuse('Kateqoriya adı', `At most ${IMPORT_NAME_MAX} characters`);
    } else if (seen.has(nameKey(name)))
      refuse('Kateqoriya adı', 'An earlier line has the same name');
    else if (clash?.kind === 'PERSON')
      refuse('Kateqoriya adı', 'A person of the farm has this name');
    seen.add(nameKey(name));
    const rate = importQepik(rateText);
    const rateFemale = importQepik(femaleText);
    if (rate === null) refuse('Kişi ₼/gün', 'Required for a day-paid category (3.10.5-rate)');
    else if (Number.isNaN(rate)) refuse('Kişi ₼/gün', 'Not a number of at least 0');
    else if (rate < 1 || rate > RATE_MAX) refuse('Kişi ₼/gün', 'Rate must be 0.01 .. 1 000 000');
    if (Number.isNaN(rateFemale)) refuse('Qadın ₼/gün', 'Not a number of at least 0');
    else if (rateFemale !== null && rateFemale > RATE_MAX) {
      refuse('Qadın ₼/gün', 'Rate must be 0.01 .. 1 000 000');
    }
    if (errors.some((error) => error.line === line) || rate === null) continue;
    rows.push({ line, name, rate, rateFemale: rateFemale || null });
  }
  const skipped: { line: number; name: string; reason: 'EXISTS' | 'OTHER_FARM' }[] = [
    ...scope.other,
  ];
  const fresh = rows.filter((row) => {
    const exists = clashOf(farmId, row.name)?.kind === 'CATEGORY';
    if (exists) skipped.push({ line: row.line, name: row.name, reason: 'EXISTS' });
    return !exists;
  });
  // A refused file names its skipped lines too (BR-99), so the preview shows a held name DƏYİŞİKSİZ, not YENİ.
  if (errors.length) {
    return {
      refusal: apiError(
        422,
        'VALIDATION',
        `${errors.length} row(s) break a rule; nothing was written`,
        { rule: 'IM-rows', details: { errors, skipped } },
      ),
    };
  }
  return { fresh, skipped };
}

/** A qepik figure as the file writes it: manat, «.» decimals, values > 0 only. */
const fileManat = (qepik: number | null) => (qepik ? String(qepik / 100) : '');

export const workerCategoriesHandlers = [
  // BR-100 (`_regExGo` P:14298-14300, P:14317-14318): the import template's columns + «Mənbə» («əlavə»: every row is
  // the orchard's own) + «Status»; the rates only to a finance reader (as the list); `farmId=all` = «Bütün bağlar»: each
  // orchard's own rows with «Bağ» last (owner Q645 a, Q313 a). A read: every reader of the catalogue (owner Q131 b).
  http.get(`${v1}/worker-categories/export`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const allFarms = askedFarmId(request) === null;
    const money = seesMoney(request);
    const body = farms.flatMap((farm) =>
      WORKER_CATEGORIES.filter((row) => row.farmId === farm.id && isLive(row)).map((row) => [
        row.name,
        money ? fileManat(row.rate) : '',
        money ? fileManat(row.rateFemale) : '',
        'əlavə',
        row.active ? 'aktiv' : 'deaktiv',
        ...(allFarms ? [farm.name] : []),
      ]),
    );
    const head = [...IMPORT_HEADER, 'Mənbə', 'Status', ...(allFarms ? ['Bağ'] : [])];
    return ok({
      fileName: `agri-reyestr-workers-${todayIso()}.csv`,
      content: csvText([head, ...body].map((line) => line.map(formulaSafe))),
      rowCount: body.length,
    });
  }),

  // BR-99: a dry run reports, a write is all or nothing (owner Q160 b); the catalogue writers of one orchard.
  http.post(`${v1}/imports/worker-categories`, async ({ request }) => {
    const text = await request.text();
    const tooLarge = importBodyTooLarge(text);
    if (tooLarge) return tooLarge;
    const body = importSchema.safeParse(JSON.parse(text || 'null'));
    const denied = await guard(request, WRITERS, {
      module: 'registry',
      ...(body.data ? { farmId: body.data.farmId } : {}),
    });
    if (denied) return denied;
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const plan = planWorkerImport(body.data, userFromRequest(request)?.farms ?? []);
    if ('refusal' in plan) return plan.refusal;
    const { fresh, skipped } = plan;
    const dryRun = body.data.dryRun === true;
    if (dryRun || !fresh.length) return ok({ dryRun, created: fresh.length, skipped });
    const now = new Date().toISOString();
    for (const row of fresh) {
      WORKER_CATEGORIES.push({
        id: `wc-${body.data.farmId}-${crypto.randomUUID()}`,
        createdAt: now,
        farmId: body.data.farmId,
        name: row.name,
        kind: 'DAILY',
        rate: row.rate,
        rateFemale: row.rateFemale,
        active: true,
        systemKey: null,
        schedule: null,
        updatedAt: now,
      });
    }
    return ok({ dryRun: false, created: fresh.length, skipped });
  }),

  // The orchard's categories in registry order; no `farmId` = every held orchard («Bütün bağlar», AN-5); the crew
  // pickers read the same rows (`active`, `kind`); a deleted one is not listed, records keep its name (Q450 a).
  http.get(`${v1}/worker-categories`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const asked = askedFarmId(request);
    const farms = asked ? [asked] : (heldFarmsOf(request) ?? []).map((farm) => farm.id);
    const rows = farms.flatMap((farmId) =>
      WORKER_CATEGORIES.filter((item) => item.farmId === farmId),
    );
    return paged(
      listed(request, rows).map((row) => view(row, request)),
      request,
    );
  }),

  // «Yeni işçi kateqoriyası» (P:16551-16558): stamped with the form's orchard; a day-wage category (`kind` DAILY).
  http.post(`${v1}/worker-categories`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the category it created» (openapi).
    const retry = WORKER_CATEGORIES.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry, request), 201);
    const name = body.data.name.trim();
    if (name.length < 2) return fieldError('name', 'Name too short');
    const rates = ratesOf(body.data.rate, body.data.rateFemale);
    if (rates instanceof Response) return rates;
    if (body.data.paySchedule && !isOwner(request)) return scheduleForbidden();
    const schedule = scheduleOf(body.data.paySchedule ?? null);
    if (schedule instanceof Response) return schedule;
    const existing = clashOf(farmId, name);
    if (existing) return clashError(existing);
    const now = new Date().toISOString();
    const created: WorkerCategoryRecord = {
      id: `wc-${farmId}-${crypto.randomUUID()}`,
      createdAt: now,
      farmId,
      name,
      kind: body.data.payType,
      ...rates,
      active: true,
      systemKey: null,
      schedule,
      updatedAt: now,
    };
    WORKER_CATEGORIES.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created, request), 201);
  }),

  // The edit form and the status switch: name, rates, schedule (null = general), `active`; the kind never (:77).
  http.patch(`${v1}/worker-categories/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findCategory(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Worker category not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Worker category was changed by someone else');
    }
    // «The pay type never changes» (openapi, rule 3.10.4-5).
    if (body.data.payType !== undefined && body.data.payType !== current.kind) {
      return apiError(422, 'VALIDATION', 'Pay type is fixed', { rule: '3.10.4-5' });
    }
    const name = body.data.name?.trim() ?? current.name;
    if (name.length < 2) return fieldError('name', 'Name too short');
    const rates = ratesOf(
      body.data.rate === undefined ? current.rate : body.data.rate,
      body.data.rateFemale === undefined ? current.rateFemale : body.data.rateFemale,
    );
    if (rates instanceof Response) return rates;
    // «The stored one sent back is no change»; a different one is the Owner's (403, naming only the field).
    const sent = body.data.paySchedule;
    const unchanged =
      sent === undefined || JSON.stringify(sent) === JSON.stringify(apiSchedule(current.schedule));
    if (!unchanged && !isOwner(request)) return scheduleForbidden();
    const schedule = unchanged ? current.schedule : scheduleOf(sent);
    if (schedule instanceof Response) return schedule;
    const existing = clashOf(current.farmId, name, current.id);
    if (existing) return clashError(existing);
    Object.assign(current, {
      name,
      ...rates,
      schedule,
      active: body.data.active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current, request));
  }),

  // NOT IN BACKEND YET (owner Q707 a, AN-378, BR-149; P:9238-9244): the crew's own pay period over the general one, the
  // Kassa «Verəcək» chip. A pay schedule is the owner's (BE `writesPaySchedules`); equal to the general one, or null,
  // it is removed. The category's own schedule (AN-254) still dates its wages.
  http.put(`${v1}/worker-categories/:id/pay-period`, async ({ request, params }) => {
    const denied = await guard(request, SCHEDULE_WRITERS);
    if (denied) return denied;
    const body = payPeriodSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findCategory(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Worker category not found');
    }
    if (current.kind !== 'DAILY') {
      return apiError(422, 'VALIDATION', 'Only a day-paid category has a pay schedule', {
        rule: '3.10.5-pay-schedule',
      });
    }
    const { period } = body.data;
    current.payPeriod = period === settingOf(current.farmId, 'payPeriod') ? null : period;
    return ok({ id: current.id, farmId: current.farmId, period: current.payPeriod });
  }),

  // B3: an open wage balance blocks; a category any record names is soft-deleted, a free one removed.
  http.delete(`${v1}/worker-categories/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Worker category not found');
    }
    // The open-balance block is the mock's while BR-25 asks the backend (BW8b B4-20).
    const balance = categoryBalance(current);
    if (balance !== 0) {
      return apiError(422, 'VALIDATION', 'Open balance', {
        rule: '3.10.5-balance',
        details: { balance },
      });
    }
    // 200 with the row as it was deleted (openapi).
    const deleted = view(current, request);
    if (isUsed(current.id)) softDelete(current);
    else WORKER_CATEGORIES.splice(WORKER_CATEGORIES.indexOf(current), 1);
    return ok(deleted);
  }),

  http.get(`${v1}/worker-categories/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findCategory(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Worker category not found');
    const balance = categoryBalance(current);
    return ok({
      linkedCount: workEntriesOf(current.id),
      blocked: balance !== 0,
      balance: balance === 0 ? null : balance,
    });
  }),
];
