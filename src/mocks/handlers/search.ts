import i18n from 'i18next';
import { http } from 'msw';
import { roleSchema, toggleOn } from '@/features/auth';
import type { ApiSchemas } from '@/shared/api';
import { env } from '@/shared/config/env';
import type { ModuleId } from '@/shared/config/routes';
import { formatOrdinalAz } from '@/shared/lib/format';
import { db, isLive } from '../db';
import { FARM_SETTINGS, PRODUCTS } from '../fixtures';
import { VARIETIES } from '../plantings';
import { apiError, ok } from '../respond';
import { accessOn } from '../roles';
import { accountFromRequest, guard, userFromRequest } from '../session';
import { financeSearchRows } from './finance';
import { materialSearchRows } from './materials';

const v1 = `${env.apiBaseUrl}/v1`;

/** The backend's `q` minimum and hit cap (BR-89; prototype `gqHas`, `out.length>=8`, P:14327-14329). */
const Q_MIN = 2;
const CAP = 8;

/**
 * Case and letter folding as the name rule (owner Q434 a, as Q9 a): «BAKI» finds «Bakı», «aaf meyve» finds «Aaf Meyvə».
 * NBSP is a space.
 */
const fold = (text: string) =>
  text.toLocaleLowerCase('az').replace(/ı/g, 'i').replace(/ə/g, 'e').replace(/ /g, ' ');

const productOf = (id: string | null | undefined) =>
  PRODUCTS.find((product) => product.id === id)?.name ?? null;

type Hit =
  | ApiSchemas['ParcelHitResponseDTO']
  | ApiSchemas['PlantingHitResponseDTO']
  | ApiSchemas['MaterialHitResponseDTO']
  | ApiSchemas['WorkHitResponseDTO']
  | ApiSchemas['FinanceHitResponseDTO']
  | ApiSchemas['PartyHitResponseDTO'];
/** The default roles with `finance:salaries` READ (BE `rbac-matrix.ts`). */
const SALARY_READERS = ['OWNER', 'ACCOUNTANT'];

/** «1-ci kvartal» with the farm's own term (owner Q128), the text the prototype matches (`kv.label`, P:14330). */
function parcelText(farmId: string, position: number | null) {
  const az = i18n.getFixedT('az');
  const term = FARM_SETTINGS[farmId]?.terminologyL2 ?? az('farm.terms.level2');
  if (position === null) return term;
  return az('land.parcelLabel', {
    ordinal: formatOrdinalAz(position),
    n: position,
    term: term.toLocaleLowerCase('az'),
  });
}

/**
 * openapi `GET /v1/search` (BR-89): the header search. Every hit kind is read only on the farms where the caller's role
 * sees its module (owner Q432 a, replacing the prototype's fixed rule P:14329), finance amounts only with «Pul
 * məbləğlərini görür» there (R-63). Every farm of the caller's scope, each hit with its farm's name (owner Q433 c, vault
 * 3.16-cross-cutting.md:64; the prototype reads materials by the active farm only, P:7521). Source order, cap and the
 * matched text of each kind as the prototype (P:14329-14342).
 */
