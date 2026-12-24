import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS, STAMP } from '../fixtures';
import { MATERIALS, materialApiName, type MaterialSeed } from '../materials';
import { VARIETIES } from '../plantings';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm, userFromRequest } from '../session';
import { nameKey } from '../names';
import { unitTexts } from '../units';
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
import { isSimilar } from './tara';

// Mock of «Reyestr › Materiallar» as openapi `/v1/materials/catalog` at 82533ed (BW8b5): DTOs `MaterialResponseDTO`,
// `CreateMaterialRequestDTO`, `UpdateMaterialRequestDTO`. `GET /v1/materials/catalog` stays the one material list: the
// purchase drawer reads it (active rows) and the registry tab the same rows. The records keep the az name, the unit
// text, the category and the dose the other mocks read (D-1); the API answers the English name of a base row, the unit
// by id, `isPreparation` / `seedlingProductId` and thousandths. The stock relations are not in the backend (BR-56): the
// row keeps them as `stock` (an extra); the delete impact and the tara-like preview keep being served (contractDrift
// `pending`, BR-25, BR-08, owner Q494 a).
const v1 = `${env.apiBaseUrl}/v1`;
/** The catalogue is read with FINANCE READ (PMt:47) and written by the registry writers (owner Q201 a). */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** The list also by the Aqronom: the recommendation's preparations (backend `AGRONOMIST_NAME_READS` MATERIALS, AG4). */
const LIST_READERS: readonly Role[] = [...READERS, 'AGRONOMIST'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const doseUnitSchema = z.enum(['ML_PER_100L', 'G_PER_100L', 'L_PER_HA', 'KG_PER_HA']);
const days = z.number().int().min(0).max(3650).nullable().optional();
const fields = {
  name: z.string().max(200),
  unitId: z.string(),
  minQuantityMilli: z.number().int().min(0).nullable().optional(),
  isPreparation: z.boolean().optional(),
  phiDays: days,
  activeIngredient: z.string().max(200).nullable().optional(),
  doseNormMilli: z.number().int().min(1).nullable().optional(),
  doseUnit: doseUnitSchema.nullable().optional(),
  reiHandDays: days,
  reiMachineDays: days,
  washHours: z.number().int().min(0).max(87_600).nullable().optional(),
  seedlingProductId: z.string().nullable().optional(),
};
const createSchema = z.object({ clientUuid: z.string(), farmId: z.string(), ...fields });
const updateSchema = z.object({
  ...z.object(fields).partial().shape,
  farmId: z.string(),
  updatedAt: z.string(),
  active: z.boolean().optional(),
});

/** The label fields of a preparation (BE material.service.ts:299-320): only on `isPreparation`. */
const LABEL_FIELDS = [
  'phiDays',
  'activeIngredient',
  'doseNormMilli',
  'doseUnit',
  'reiHandDays',
  'reiMachineDays',
  'washHours',
] as const;

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const farmOfParcel = (parcelId: string) =>
  db.parcels.find((parcel) => parcel.id === parcelId)?.farmId;

/** The unit row a record's text names (mock `units.ts` `unitTexts`: its stored name or short, «L» = LITRE). */
const unitIdOf = (text: string) =>
  db.units.find((unit) => unitTexts(unit).includes(text))?.id ?? '';

/** The material's records in its orchard (owner Q258 a): live batches, field records by name, disposals. */
function recordsOf(material: MaterialSeed) {
  const batches = db.stockBatches.filter((batch) => batch.materialId === material.id);
  const live = batches.filter((batch) => batch.inStockMilli > 0);
  const field = db.fieldMaterials.filter(
    (item) => item.name === material.name && farmOfParcel(item.parcelId) === material.farmId,
  );
  const disposed = db.disposals.filter((item) => item.materialId === material.id);
  const sum = (rows: { quantityMilli: number }[]) =>
    rows.reduce((total, row) => total + row.quantityMilli, 0);
  const leftMilli = live.reduce((total, batch) => total + batch.inStockMilli, 0) + sum(field);
  return {
    batchCount: batches.length,
    leftMilli,
    recordCount: batches.length + field.length + disposed.length,
    stock: {
      batchCount: live.length + field.length + disposed.length,
      totalMilli: leftMilli + sum(disposed),
      states: { IN_FIELD: field.length, IN_STOCK: live.length, UNUSABLE: disposed.length },
    },
  };
}

/** The row as openapi `MaterialResponseDTO`, plus the BR-56 `stock` extra. */
function view(material: MaterialSeed) {
  return {
    id: material.id,
    createdAt: material.createdAt ?? STAMP,
    updatedAt: material.updatedAt ?? STAMP,
    farmId: material.farmId,
    systemKey: material.systemKey ?? null,
    name: materialApiName(material),
    unitId: unitIdOf(material.unit),
    minQuantityMilli: material.minStockMilli ?? null,
    isPreparation: material.category === 'AGROCHEMICAL',
    phiDays: material.phiDays ?? null,
    activeIngredient: material.activeIngredient ?? null,
    doseNormMilli: material.dose?.normMilli ?? null,
    doseUnit: material.dose?.unit ?? null,
    reiHandDays: material.reEntryHandDays ?? null,
    reiMachineDays: material.reEntryMachineDays ?? null,
    washHours: material.washHours ?? null,
    seedlingProductId: material.category === 'SEEDLING' ? (material.productId ?? null) : null,
    active: material.active ?? true,
    stock: recordsOf(material).stock,
  };
}
type View = ReturnType<typeof view>;
type Next = Omit<View, 'id' | 'createdAt' | 'updatedAt' | 'farmId' | 'systemKey' | 'stock'>;

/** «Bütün bağlar» (AN-5): the held orchards' rows merged by name; on while any orchard has it on; stock summed. */
function merged(rows: MaterialSeed[]) {
  const byName = new Map<string, View>();
  for (const row of rows) {
    const own = view(row);
    const seen = byName.get(row.name);
    if (!seen) {
      byName.set(row.name, own);
      continue;
    }
    const states = Object.fromEntries(
      Object.entries(seen.stock.states).map(([key, count]) => [
        key,
        count + own.stock.states[key as keyof View['stock']['states']],
      ]),
    ) as View['stock']['states'];
    byName.set(row.name, {
      ...seen,
      active: seen.active || own.active,
      stock: {
        batchCount: seen.stock.batchCount + own.stock.batchCount,
        totalMilli: seen.stock.totalMilli + own.stock.totalMilli,
        states,
      },
    });
  }
  return [...byName.values()];
}

/** Base rows first in their seed order, then user rows by creation (P:9772). */
const ordered = (rows: MaterialSeed[]) =>
  rows.toSorted((a, b) => Number(a.systemKey === undefined) - Number(b.systemKey === undefined));

/** The record fields of a row as it will be (D-1: the other mocks read the category, the dose and the crop). */
function recordOf(next: Next) {
  const kept = <T>(value: T | null) => value ?? undefined;
  return {
    category: next.seedlingProductId
      ? ('SEEDLING' as const)
      : next.isPreparation
        ? ('AGROCHEMICAL' as const)
        : ('INVENTORY' as const),
    productId: kept(next.seedlingProductId),
    isSeedling: next.seedlingProductId ? true : undefined,
    phiDays: kept(next.phiDays),
    activeIngredient: kept(next.activeIngredient),
    reEntryHandDays: kept(next.reiHandDays),
    reEntryMachineDays: kept(next.reiMachineDays),
    washHours: kept(next.washHours),
    dose:
      next.doseNormMilli !== null && next.doseUnit !== null
        ? { unit: next.doseUnit, normMilli: next.doseNormMilli }
        : null,
    minStockMilli: kept(next.minQuantityMilli),
  };
}

/**
 * A material name taken in the orchard, any row, by the backend's stored name (a base row's English one: its az label
 * is the app's check, owner Q498 a); case and İ / I / ı folded (owner Q451 b).
 */
const duplicateOf = (farmId: string, name: string, except?: MaterialSeed) =>
  MATERIALS.find(
    (item) =>
      item.farmId === farmId &&
      item.id !== except?.id &&
      isLive(item) &&
      nameKey(materialApiName(item)) === nameKey(name),
  );
// 3.10.5-unique; the backend sends no `details` yet (BR-26): the mock keeps the existing row as a BR-26 extra.
const duplicateError = (existing: MaterialSeed) =>
  apiError(422, 'VALIDATION', 'Material name exists', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: {
        id: existing.id,
        name: materialApiName(existing),
        active: existing.active ?? true,
      },
    },
  });
