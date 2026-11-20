import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import type { Unit } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, isLive, listed, softDelete } from '../db';
import { PRODUCTS, STAMP } from '../fixtures';
import { MATERIALS, type MaterialSeed } from '../materials';
import { VARIETIES } from '../plantings';
import { apiError, noContent, ok, page } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
import { nameKey } from '../names';
import { unitTexts } from '../units';
import { isSimilar } from './tara';

// Mock of «Reyestr › Materiallar» (AN-230 .. AN-237), planned on the «Tövsiyəm» line of owner Q252 .. Q260, Q278, Q279.
// `GET /v1/materials/catalog` stays the one material list: the purchase drawer reads it (active rows) and the registry
// tab reads the same rows with the registry fields (level, category, prep values, minimum, stock per state).
const v1 = `${env.apiBaseUrl}/v1`;
/** The catalogue is read with FINANCE READ (PMt:47) and written by the registry writers (owner Q201 a). */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
// Only the Owner deletes (backend vault 3.10-registry.md footnote ¹: Menecer S = YOX, owner 2026-09-24 §10).
const DELETERS: readonly Role[] = ['OWNER'];

const categorySchema = z.enum(['INVENTORY', 'AGROCHEMICAL', 'SEEDLING']);
const doseUnitSchema = z.enum(['ML_PER_100L', 'G_PER_100L', 'L_PER_HA', 'KG_PER_HA']);
const number = z.string().nullable().optional();
const fields = {
  name: z.string(),
  unit: z.string().nullable(),
  newUnit: z.object({ name: z.string(), short: z.string() }).nullable().optional(),
  category: categorySchema,
  cropId: z.string().nullable().optional(),
  phi: number,
  reEntryHand: number,
  reEntryMachine: number,
  wash: number,
  doseNorm: number,
  doseUnit: doseUnitSchema.nullable().optional(),
  minStock: number,
};
const createSchema = z.object({
  farmId: z.string(),
  ...fields,
  similarReason: z.string().nullable().optional(),
});
const updateSchema = z.object({
  updatedAt: z.string(),
  active: z.boolean().optional(),
  ...z.object(fields).partial().shape,
  /** The owner saw the values a category change clears (Q257 a). */
  confirmClear: z.boolean().optional(),
});
type Fields = z.infer<typeof updateSchema>;

/** The prep fields in the form order (P:16438-16440): the first unreadable one is the answer (Q253 a). */
const PREP = ['phi', 'reEntryHand', 'reEntryMachine', 'wash', 'doseNorm'] as const;
type NumberField = (typeof PREP)[number] | 'minStock';

const nextStamp = (current: string) =>
  new Date(Math.max(Date.now(), Date.parse(current) + 1)).toISOString();
const farmOfParcel = (parcelId: string) =>
  db.parcels.find((parcel) => parcel.id === parcelId)?.farmId;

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
    leftMilli,
    recordCount: batches.length + field.length + disposed.length,
    stock: {
      batchCount: live.length + field.length + disposed.length,
      totalMilli: leftMilli + sum(disposed),
      states: { IN_FIELD: field.length, IN_STOCK: live.length, UNUSABLE: disposed.length },
    },
  };
}

/** The registry row (AN-230): the reader fields and the registry ones, numbers in their own unit. */
function view(material: MaterialSeed) {
  const crop = PRODUCTS.find((product) => product.id === material.productId);
  return {
    id: material.id,
    farmId: material.farmId,
    name: material.name,
    unit: material.unit,
    systemKey: material.systemKey ?? null,
    active: material.active ?? true,
    updatedAt: material.updatedAt ?? STAMP,
    level: material.level ?? null,
    category: material.category,
    crop: crop ? { id: crop.id, name: crop.name } : null,
    phiDays: material.phiDays ?? null,
    reEntryHandDays: material.reEntryHandDays ?? null,
    reEntryMachineDays: material.reEntryMachineDays ?? null,
    washHours: material.washHours ?? null,
    dose: material.dose ? { norm: material.dose.normMilli / 1000, unit: material.dose.unit } : null,
    minStock: material.minStockMilli === undefined ? null : material.minStockMilli / 1000,
    stock: recordsOf(material).stock,
  };
}
type View = ReturnType<typeof view>;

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