export const searchHandlers = [
  http.get(`${v1}/search`, async ({ request }) => {
    const denied = await guard(request, roleSchema.options);
    if (denied) return denied;
    const q = fold((new URL(request.url).searchParams.get('q') ?? '').trim());
    // Under 2 characters no hit, not 422 (vault 3.16-cross-cutting.md:77, the prototype's `gqHas`).
    if (q.length < Q_MIN) return ok([]);
    // Every farm of the caller's scope, whatever farm the header shows (owner Q433 c): the route takes no `farmId`.
    const farms = userFromRequest(request)?.farms ?? [];
    const user = accountFromRequest(request);
    if (!user) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const reading = (module: ModuleId) =>
      farms
        .filter((farm) => accessOn(user, farm.id).modules[module] !== 'none')
        .map((farm) => farm.id);
    const nameOf = (farmId: string) => farms.find((farm) => farm.id === farmId)?.name ?? '';
    const has = (...parts: (string | null | undefined)[]) =>
      fold(parts.filter(Boolean).join(' ')).includes(q);
    const hits: Hit[] = [];

    // Kvartals «{məhsul} bağı · {kv} {bağ}» (P:14330).
    const landFarms = reading('orchards');
    for (const parcel of db.parcels) {
      if (!landFarms.includes(parcel.farmId) || !isLive(parcel)) continue;
      const productName = productOf(parcel.productId);
      const kv = parcelText(parcel.farmId, parcel.position);
      if (!has(`${productName ?? ''} bağı · ${kv}`, nameOf(parcel.farmId))) continue;
      hits.push({
        kind: 'PARCEL',
        id: parcel.id,
        farmId: parcel.farmId,
        farmName: nameOf(parcel.farmId),
        productName,
        parcelPosition: parcel.position,
      });
    }

    // Plantings «{sort} {məhsul}» (P:14331).
    const plantingFarms = reading('plantings');
    for (const planting of db.plantings) {
      const parcel = db.parcels.find((item) => item.id === planting.parcelId);
      if (!parcel || !plantingFarms.includes(parcel.farmId) || !isLive(planting)) continue;
      const productName = productOf(parcel.productId);
      const varietyName = VARIETIES.find((item) => item.id === planting.varietyId)?.name ?? '';
      if (!has(varietyName, productName)) continue;
      hits.push({
        kind: 'PLANTING',
        id: planting.id,
        farmId: parcel.farmId,
        farmName: nameOf(parcel.farmId),
        productName,
        parcelPosition: parcel.position,
        varietyName,
      });
    }

    // Materials by name, one per Anbar screen row (P:14332-14338).
    const materialFarms = reading('materials');
    for (const row of materialSearchRows(farms.filter((farm) => materialFarms.includes(farm.id)))) {
      if (!has(row.name)) continue;
      hits.push({ kind: 'MATERIAL', ...row, farmName: nameOf(row.farmId) });
    }

    // Work entries «{Sİ-n} {növ} {blok}» (P:14339), newest first as the journal.
    const workFarms = reading('fieldWork');
    const entries = db.workEntries
      .filter((entry) => workFarms.includes(entry.farmId))
      .toSorted(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) ||
          b.docNo.localeCompare(a.docNo, 'az', { numeric: true }),
      );
    for (const entry of entries) {
      const parcel = db.parcels.find((item) => item.id === entry.parcelId);
      const position = parcel ? parcel.position : entry.parcelNo;
      const productName = parcel ? productOf(parcel.productId) : null;
      const block =
        entry.parcelId === null
          ? '—'
          : `${productName ? `${productName} bağı · ` : ''}${parcelText(entry.farmId, position)}`;
      if (!has(entry.docNo, entry.taskName, block)) continue;
      hits.push({
        kind: 'WORK',
        id: entry.id,
        farmId: entry.farmId,
        farmName: nameOf(entry.farmId),
        docNo: entry.docNo,
        taskTypeName: entry.taskName,
        parcel: entry.parcelId === null ? null : { productName, position },
        businessDate: entry.businessDate,
        status: entry.status,
      });
    }

    // Finance records «{sənəd} {tərəf} {kateqoriya | məhsul}» (P:14340); the amount only with money on its farm.
    const financeFarms = reading('finance');
    for (const row of financeSearchRows(financeFarms)) {
      const access = accessOn(user, row.farmId);
      const money = toggleOn(access, 'finance.SEE_MONEY');
      // A monthly salary keeps its employee's name for a reader without salaries: the name and the amount are left out, the name not matched.
      const hidden = row.docNo?.startsWith('MW-') === true && !SALARY_READERS.includes(access.role);
      if (!has(row.docNo, hidden ? null : row.partyName, row.what)) continue;
      hits.push({
        kind: 'FINANCE',
        id: row.id,
        farmId: row.farmId,
        farmName: nameOf(row.farmId),
        docNo: row.docNo,
        ...(hidden ? {} : { partyName: row.partyName }),
        categoryName: row.categoryName,
        entryKind: row.entryKind,
        ...(money && !hidden ? { amount: row.amount } : {}),
      });
    }

    // Customers, then suppliers (P:14341-14342).
    const registryFarms = reading('registry');
    for (const partyType of ['CUSTOMER', 'SUPPLIER'] as const) {
      for (const party of db.parties) {
        if (party.type !== partyType || !registryFarms.includes(party.farmId)) continue;
        if (!isLive(party) || !has(party.name)) continue;
        hits.push({
          kind: 'PARTY',
          id: party.id,
          farmId: party.farmId,
          farmName: nameOf(party.farmId),
          name: party.name,
          partyType,
        });
      }
    }
    return ok(hits.slice(0, CAP));
  }),
];