const ruleError = (rule: string, field: string) =>
  apiError(422, 'VALIDATION', rule, { rule, details: { field } });

/** «A live, active unit» (openapi, rule 3.10.5-fk): its stored text, or null. */
function unitTextOf(unitId: string) {
  const unit = db.units.find((item) => item.id === unitId);
  return unit?.active ? unitTexts(unit)[0] : null;
}

/**
 * The rules of the create route on the row as it will be (openapi POST / PATCH descriptions): the label fields only on
 * a preparation and a dose norm with its unit (3.7.5-preparation); a seedling names a live, active product of the farm,
 * is counted in pieces and is the only one for its product (3.7.5-seedling).
 */
function rowError(farmId: string, next: Next, except?: MaterialSeed) {
  if (!next.isPreparation) {
    const field = LABEL_FIELDS.find((key) => next[key] !== null);
    if (field) return ruleError('3.7.5-preparation', field);
  }
  if (next.doseNormMilli !== null && next.doseUnit === null) {
    return ruleError('3.7.5-preparation', 'doseUnit');
  }
  const productId = next.seedlingProductId;
  if (productId) {
    const product = PRODUCTS.find((item) => item.id === productId && item.farmId === farmId);
    if (!product || !isLive(product) || !product.active) {
      return ruleError('3.7.5-seedling', 'seedlingProductId');
    }
    if (db.units.find((unit) => unit.id === next.unitId)?.systemKey !== 'PIECE') {
      return ruleError('3.7.5-seedling', 'unitId');
    }
    const taken = MATERIALS.some(
      (item) =>
        item.farmId === farmId &&
        item.id !== except?.id &&
        isLive(item) &&
        item.category === 'SEEDLING' &&
        item.productId === productId,
    );
    if (taken) return ruleError('3.7.5-seedling', 'seedlingProductId');
  }
  return null;
}

