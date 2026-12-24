import i18n from 'i18next';
import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS } from '../fixtures';
import {
  BASE_VARIETIES,
  VARIETIES,
  userVariety,
  varietyApiName,
  type VarietyRecord,
} from '../plantings';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, userFromRequest } from '../session';
import { nameKey } from '../names';
import { csvText, formulaSafe } from './exports';
import {
  byLine,
  csvRecords,
  farmScopedRecords,
  importBodyTooLarge,
  importCapRefusal,
  nameProblems,
  rowsRefusal,
  type ImportRowError,
  type ImportSkip,
} from './parties';

// Mock of «Reyestr › Sortlar» as openapi `/v1/varieties` at 82533ed (BW8b3): DTOs `VarietyResponseDTO`,
// `CreateVarietyRequestDTO`, `UpdateVarietyRequestDTO`. `GET /v1/varieties` is the one variety list: the registry tab and
// every planting picker read it (by id, owner Q230 a). The colour, usage and delete impact are not in the backend
// (BR-34, BR-30, BR-25): the mock keeps serving them (contractDrift `pending`, owner Q494 a) and keeps `color` in the
// row as a BR-34 extra and `overridesBase` as a BR-75 extra (owner Q499 b).
const v1 = `${env.apiBaseUrl}/v1`;
const ALL_ROLES: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'VIEWER',
  'AGRONOMIST',
  'OPERATOR',
];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md:58, footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];
/** The registry palette (P:9589): a colour write takes one of these. */
export const VARIETY_PALETTE = [
  '#16a34a',
  '#65a30d',
  '#0d9488',
  '#0ea5e9',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#475569',
] as const;

const RIPENINGS = ['SUMMER', 'LATE_SUMMER', 'AUTUMN'] as const;
const ripening = z.enum(RIPENINGS).nullable().optional();
/** openapi `storageMonthsMin` / `Max`: smallint, 0 or more. */
const MONTHS_MAX = 32767;
const months = z.number().int().min(0).max(MONTHS_MAX).nullable().optional();
const createSchema = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  productId: z.string(),
  name: z.string(),
  ripening,
  storageMonthsMin: months,
  storageMonthsMax: months,
});
const updateSchema = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  active: z.boolean().optional(),
  name: z.string().optional(),
  productId: z.string().optional(),
  ripening,
  storageMonthsMin: months,
  storageMonthsMax: months,
});
const colorSchema = z.object({ color: z.enum(VARIETY_PALETTE) });

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();

/**
 * BR-75 (owner Q499 b, Q229 a): a base sort whose ripening or storage months differ from its seed (P:7095-7110); a
 * value equal to the seed is no override (vault 3.10-registry.md:76).
 */
function overridesBase(variety: VarietyRecord) {
  const seed = BASE_VARIETIES.find((item) => item.key === variety.systemKey);
  return (
    seed !== undefined &&
    (variety.ripening !== seed.ripening ||
      variety.storageMonthsMin !== (seed.storage?.[0] ?? null) ||
      variety.storageMonthsMax !== (seed.storage?.[1] ?? null))
  );
}

/** The row as openapi `VarietyResponseDTO` (+ the BR-34 `color`, the BR-75 `overridesBase`): a base sort by its English name. */
const view = (variety: VarietyRecord) => ({
  id: variety.id,
  createdAt: variety.createdAt,
  updatedAt: variety.updatedAt,
  farmId: variety.farmId,
  systemKey: variety.systemKey,
  name: varietyApiName(variety),
  productId: variety.productId,
  ripening: variety.ripening,
  storageMonthsMin: variety.storageMonthsMin,
  storageMonthsMax: variety.storageMonthsMax,
  active: variety.active,
  color: variety.color,
  overridesBase: overridesBase(variety),
});

/** Base sorts in their seed order (P:7095-7110), then user sorts by creation (P:9931). */
const rank = (variety: VarietyRecord) => {
  const index = BASE_VARIETIES.findIndex((item) => item.key === variety.systemKey);
  return index < 0 ? BASE_VARIETIES.length : index;
};
const ordered = (rows: VarietyRecord[]) => rows.toSorted((a, b) => rank(a) - rank(b));