function paged(rows: unknown[], request: Request) {
  const params = new URL(request.url).searchParams;
  const pageNumber = Math.max(1, Number(params.get('page') ?? 1));
  const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 20)));
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

/**
 * A number field (owner Q253 a): empty = none; else digits with one «,» or «.» as the decimal mark (spaces ignored);
 * anything else (a minus, «1.2.3», «.») is refused with the raw text. PHI keeps 0 (Q254 a); the others only > 0.
 */
function parseNumber(field: NumberField, raw: string | null | undefined) {
  const text = (raw ?? '').replace(/\s/g, '');
  if (!text) return { value: undefined };
  if (!/^\d+([.,]\d+)?$/.test(text)) return { error: { field, raw: raw ?? '' } };
  const value = Number(text.replace(',', '.'));
  return { value: field === 'phi' || value > 0 ? value : undefined };
}

/** The numbers the form sends for the category: prep values for Gübrə-dərman only, the minimum for every one. */
function numbersOf(
  body: Partial<Record<NumberField, string | null>>,
  category: MaterialSeed['category'],
) {
  const asked: NumberField[] = [...(category === 'AGROCHEMICAL' ? PREP : []), 'minStock'];
  const values: Partial<Record<NumberField, number>> = {};
  for (const field of asked) {
    const parsed = parseNumber(field, body[field]);
    if (parsed.error) {
      return {
        error: apiError(422, 'VALIDATION', 'Number not readable', {
          rule: 'material-number',
          details: parsed.error,
        }),
      };
    }
    if (parsed.value !== undefined) values[field] = parsed.value;
  }
  return { values };
}

/** The prep values a material has stored (Q257 a: a category change away from Gübrə-dərman clears them). */
const storedPrep = (material: MaterialSeed) =>
  [
    material.phiDays !== undefined && 'phi',
    material.reEntryHandDays !== undefined && 'reEntryHand',
    material.reEntryMachineDays !== undefined && 'reEntryMachine',
    material.washHours !== undefined && 'wash',
    material.dose !== null && 'doseNorm',
  ].filter((field): field is (typeof PREP)[number] => Boolean(field));

/** The written catalogue fields of a form (P:16538): prep values for Gübrə-dərman, the crop for Ting. */
function written(
  category: MaterialSeed['category'],
  values: Partial<Record<NumberField, number>>,
  cropId: string | null | undefined,
  doseUnit: z.infer<typeof doseUnitSchema> | null | undefined,
) {
  const isPrep = category === 'AGROCHEMICAL';
  const milli = (value: number | undefined) =>
    value === undefined ? undefined : Math.round(value * 1000);
  return {
    category,
    productId: category === 'SEEDLING' ? (cropId ?? undefined) : undefined,
    isSeedling: category === 'SEEDLING' || undefined,
    phiDays: isPrep ? values.phi : undefined,
    reEntryHandDays: isPrep ? values.reEntryHand : undefined,
    reEntryMachineDays: isPrep ? values.reEntryMachine : undefined,
    washHours: isPrep ? values.wash : undefined,
    dose:
      isPrep && values.doseNorm !== undefined
        ? { unit: doseUnit ?? 'ML_PER_100L', normMilli: milli(values.doseNorm) ?? 0 }
        : null,
    minStockMilli: milli(values.minStock),
  };
}

const duplicateOf = (farmId: string, name: string, except?: MaterialSeed) =>
  MATERIALS.find(
    (item) =>
      item.farmId === farmId &&
      item.id !== except?.id &&
      isLive(item) &&
      nameKey(item.name) === nameKey(name),
  );