/** The orchard's tara type the name looks like (P:7749; owner Q252 a: the backend answers), İnventar only. */
const similarTara = (farmId: string, name: string, category: string) =>
  category === 'INVENTORY' && name.trim().length >= 2
    ? (db.taraTypes.find((type) => type.farmId === farmId && isSimilar(name, type.name))?.name ??
      null)
    : null;

const findMaterial = (request: Request, id: unknown) =>
  MATERIALS.find((item) => item.id === id && isLive(item) && holdsFarm(request, item.farmId));

/**
 * A seedling whose saplings a live planting took (3.07-materials.md:34, §22 a): the mock has no planting → batch link,
 * so a NEW planting of its product on an active kvartal of the orchard stands for it (the backend links the takes).
 */
const seedlingPlanted = (material: MaterialSeed) =>
  material.isSeedling === true &&
  db.plantings.some((planting) => {
    const parcel = db.parcels.find((item) => item.id === planting.parcelId);
    return (
      planting.mode === 'NEW' &&
      parcel?.farmId === material.farmId &&
      parcel.status === 'ACTIVE' &&
      VARIETIES.find((item) => item.id === planting.varietyId)?.productId === material.productId
    );
  });

// BR-96 (BF1, owner Q250 a): the catalogue import on the template CSV of the owner's file (Q164 a,
// `sources/import-sablonlar/4-materiallar.csv`), the party import's shape (`ImportResultDTO`, 422 `IM-rows` / `IM-format`).
const IMPORT_HEADER = [
  'Ad',
  'Vahid',
  'Min qalıq',
  'PHI (gün)',
  'Doza norması',
  'Doza vahidi',
] as const;
/** The form's name limit (owner Q542 b: the import keeps the form's rule, `NAME_MAX` 120). */
/** The record field each template column fills, as the backend names it beside the column. */
const IMPORT_FIELD: Record<string, string> = {
  Ad: 'name',
  Vahid: 'unitId',
  'Min qalıq': 'minQuantityMilli',
  'PHI (gün)': 'phiDays',
  'Doza norması': 'doseNormMilli',
  'Doza vahidi': 'doseUnit',
};
const importSchema = z.object({
  farmId: z.string().min(1),
  csv: z.string(),
  dryRun: z.boolean().optional(),
});
/** «Doza vahidi» texts (owner Q637 a: these four, any case; the enum keys too), folded with the name key. */
const DOSE_UNITS = new Map<string, z.infer<typeof doseUnitSchema>>([
  ['ml/100l', 'ML_PER_100L'],
  ['g/100l', 'G_PER_100L'],
  ['q/100l', 'G_PER_100L'],
  ['l/ha', 'L_PER_HA'],
  ['kq/ha', 'KG_PER_HA'],
  ['kg/ha', 'KG_PER_HA'],
  ...doseUnitSchema.options.map((key) => [nameKey(key), key] as const),
]);
const DOSE_TEXTS = {
  ML_PER_100L: 'ml/100L',
  G_PER_100L: 'g/100L',
  L_PER_HA: 'L/ha',
  KG_PER_HA: 'kq/ha',
} as const;
/** A number cell (P:9488 `_pnum`): «2,5» = 2.5; empty = null; not a number or below 0 = NaN. */
const importNumber = (cell: string) => {
  if (cell === '') return null;
  const value = Number(cell.replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? value : Number.NaN;
};
const importFormat = (line: number, message: string) =>
  apiError(422, 'VALIDATION', message, {
    rule: 'IM-format',
    details: { errors: [{ line, message }] },
  });
/**
 * Owner Q637 a: «Vahid» names an active unit by its name or short (case and İ / I / ı folded; a system unit by its
 * stored az texts too); empty = «ədəd» (P:9536). The task import reads its «Vahid» the same way (BR-103).
 */
export const importUnit = (text: string) =>
  db.units.find(
    (unit) =>
      unit.active &&
      [unit.name, unit.shortName, ...unitTexts(unit)].some(
        (name) => nameKey(name) === nameKey(text || 'ədəd'),
      ),
  );

/**
 * BR-96: every row checked first (name 2 .. 120, a name an earlier line holds, numbers, PHI whole days 0 .. 3650, the
 * unit, the dose unit; owner Q542 b, Q637 a, P:9485-9488), all broken rows under 422 `IM-rows`; then a name the
 * orchard holds is skipped EXISTS (owner Q160 b: never filled). PHI or a dose > 0 makes a preparation; a dose without
 * its unit is ml/100L; 0 is no value (P:9503, P:9536).
 */
function planMaterialImport(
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
  const rows: { line: number; name: string; unit: string; next: Next }[] = [];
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
    const [name = '', unitText = '', minText = '', phiText = '', doseText = '', doseUnitText = ''] =
      record.cells.map((cell) => cell.trim());
    const refuse = (column: string, code: string, message: string) =>
      errors.push({ line, column, code, field: IMPORT_FIELD[column] ?? '', message });
    for (const { code, message } of nameProblems(name, seen.has(nameKey(name)))) {
      refuse('Ad', code, message);
    }
    seen.add(nameKey(name));
    const unit = importUnit(unitText);
    if (!unit) refuse('Vahid', 'UNIT_INVALID', 'An active unit by its name or short name');
    const [min = null, phi = null, dose = null] = [minText, phiText, doseText].map(importNumber);
    if (Number.isNaN(min)) refuse('Min qalıq', 'NUMBER_INVALID', 'Not a number of at least 0');
    if (Number.isNaN(phi)) refuse('PHI (gün)', 'NUMBER_INVALID', 'Not a number of at least 0');
    else if (phi !== null && (!Number.isInteger(phi) || phi > 3650)) {
      refuse('PHI (gün)', 'NUMBER_INVALID', 'Whole days 0 .. 3650');
    }
    if (Number.isNaN(dose)) refuse('Doza norması', 'NUMBER_INVALID', 'Not a number of at least 0');
    const doseUnit = doseUnitText ? DOSE_UNITS.get(nameKey(doseUnitText)) : undefined;
    if (doseUnitText && !doseUnit)
      refuse('Doza vahidi', 'VALUE_INVALID', 'Not one of ml/100L, g/100L, L/ha, kq/ha');
    if (errors.some((error) => error.line === line) || !unit) continue;
    const positive = (value: number | null) => (value !== null && value > 0 ? value : null);
    const doseNorm = positive(dose);
    const phiDays = positive(phi);
    rows.push({
      line,
      name,
      unit: unitTexts(unit)[0],
      next: {
        name,
        unitId: unit.id,
        minQuantityMilli: positive(min) === null ? null : Math.round((min ?? 0) * 1000),
        isPreparation: phiDays !== null || doseNorm !== null,
        phiDays,
        activeIngredient: null,
        doseNormMilli: doseNorm === null ? null : Math.round(doseNorm * 1000),
        doseUnit: doseNorm === null ? null : (doseUnit ?? 'ML_PER_100L'),
        reiHandDays: null,
        reiMachineDays: null,
        washHours: null,
        seedlingProductId: null,
        active: true,
      },
    });
  }
  const skipped: ImportSkip[] = [...scope.other];
  // A base row is held by its stored name and by the name the screen and the file show (owner Q640 a).
  const held = (name: string) =>
    duplicateOf(farmId, name) !== undefined ||
    MATERIALS.some(
      (item) =>
        item.farmId === farmId &&
        item.systemKey !== undefined &&
        isLive(item) &&
        nameKey(item.name) === nameKey(name),
    );
  const fresh = rows.filter((row) => {
    const exists = held(row.name);
    if (exists) skipped.push({ line: row.line, name: row.name, reason: 'EXISTS' });
    return !exists;
  });
  // A refused file names its skipped lines too (BR-96), so the preview shows a held name DƏYİŞİKSİZ, not YENİ.
  if (errors.length) return { refusal: rowsRefusal(errors, skipped) };
  return { fresh, skipped: byLine(skipped) };
}