/**
 * «Bütün bağlar» (AN-5): the orchards' rows merged by product and name, active while any orchard has it on (as AN-210).
 * The product is matched across orchards by its system key, else its name (each orchard has its own product rows), so a
 * same-named sort of another product stays its own row (owner Q232 b, gate BG1a G-11).
 */
function merged(rows: VarietyRecord[]) {
  const byKey = new Map<string, ReturnType<typeof view>>();
  for (const row of rows) {
    const product = PRODUCTS.find((item) => item.id === row.productId);
    const key = `${product?.systemKey ?? product?.name ?? row.productId}|${varietyApiName(row)}`;
    const seen = byKey.get(key);
    byKey.set(key, seen ? { ...seen, active: seen.active || row.active } : view(row));
  }
  return [...byKey.values()];
}

/**
 * «A name the product already has, in any case» (openapi, rule 3.10.5-unique): a live sort of the product, on or off,
 * by its stored name (a base sort's English one: its az label is the app's check, owner Q498 a); an edit skips its own
 * row. Another product's sort of that name does not count (owner Q232 b: no suffix).
 */
const sameProductMatch = (farmId: string, productId: string, name: string, exceptId?: string) =>
  VARIETIES.find(
    (item) =>
      item.id !== exceptId &&
      isLive(item) &&
      item.farmId === farmId &&
      item.productId === productId &&
      nameKey(varietyApiName(item)) === nameKey(name),
  );

const tooShort = (name: string) =>
  name.length < 2
    ? apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } })
    : null;
// 3.10.5-unique; the backend sends no `details` yet (BR-26), the mock keeps the field and the row as a BR-26 extra.
const duplicateError = (existing: VarietyRecord) =>
  apiError(422, 'VALIDATION', 'Variety name exists for this product', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: { name: varietyApiName(existing), active: existing.active },
    },
  });
/** «Give both ends or neither, low <= high» (openapi, rule 3.10.5-storage). */
const storageError = (low: number | null, high: number | null) =>
  (low === null) !== (high === null) || (low !== null && high !== null && low > high)
    ? apiError(422, 'VALIDATION', 'Storage range', { rule: '3.10.5-storage' })
    : null;
const liveProduct = (farmId: string, productId: string) =>
  PRODUCTS.some((item) => item.id === productId && item.farmId === farmId && item.active);
const fkError = () => apiError(422, 'VALIDATION', 'Unknown product', { rule: '3.10.5-fk' });

const findVariety = (request: Request, id: unknown) =>
  VARIETIES.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));
const plantingsOf = (variety: VarietyRecord) =>
  db.plantings.filter((planting) => planting.varietyId === variety.id);

/** The product's shown name (owner Q449 a): a base product by its az label, a user one by its own. */
const productLabel = (product: (typeof PRODUCTS)[number]) =>
  product.systemKey
    ? i18n.getFixedT('az')(`registry.system.products.${product.systemKey}`, {
        defaultValue: product.name,
      })
    : product.name;
/** The sort's shown name (owner Q449 a, Q640 a): a base sort by its az label, a user one by its own. */
const shownName = (variety: VarietyRecord) =>
  variety.systemKey
    ? i18n.getFixedT('az')(`registry.system.varieties.${variety.systemKey}.name`, {
        defaultValue: varietyApiName(variety),
      })
    : variety.name;

// BR-101 (BF1c, owner Q250 a, Q233 b): the catalogue import on the template CSV of the owner's file (Q164 a,
// `sources/import-sablonlar/5-sortlar.csv`), the materials import's shape (BR-96).
const IMPORT_HEADER = ['Sort adı', 'Məhsul', 'Yetişmə', 'Saxlama'] as const;
/** The form's name limit (owner Q542 b: `NAME_MAX` 120). */
/** The record field each template column fills, as the backend names it beside the column. */
const IMPORT_FIELD: Record<string, string> = {
  'Sort adı': 'name',
  Məhsul: 'productId',
  Yetişmə: 'ripening',
  Saxlama: 'storageMonthsMin',
};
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
/**
 * Owner Q642 a: a month name stands for its season. The table is the builder's proposal in Q642, NOT from a source (the
 * owner confirms the bounds): İyun, İyul → Yay; Avqust → Yay sonu; Sentyabr, Oktyabr, Noyabr → Payız.
 */