const duplicateError = (existing: MaterialSeed) =>
  apiError(422, 'VALIDATION', 'Material name exists', {
    rule: '3.10.5-unique',
    details: {
      field: 'name',
      existing: { id: existing.id, name: existing.name, active: existing.active ?? true },
    },
  });

/** A «+ Yeni vahid» is written only with the material (owner Q247 a): a folded catalogue name is that unit. */
function resolveUnit(unit: string | null, newUnit: Fields['newUnit']) {
  if (!newUnit) return unit ? { unit, created: null } : null;
  const name = newUnit.name.trim();
  const short = newUnit.short.trim();
  if (!name || !short) return null;
  // A system unit by the text the records store (mock units.ts `unitTexts`) until BW8b4 / BW8b5 send `unitId`.
  const existing = db.units.find((item) => nameKey(unitTexts(item)[0]) === nameKey(name));
  if (existing) return { unit: unitTexts(existing)[0], created: null };
  const now = new Date().toISOString();
  const created: Unit = {
    id: `unit-${crypto.randomUUID()}`,
    createdAt: now,
    updatedAt: now,
    systemKey: null,
    name,
    shortName: short,
    active: true,
  };
  return { unit: name, created };
}

/** The orchard's tara type the name looks like (P:7749; owner Q252 a: the backend answers), İnventar only. */
const similarTara = (farmId: string, name: string, category: string) =>
  category === 'INVENTORY' && name.trim().length >= 2
    ? (db.taraTypes.find((type) => type.farmId === farmId && isSimilar(name, type.name))?.name ??
      null)
    : null;

const cropOk = (farmId: string, category: string, cropId: string | null | undefined) =>
  category !== 'SEEDLING' ||
  PRODUCTS.some((product) => product.id === cropId && product.farmId === farmId);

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