/** A thousandths figure as the file writes it: values > 0 only (P:14303), «.» decimals. */
const fileNumber = (milli: number | null | undefined) => (milli ? String(milli / 1000) : '');

/**
 * BR-97 (`_regExGo` P:14301-14303, P:14317-14318): the catalogue of the orchards in scope, the import template's
 * columns + «Mənbə» «baza» / «əlavə» + «Status»; a base row only its name (the shown az label, owner Q640 a) and unit.
 * `allFarms` («Bütün bağlar»): each orchard's own rows with «Bağ» last, as the other catalogue exports (owner Q645 a).
 */
function materialExportRows(farms: readonly { id: string; name: string }[], allFarms: boolean) {
  const body = farms.flatMap((farm) =>
    ordered(MATERIALS.filter((item) => item.farmId === farm.id && isLive(item))).map((row) => {
      const base = row.systemKey !== undefined;
      // The name the screen shows (owner Q640 a): a base row's az label, which the mock record keeps as its `name`.
      return [
        row.name,
        row.unit,
        ...(base
          ? ['', '', '', '']
          : [
              fileNumber(row.minStockMilli),
              row.phiDays ? String(row.phiDays) : '',
              fileNumber(row.dose?.normMilli),
              row.dose ? DOSE_TEXTS[row.dose.unit] : '',
            ]),
        base ? 'baza' : 'əlavə',
        row.active === false ? 'deaktiv' : 'aktiv',
        ...(allFarms ? [farm.name] : []),
      ];
    }),
  );
  const head = [...IMPORT_HEADER, 'Mənbə', 'Status', ...(allFarms ? ['Bağ'] : [])];
  return [head, ...body].map((line) => line.map(formulaSafe));
}