const RIPENING_MONTHS = new Map<string, (typeof RIPENINGS)[number]>([
  ['iyun', 'SUMMER'],
  ['iyul', 'SUMMER'],
  ['avqust', 'LATE_SUMMER'],
  ['sentyabr', 'AUTUMN'],
  ['oktyabr', 'AUTUMN'],
  ['noyabr', 'AUTUMN'],
]);
/** «Yetişmə» (Q642 a): a season by its label («Yay», «Yay sonu», «Payız») or a month, any case; empty = none; else undefined. */
const importRipening = (text: string) => {
  if (text === '') return null;
  const az = i18n.getFixedT('az');
  const key = nameKey(text);
  return (
    RIPENINGS.find((item) => nameKey(az(`registry.catalog.varieties.ripening.${item}`)) === key) ??
    RIPENING_MONTHS.get(key)
  );
};
const STORAGE_TEXT = /^(\d+)(?:\s*-\s*(\d+))?(?:\s*ay)?$/;
/**
 * «Saxlama» (Q643 a): «5» / «5 ay» = 5-5, «4-6» / «4-6 ay» = 4-6 (the export's own form reads back), whole months up to
 * the contract's smallint and the form's rule 3.10.5-storage (low <= high); empty = none; anything else null.
 */
const importStorage = (text: string) => {
  if (text === '') return { low: null, high: null };
  const match = STORAGE_TEXT.exec(nameKey(text));
  if (!match) return null;
  const low = Number(match[1]);
  const high = Number(match[2] ?? match[1]);
  return low <= MONTHS_MAX && high <= MONTHS_MAX && !storageError(low, high) ? { low, high } : null;
};
/** «Məhsul»: an active product of the farm (the contract's `productId` rule) by its stored name or shown label. */
const importProduct = (farmId: string, text: string) =>
  PRODUCTS.find(
    (item) =>
      liveProduct(farmId, item.id) &&
      [item.name, productLabel(item)].some((name) => nameKey(name) === nameKey(text)),
  );
/**
 * A sort the product holds, on or off (AN-11, the form's rule): its stored name (`sameProductMatch`), or a base sort's
 * shown label or chip (owner Q498 a, Q640 a).
 */
const heldSort = (farmId: string, productId: string, name: string) =>
  sameProductMatch(farmId, productId, name) ??
  VARIETIES.find(
    (item) =>
      item.systemKey !== null &&
      isLive(item) &&
      item.farmId === farmId &&
      item.productId === productId &&
      [shownName(item), item.name].some((shown) => nameKey(shown) === nameKey(name)),
  );

/**
 * BR-101: every row checked first (name 2 .. 120, the same name and product on an earlier line, the product an active
 * product of the farm, «Yetişmə» Q642 a, «Saxlama» Q643 a), all broken rows under 422 `IM-rows`; then a sort the product
 * holds is skipped EXISTS (owner Q160 b: never filled). A new row is a user sort with the palette colour of its name.
 */
function planVarietyImport(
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
  const errors: ImportRowError[] = [...scope.errors];
  const rows: {
    line: number;
    name: string;
    productId: string;
    ripening: VarietyRecord['ripening'];
    low: number | null;
    high: number | null;
  }[] = [];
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
    const [name = '', productText = '', ripenText = '', keepText = ''] = record.cells.map((cell) =>
      cell.trim(),
    );
    const refuse = (column: string, code: string, message: string) =>
      errors.push({ line, column, code, field: IMPORT_FIELD[column] ?? '', message });
    const product = productText ? importProduct(farmId, productText) : undefined;
    const fileKey = `${product?.id ?? nameKey(productText)}|${nameKey(name)}`;
    for (const { code, message } of nameProblems(name, seen.has(fileKey))) {
      refuse('Sort adı', code, message);
    }
    seen.add(fileKey);
    if (!product) {
      refuse('Məhsul', 'PRODUCT_INVALID', 'An active product of this farm by its name');
    }
    const season = importRipening(ripenText);
    if (season === undefined)
      refuse('Yetişmə', 'VALUE_INVALID', 'Not a season (Yay, Yay sonu, Payız) or a month');
    const storage = importStorage(keepText);
    if (!storage)
      refuse(
        'Saxlama',
        'VALUE_INVALID',
        'Whole months «5», «5 ay» or «4-6», low <= high (3.10.5-storage)',
      );
    if (
      errors.some((error) => error.line === line) ||
      !product ||
      season === undefined ||
      !storage
    ) {
      continue;
    }
    rows.push({ line, name, productId: product.id, ripening: season, ...storage });
  }
  const skipped: ImportSkip[] = [...scope.other];
  const fresh = rows.filter((row) => {
    const exists = heldSort(farmId, row.productId, row.name) !== undefined;
    if (exists) skipped.push({ line: row.line, name: row.name, reason: 'EXISTS' });
    return !exists;
  });
  // A refused file names its skipped lines too (BR-101), so the preview shows a held sort DƏYİŞİKSİZ, not YENİ.
  if (errors.length) return { refusal: rowsRefusal(errors, skipped) };
  return { fresh, skipped: byLine(skipped) };
}