export const materialsCatalogHandlers = [
  // The orchard's materials (purchase drawer: PMt:47; registry: AN-230); no `farmId` = the registry merge.
  http.get(`${v1}/materials/catalog`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const asked = askedFarmId(request);
    if (asked) {
      const rows = ordered(MATERIALS.filter((item) => item.farmId === asked));
      return paged(listed(request, rows).map(view), request);
    }
    const held = new Set((heldFarmsOf(request) ?? []).map((farm) => farm.id));
    const rows = MATERIALS.filter((item) => held.has(item.farmId) && isLive(item));
    return paged(merged(ordered(rows)), request);
  }),

  // The form's tara-like name check (AN-233, owner Q252 a).
  http.post(`${v1}/materials/catalog/preview`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = z
      .object({ farmId: z.string(), name: z.string(), category: categorySchema })
      .safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    return ok({ similarTara: similarTara(body.data.farmId, body.data.name, body.data.category) });
  }),

  // «Yeni material» (P:16536-16539): any folded name of the orchard (on or off) is a 409 with the existing row and
  // nothing is written, the «+ Yeni vahid» neither (Q255 a, Q247 a); numbers per Q253 a; the tara reason per Q252 a.
  http.post(`${v1}/materials/catalog`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { farmId, category } = body.data;
    if (!holdsFarm(request, farmId)) return apiError(403, 'FORBIDDEN', 'Farm not held');
    const name = body.data.name.trim();
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    const existing = duplicateOf(farmId, name);
    if (existing) return duplicateError(existing);
    if (!cropOk(farmId, category, body.data.cropId)) {
      return apiError(422, 'VALIDATION', 'Crop needed', { details: { field: 'crop' } });
    }
    const numbers = numbersOf(body.data, category);
    if (numbers.error) return numbers.error;
    if (similarTara(farmId, name, category) && (body.data.similarReason ?? '').trim().length < 3) {
      return apiError(422, 'VALIDATION', 'Reason needed', { details: { field: 'similarReason' } });
    }
    const resolved = resolveUnit(body.data.unit, body.data.newUnit);
    if (!resolved)
      return apiError(422, 'VALIDATION', 'Unit needed', { details: { field: 'unit' } });
    if (resolved.created) db.units = [...db.units, resolved.created];
    const created: MaterialSeed = {
      id: `mat-${farmId}-${crypto.randomUUID()}`,
      farmId,
      name,
      unit: resolved.unit,
      updatedAt: new Date().toISOString(),
      ...written(category, numbers.values, body.data.cropId, body.data.doseUnit),
    };
    MATERIALS.push(created);
    const unit = resolved.created;
    return ok(
      { ...view(created), createdUnit: unit ? { name: unit.name, short: unit.shortName } : null },
      201,
    );
  }),

  // The switch (per orchard) and the edit form (user rows): the rename clash (Q208 a), the numbers (Q253 a), a
  // category change that clears stored prep values only after the confirm (Q257 a: 409 LOCKED
  // `material-category-clears` before it).
  http.patch(`${v1}/materials/catalog/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findMaterial(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Material not found');
    if ((current.updatedAt ?? STAMP) !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Material was changed by someone else');
    }
    const { active, name: typed, category = current.category } = body.data;
    if (typed === undefined) {
      Object.assign(current, {
        active: active ?? current.active,
        updatedAt: nextStamp(current.updatedAt ?? STAMP),
      });
      return ok(view(current));
    }
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base material');
    const name = typed.trim();
    if (name.length < 2) {
      return apiError(422, 'VALIDATION', 'Name too short', { details: { field: 'name' } });
    }
    const existing = duplicateOf(current.farmId, name, current);
    if (existing) return duplicateError(existing);
    if (!cropOk(current.farmId, category, body.data.cropId)) {
      return apiError(422, 'VALIDATION', 'Crop needed', { details: { field: 'crop' } });
    }
    const numbers = numbersOf(body.data, category);
    if (numbers.error) return numbers.error;
    const cleared = category === 'AGROCHEMICAL' ? [] : storedPrep(current);
    if (cleared.length > 0 && !body.data.confirmClear) {
      return apiError(409, 'LOCKED', 'Category change clears values', {
        rule: 'material-category-clears',
        details: { fields: cleared },
      });
    }
    const resolved = resolveUnit(body.data.unit ?? current.unit, body.data.newUnit);
    if (!resolved)
      return apiError(422, 'VALIDATION', 'Unit needed', { details: { field: 'unit' } });
    if (resolved.created) db.units = [...db.units, resolved.created];
    Object.assign(current, {
      name,
      unit: resolved.unit,
      active: active ?? current.active,
      updatedAt: nextStamp(current.updatedAt ?? STAMP),
      ...written(category, numbers.values, body.data.cropId, body.data.doseUnit),
    });
    return ok(view(current));
  }),

  // B3 (3.07-materials.md:34; owner Q258 a, Q278 b): stock on hand or a planted seedling refuses (422 3.7.5-stock);
  // records without stock soft-delete (they keep its id and name); a free row is removed.
  http.delete(`${v1}/materials/catalog/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findMaterial(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Material not found');
    if (current.systemKey) return apiError(422, 'VALIDATION', 'Base material');
    const { leftMilli, recordCount } = recordsOf(current);
    if (leftMilli > 0 || seedlingPlanted(current)) {
      return apiError(422, 'VALIDATION', 'Material in stock or planted', { rule: '3.7.5-stock' });
    }
    if (recordCount > 0) softDelete(current);
    else MATERIALS.splice(MATERIALS.indexOf(current), 1);
    return noContent();
  }),

  http.get(`${v1}/materials/catalog/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const current = findMaterial(request, params.id);
    if (!current) return apiError(404, 'NOT_FOUND', 'Material not found');
    const { leftMilli, recordCount } = recordsOf(current);
    return ok({
      linkedCount: recordCount,
      blocked: leftMilli > 0 || seedlingPlanted(current),
      stock: leftMilli > 0 ? { milli: leftMilli, unit: current.unit } : null,
    });
  }),
];