export const materialsCatalogHandlers = [
  // BR-97: the catalogue file; `farmId=all` = «Bütün bağlar». A read: every reader of the catalogue (owner Q131 b).
  http.get(`${v1}/materials/catalog/export`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const rows = materialExportRows(farms, askedFarmId(request) === null);
    return ok({
      fileName: `agri-reyestr-materials-${todayIso()}.csv`,
      content: csvText(rows),
      rowCount: rows.length - 1,
    });
  }),

  // BR-96: a dry run reports, a write is all or nothing (owner Q160 b); the catalogue writers of one orchard.
  http.post(`${v1}/imports/materials`, async ({ request }) => {
    const text = await request.text();
    const tooLarge = importBodyTooLarge(text);
    if (tooLarge) return tooLarge;
    const body = importSchema.safeParse(JSON.parse(text || 'null'));
    const denied = await guard(request, WRITERS, {
      module: 'materials',
      ...(body.data ? { farmId: body.data.farmId } : {}),
    });
    if (denied) return denied;
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const plan = planMaterialImport(body.data, userFromRequest(request)?.farms ?? []);
    if ('refusal' in plan) return plan.refusal;
    const { fresh, skipped } = plan;
    const dryRun = body.data.dryRun === true;
    if (dryRun || !fresh.length) return ok({ dryRun, created: fresh.length, skipped });
    const now = new Date().toISOString();
    for (const row of fresh) {
      MATERIALS.push({
        id: `mat-${body.data.farmId}-${crypto.randomUUID()}`,
        farmId: body.data.farmId,
        name: row.name,
        unit: row.unit,
        createdAt: now,
        updatedAt: now,
        ...recordOf(row.next),
      });
    }
    return ok({ dryRun: false, created: fresh.length, skipped });
  }),

  // The orchard's materials (purchase drawer: PMt:47; registry); `farmId=all` = the registry merge.
  http.get(`${v1}/materials/catalog`, async ({ request }) => {
    const denied = await guard(request, LIST_READERS);
    if (denied) return denied;
    const asked = askedFarmId(request);
    // `isPreparation` (material-list-query.dto.ts:6-12): the agronomy form asks for the preparations only (AG4).
    const prep = new URL(request.url).searchParams.get('isPreparation');
    const kept = (item: MaterialSeed) =>
      prep === null || (item.category === 'AGROCHEMICAL') === (prep === 'true');
    if (asked) {
      const rows = ordered(MATERIALS.filter((item) => item.farmId === asked && kept(item)));
      return paged(listed(request, rows, materialApiName).map(view), request);
    }
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    const rows = MATERIALS.filter((item) => held.has(item.farmId) && isLive(item));
    return paged(merged(ordered(rows)), request);
  }),

  // The form's tara-like name check (AN-233, owner Q252 a: a warning only; not in the backend, BR-08).
  http.post(`${v1}/materials/catalog/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = z
      .object({
        farmId: z.string(),
        name: z.string(),
        category: z.enum(['INVENTORY', 'AGROCHEMICAL', 'SEEDLING']),
      })
      .safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    return ok({ similarTara: similarTara(body.data.farmId, body.data.name, body.data.category) });
  }),

  // «Yeni material» (P:16536-16539): the unit by id (a «+ Yeni vahid» is the units' own POST first, owner Q495 a); the
  // folded name of any row of the orchard (on or off) is 422 3.10.5-unique and nothing is written (Q255 a).
  http.post(`${v1}/materials/catalog`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, unitId } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm not held');
    // «Sending the same clientUuid again returns the material it created» (openapi).
    const retry = MATERIALS.find((item) => item.id === db.createdByClient.get(clientUuid));
    if (retry) return ok(view(retry), 201);
    const name = body.data.name.trim();
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    const existing = duplicateOf(farmId, name);
    if (existing) return duplicateError(existing);
    const unit = unitTextOf(unitId);
    if (unit === null) return ruleError('3.10.5-fk', 'unitId');
    const next: Next = {
      name,
      unitId,
      minQuantityMilli: body.data.minQuantityMilli ?? null,
      isPreparation: body.data.isPreparation ?? false,
      phiDays: body.data.phiDays ?? null,
      activeIngredient: body.data.activeIngredient ?? null,
      doseNormMilli: body.data.doseNormMilli ?? null,
      doseUnit: body.data.doseUnit ?? null,
      reiHandDays: body.data.reiHandDays ?? null,
      reiMachineDays: body.data.reiMachineDays ?? null,
      washHours: body.data.washHours ?? null,
      seedlingProductId: body.data.seedlingProductId ?? null,
      active: true,
    };
    const refused = rowError(farmId, next);
    if (refused) return refused;
    const now = new Date().toISOString();
    const created: MaterialSeed = {
      id: `mat-${farmId}-${crypto.randomUUID()}`,
      farmId,
      name,
      unit,
      createdAt: now,
      updatedAt: now,
      ...recordOf(next),
    };
    MATERIALS.push(created);
    db.createdByClient.set(clientUuid, created.id);
    return ok(view(created), 201);
  }),

  // The switch and the edit form, per orchard row. A base row keeps its name and unit (3.10.5-system); a material with
  // batches keeps its unit (3.7.5-unit); the create rules are judged on the row as it will be.
  http.patch(`${v1}/materials/catalog/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A row of another farm answers 404 (openapi).
    const current = findMaterial(request, params.id);
    if (!current || current.farmId !== body.data.farmId) {
      return apiError(404, 'NOT_FOUND', 'Material not found');
    }
    if ((current.updatedAt ?? STAMP) !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Material was changed by someone else');
    }
    const { data } = body;
    const stored = view(current);
    const next = Object.fromEntries(
      Object.entries(stored).map(([key, value]) => [
        key,
        key in data ? data[key as keyof typeof data] : value,
      ]),
    ) as View;
    const typed = data.name?.trim();
    const unitChanged = data.unitId !== undefined && data.unitId !== stored.unitId;
    if (current.systemKey && ((typed !== undefined && typed !== stored.name) || unitChanged)) {
      return apiError(422, 'VALIDATION', 'Base material', { rule: '3.10.5-system' });
    }
    const name = current.systemKey ? current.name : (typed ?? current.name);
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    if (!current.systemKey && typed !== undefined) {
      const existing = duplicateOf(current.farmId, name, current);
      if (existing) return duplicateError(existing);
    }
    let unit = current.unit;
    if (unitChanged) {
      const text = unitTextOf(next.unitId);
      if (text === null) return ruleError('3.10.5-fk', 'unitId');
      // «A material with batches keeps its unit — its quantities are counted in it» (openapi).
      if (recordsOf(current).batchCount > 0) return ruleError('3.7.5-unit', 'unitId');
      unit = text;
    }
    const refused = rowError(current.farmId, next, current);
    if (refused) return refused;
    Object.assign(current, {
      name,
      unit,
      active: next.active,
      updatedAt: nextStamp(current.updatedAt ?? STAMP),
      ...recordOf(next),
    });
    return ok(view(current));
  }),

  // B3 (3.07-materials.md:34; owner Q258 a, Q278 b): stock on hand or a planted seedling refuses (422 3.7.5-stock);
  // records without stock soft-delete (they keep its id and name); a free row is removed. 200 with the row as it was
  // deleted (openapi); a base row is never deleted (422 R-33).
  http.delete(`${v1}/materials/catalog/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findMaterial(request, params.id);
    if (!current || current.farmId !== askedFarmId(request)) {
      return apiError(404, 'NOT_FOUND', 'Material not found');
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base material', { rule: 'R-33' });
    const { leftMilli, recordCount } = recordsOf(current);
    if (leftMilli > 0 || seedlingPlanted(current)) {
      return apiError(422, 'VALIDATION', 'Material in stock or planted', { rule: '3.7.5-stock' });
    }
    const deleted = view(current);
    if (recordCount > 0) softDelete(current);
    else MATERIALS.splice(MATERIALS.indexOf(current), 1);
    return ok(deleted);
  }),

  http.get(`${v1}/materials/catalog/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS);
    if (denied) return denied;
    const current = findMaterial(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Material not found');
    const { leftMilli, recordCount } = recordsOf(current);
    return ok({
      linkedCount: recordCount,
      ...(leftMilli > 0 || seedlingPlanted(current) ? { blocked: true } : {}),
      stock: leftMilli > 0 ? { milli: leftMilli, unit: current.unit } : null,
    });
  }),
];