export const varietiesHandlers = [
  // BR-102 (`_regExGo` P:14304-14311, P:14317-14318): the import template's columns + «Mənbə» («baza» / «əlavə») +
  // «Status», in the list order; a base sort with the farm's own ripening and storage, its name and product by their
  // shown labels (owner Q640 a); ripening as its label, storage «{min}-{max}» (Q643 a reads it back). No «əkmədən» rows:
  // a planting picks a catalogue sort by id (Q230 a). `farmId=all` = «Bütün bağlar»: each orchard's own rows with «Bağ»
  // last (owner Q645 a). A read: every reader of the catalogue (owner Q131 b).
  http.get(`${v1}/varieties/export`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const allFarms = askedFarmId(request) === null;
    const az = i18n.getFixedT('az');
    const body = farms.flatMap((farm) =>
      ordered(VARIETIES.filter((row) => row.farmId === farm.id && isLive(row))).map((row) => {
        const product = PRODUCTS.find((item) => item.id === row.productId);
        return [
          shownName(row),
          product ? productLabel(product) : '',
          row.ripening ? az(`registry.catalog.varieties.ripening.${row.ripening}`) : '',
          row.storageMonthsMin === null || row.storageMonthsMax === null
            ? ''
            : `${String(row.storageMonthsMin)}-${String(row.storageMonthsMax)}`,
          row.systemKey ? 'baza' : 'əlavə',
          row.active ? 'aktiv' : 'deaktiv',
          ...(allFarms ? [farm.name] : []),
        ];
      }),
    );
    const head = [...IMPORT_HEADER, 'Mənbə', 'Status', ...(allFarms ? ['Bağ'] : [])];
    return ok({
      fileName: `agri-reyestr-varieties-${todayIso()}.csv`,
      content: csvText([head, ...body].map((line) => line.map(formulaSafe))),
      rowCount: body.length,
    });
  }),

  // BR-101: a dry run reports, a write is all or nothing (owner Q160 b); the catalogue writers of one orchard.
  http.post(`${v1}/imports/varieties`, async ({ request }) => {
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
    const plan = planVarietyImport(body.data, userFromRequest(request)?.farms ?? []);
    if ('refusal' in plan) return plan.refusal;
    const { fresh, skipped } = plan;
    const dryRun = body.data.dryRun === true;
    if (dryRun || !fresh.length) return ok({ dryRun, created: fresh.length, skipped });
    for (const row of fresh) {
      VARIETIES.push({
        ...userVariety(body.data.farmId, row.productId, row.name),
        ripening: row.ripening,
        storageMonthsMin: row.low,
        storageMonthsMax: row.high,
      });
    }
    return ok({ dryRun: false, created: fresh.length, skipped });
  }),

  // The orchard's sorts (S10:57); `farmId=all` = the merge of the held orchards. The mock keeps its seed order (base
  // sorts as P:7095-7110, then user sorts by creation): the planting pickers read it as sent (D-1); the backend orders
  // by name and the registry tab orders itself.
  http.get(`${v1}/varieties`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const asked = askedFarmId(request);
    if (asked) {
      const rows = ordered(VARIETIES.filter((item) => item.farmId === asked));
      return paged(listed(request, rows, varietyApiName).map(view), request);
    }
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    return paged(
      merged(ordered(VARIETIES.filter((item) => held.has(item.farmId) && isLive(item)))),
      request,
    );
  }),

  // From «Yeni sort» and the planting drawer «Digər sort…» (AN-33): the name as typed (owner Q232 b).
  http.post(`${v1}/varieties`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, productId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the variety it created» (openapi).
    const retry = VARIETIES.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry), 201);
    if (!liveProduct(farmId, productId)) return fkError();
    const name = body.data.name.trim();
    const bad = tooShort(name);
    if (bad) return bad;
    const low = body.data.storageMonthsMin ?? null;
    const high = body.data.storageMonthsMax ?? null;
    const storage = storageError(low, high);
    if (storage) return storage;
    const existing = sameProductMatch(farmId, productId, name);
    if (existing) return duplicateError(existing);
    const created: VarietyRecord = {
      ...userVariety(farmId, productId, name),
      ripening: body.data.ripening ?? null,
      storageMonthsMin: low,
      storageMonthsMax: high,
    };
    VARIETIES.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created), 201);
  }),

  // A base sort keeps its name and product (422 3.10.5-system); storage is checked with the stored other end.
  http.patch(`${v1}/varieties/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findVariety(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Variety not found');
    }
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Variety was changed by someone else');
    }
    const { active, name: typedName, productId } = body.data;
    if (current.systemKey && (typedName !== undefined || productId !== undefined)) {
      return apiError(422, 'VALIDATION', 'Base variety', { rule: '3.10.5-system' });
    }
    const name = typedName?.trim() ?? current.name;
    const bad = tooShort(name);
    if (bad) return bad;
    const product = productId ?? current.productId;
    if (productId !== undefined && !liveProduct(current.farmId, product)) return fkError();
    const low =
      body.data.storageMonthsMin === undefined
        ? current.storageMonthsMin
        : body.data.storageMonthsMin;
    const high =
      body.data.storageMonthsMax === undefined
        ? current.storageMonthsMax
        : body.data.storageMonthsMax;
    const storage = storageError(low, high);
    if (storage) return storage;
    if (typedName !== undefined || productId !== undefined) {
      const existing = sameProductMatch(current.farmId, product, name, current.id);
      if (existing) return duplicateError(existing);
    }
    Object.assign(current, {
      name,
      productId: product,
      ripening: body.data.ripening === undefined ? current.ripening : body.data.ripening,
      storageMonthsMin: low,
      storageMonthsMax: high,
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt),
    });
    return ok(view(current));
  }),

  // One colour per sort name for the organisation (owner Q228 a, planned): every held orchard's sort of that name.
  http.put(`${v1}/varieties/:id/color`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    if ((userFromRequest(request)?.farmIds.length ?? 0) > 0) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'A colour is set by a caller who covers every farm');
    }
    const body = colorSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    for (const item of VARIETIES) {
      if (held.has(item.farmId) && item.name === current.name) {
        Object.assign(item, { color: body.data.color, updatedAt: nextStamp(item.updatedAt) });
      }
    }
    return ok(view(current));
  }),

  // B3 (owner Q230 b): a sort plantings hold is soft-deleted (they keep its id and name), a free one removed. 200 with
  // the row as it was deleted (openapi); a base sort is never deleted (422 R-33).
  http.delete(`${v1}/varieties/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Variety not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base variety', { rule: 'R-33' });
    const deleted = view(current);
    if (plantingsOf(current).length > 0) softDelete(current);
    else VARIETIES.splice(VARIETIES.indexOf(current), 1);
    return ok(deleted);
  }),

  http.get(`${v1}/varieties/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    return ok({ linkedCount: plantingsOf(current).length });
  }),

  // «Əkmə qeydləri» of the detail (P:9879-9881): plantings of this sort and their kvartals, by id (Q230 a).
  http.get(`${v1}/varieties/:id/usage`, async ({ request, params }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const current = findVariety(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Variety not found');
    const plantings = plantingsOf(current);
    return ok({
      plantings: plantings.length,
      parcels: new Set(plantings.map((planting) => planting.parcelId)).size,
    });
  }),
];
