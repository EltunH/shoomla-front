import { http } from 'msw';
import { z } from 'zod';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FARMS } from '../fixtures';
import { apiError, ok } from '../respond';
import { guard, seesMoney, userFromRequest } from '../session';
import { isLocked, locked } from './finance';
import { taraCalc, type TaraLocation, type TaraMove, type TaraType } from '../tara';
import { farmsOf, paged, READERS, WRITERS } from './materials';

// NOT IN BACKEND YET (AN-90, inferred paths and names): the Tara tab (S3 B11, owner Q49 a). Every figure comes from
// `taraCalc` here, never from the app.
const v1 = `${env.apiBaseUrl}/v1`;
const farmName = (farmId: string) => FARMS.find((farm) => farm.id === farmId)?.name ?? '';

/** The types of the farms in scope with their totals «bağda / kənarda» (P:11481-11482). */
function typeRows(farmIds: string[], money: boolean) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  return db.taraTypes
    .filter((type) => farmIds.includes(type.farmId))
    .map((type) => ({
      id: type.id,
      farmId: type.farmId,
      farmName: farmName(type.farmId),
      name: type.name,
      unit: type.unit,
      // R-63: no money for a role without finance read (owner Q88 a; the prototype shows it to every role).
      price: money ? type.price : null,
      note: type.note,
      lifeYears: type.lifeYears,
      active: type.active,
      inFarmMilli: farmIds.reduce((sum, farm) => sum + calc.balanceOf(`f:${farm}`, type.id), 0),
      outMilli: calc.parties.reduce((sum, party) => sum + calc.ownAt(party, type.id, farmIds), 0),
      hasReceipts: db.taraMoves.some(
        (move) => move.typeId === type.id || move.typeIdTo === type.id,
      ),
    }));
}

/** Balance locations with a non-zero figure (`_locsWithStock`, P:11513): in-scope farms, parties by own share. */
function locationCount(farmIds: string[]) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const types = db.taraTypes.filter((type) => farmIds.includes(type.farmId));
  const farms = farmIds.filter((farm) =>
    db.taraTypes.some((type) => Math.abs(calc.balanceOf(`f:${farm}`, type.id)) > 4),
  );
  const parties = calc.parties.filter((party) =>
    types.some((type) => Math.abs(calc.ownAt(party, type.id, farmIds)) > 4),
  );
  return farms.length + parties.length;
}

/** `cfgTaraDays` (P:6963, P:11462): a party holding tara longer than this is flagged; the setting is AN-90 too. */
const TARA_DAYS = 30;
/** Whole days from `iso` to today (local midnight); negative → none (P:11542). */
const ageOf = (iso: string | null) => {
  if (!iso) return null;
  const days = Math.round(
    (Date.parse(`${todayIso()}T00:00:00`) - Date.parse(`${iso}T00:00:00`)) / 86_400_000,
  );
  return days >= 0 ? days : null;
};
const labelOf = (loc: TaraLocation) =>
  loc.startsWith('f:') ? farmName(loc.slice(2)) : loc.slice(2);

/**
 * The balance places of the farms in scope (P:11513-11574): farm stores, then parties by their own share; per type the
 * quantity, the party age (oldest in-scope batch, else the last send) and the FIFO batches.
 */
function balanceRows(farmIds: string[], money: boolean, isAllFarms: boolean) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const types = db.taraTypes.filter((type) => farmIds.includes(type.farmId));
  const qtyAt = (loc: TaraLocation, typeId: string) =>
    loc.startsWith('f:') ? calc.balanceOf(loc, typeId) : calc.ownAt(loc, typeId, farmIds);
  const farms = farmIds
    .map((farm): TaraLocation => `f:${farm}`)
    .filter((loc) => types.some((type) => Math.abs(qtyAt(loc, type.id)) > 4));
  const parties = calc.parties.filter((loc) =>
    types.some((type) => Math.abs(qtyAt(loc, type.id)) > 4),
  );
  const listed = types.filter((type) =>
    [...farms, ...parties].some((loc) => Math.abs(qtyAt(loc, type.id)) > 4),
  );
  const build = (loc: TaraLocation) => {
    const isParty = loc.startsWith('p:');
    const items = listed
      .map((type) => {
        const qtyMilli = qtyAt(loc, type.id);
        const batches = isParty ? calc.batchesAt(loc, type.id, farmIds) : [];
        const age =
          isParty && qtyMilli > 4
            ? ageOf(batches[0]?.date ?? calc.lastOutAt(loc, type.id) ?? calc.lastOutAt(loc))
            : null;
        return {
          typeId: type.id,
          name: type.name,
          unit: type.unit,
          qtyMilli,
          ageDays: age,
          isWarn: (age ?? 0) > TARA_DAYS,
          batchCount: batches.length,
          batches: batches.map((batch) => ({ ...batch, ageDays: ageOf(batch.date) })),
        };
      })
      .filter((item) => Math.abs(item.qtyMilli) > 4)
      .toSorted((a, b) => b.qtyMilli - a.qtyMilli);
    const ages = items.map((item) => item.ageDays).filter((age): age is number => age !== null);
    const oldest = ages.length ? Math.max(...ages) : null;
    const deposit = isParty ? calc.depositAt(loc, farmIds) : 0;
    return {
      location: loc,
      label: labelOf(loc),
      kind: isParty ? ('PARTY' as const) : ('FARM' as const),
      // «Bütün bağlar»: the farms owning tara at a party (`_tSrc`, P:11455).
      sourceFarms:
        isAllFarms && isParty
          ? farmIds
              .filter((farm) => listed.some((type) => calc.ownAt(loc, type.id, [farm]) > 4))
              .map(farmName)
          : [],
      ageDays: oldest,
      ageTypeCount: ages.length,
      isWarn: (oldest ?? 0) > TARA_DAYS,
      // R-63: no money for a role without finance read (owner Q88 a).
      deposit: money && deposit > 0 ? deposit : null,
      totalMilli: items.reduce((sum, item) => sum + item.qtyMilli, 0),
      items,
    };
  };
  const byLabel = (a: TaraLocation, b: TaraLocation) => labelOf(a).localeCompare(labelOf(b), 'az');
  const farmRows = farms.toSorted(byLabel).map(build);
  const partyRows = parties
    .toSorted(byLabel)
    .map(build)
    .toSorted((a, b) => b.totalMilli - a.totalMilli);
  return {
    // The type filter lists the types in the types table order (P:11531, P:11571, gate B11b G-2).
    types: listed.map((type) => ({ typeId: type.id, name: type.name })),
    inFarmMilli: farmRows.reduce((sum, row) => sum + row.totalMilli, 0),
    outsideMilli: partyRows.reduce((sum, row) => sum + row.totalMilli, 0),
    partyCount: partyRows.length,
    rows: [...farmRows, ...partyRows],
  };
}

/** «{type} — harada nə qədər» (P:11494-11507): every in-scope store and party with that type; the own store at 0 stays. */
function typePlaces(typeId: string, farmIds: string[], isAllFarms: boolean) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  // A store with no receipt at all is not a balance location (P:11497, gate B11b G-14).
  const farms = farmIds
    .map((farm): TaraLocation => `f:${farm}`)
    .filter((loc) => calc.locations.has(loc));
  const rows = [...farms, ...calc.parties]
    .map((loc) => {
      const isParty = loc.startsWith('p:');
      const qtyMilli = isParty ? calc.ownAt(loc, typeId, farmIds) : calc.balanceOf(loc, typeId);
      const batches = isParty ? calc.batchesAt(loc, typeId, farmIds) : [];
      const age = isParty && qtyMilli > 4 ? ageOf(batches[0]?.date ?? null) : null;
      return {
        location: loc,
        label: labelOf(loc),
        kind: isParty ? ('PARTY' as const) : ('FARM' as const),
        sourceFarms:
          isAllFarms && isParty
            ? farmIds.filter((farm) => calc.ownAt(loc, typeId, [farm]) > 4).map(farmName)
            : [],
        ageDays: age,
        isWarn: (age ?? 0) > TARA_DAYS,
        qtyMilli,
      };
    })
    .filter((row) => Math.abs(row.qtyMilli) > 4 || (!isAllFarms && row.kind === 'FARM'))
    .toSorted((a, b) => (a.kind === b.kind ? b.qtyMilli - a.qtyMilli : a.kind === 'FARM' ? -1 : 1));
  return { totalMilli: rows.reduce((sum, row) => sum + row.qtyMilli, 0), rows };
}

const KIND_LABELS = {
  alis: 'Alış',
  satis: 'Satışla çıxış',
  gonder: 'Göndərmə',
  qayit: 'Qayıtma',
  qaldi: 'Onlarda qaldı',
  itki: 'İtki',
  kocur: 'Köçürmə',
  sayim: 'Sayım',
} as const;
// I / İ / ı / i read as one letter, so «BIM», «Bim» and «bim» all match (gate B11c G-2).
const fold = (text: string) => text.toLocaleLowerCase('az').replace(/ı/g, 'i');
const farmSides = (move: TaraMove) =>
  [move.from, move.to].filter((loc): loc is TaraLocation => !!loc && loc.startsWith('f:'));
/**
 * The farms a receipt belongs to: its orchard sides, else (a party count / loss) its type's farm. The prototype shows a
 * receipt without an orchard side in every farm; the backend keeps it to its farm so no user reads another farm's tara
 * (gate B11c G-10).
 */
const receiptFarms = (move: TaraMove) => {
  const sides = farmSides(move).map((loc) => loc.slice(2));
  return sides.length
    ? sides
    : [db.taraTypes.find((type) => type.id === move.typeId)?.farmId ?? ''];
};
/** Every farm the user may read (an empty scope = the whole organisation). */
const scopeOf = (request: Request) => {
  const scope = userFromRequest(request)?.farmIds ?? [];
  return scope.length ? scope : FARMS.map((farm) => farm.id);
};

/** A journal row (P:11585-11588); money only for a role with money (R-63, owner Q88 a). */
function receiptRow(move: TaraMove, money: boolean) {
  const type = db.taraTypes.find((item) => item.id === move.typeId);
  return {
    id: move.id,
    date: move.date,
    kind: move.kind,
    ret: !!move.ret,
    typeId: move.typeId,
    typeName: type?.name ?? null,
    unit: type?.unit ?? 'ədəd',
    qtyMilli: move.qtyMilli,
    // A count without its figure reads «—» (P:11587, gate B11c G-13).
    totalMilli: move.kind === 'sayim' ? (move.totalMilli ?? null) : null,
    fromLabel: move.from ? labelOf(move.from) : null,
    toLabel: move.to ? labelOf(move.to) : null,
    deposit: money && move.depozit ? move.depozit : null,
    note: move.note,
  };
}

/**
 * «Qəbz jurnalı» (P:11575-11589): newest first; an active farm keeps the receipts with it on a side and those with no
 * farm side; kind, type (`typeId` or `typeIdTo`), date range (inclusive) and text filters; the first `limit` rows.
 */
function receiptRows(request: Request, farmIds: string[], money: boolean) {
  const query = new URL(request.url).searchParams;
  const kind = query.get('kind') ?? '';
  const typeId = query.get('typeId') ?? '';
  const from = query.get('from') ?? '';
  const to = query.get('to') ?? '';
  const text = fold((query.get('q') ?? '').trim());
  const limit = Math.max(1, Number(query.get('limit') ?? 30));
  const scope = scopeOf(request);
  const matched = db.taraMoves
    .toSorted(
      (a, b) => b.date.localeCompare(a.date) || Number(b.id.slice(3)) - Number(a.id.slice(3)),
    )
    // An active farm keeps the receipts with it on a side; a receipt without an orchard side shows in every farm
    // (P:11578-11579), but only to a user who may read its type's farm (gate B11c G-10, G-19).
    .filter((move) => {
      const sides = farmSides(move).map((loc) => loc.slice(2));
      return sides.length
        ? sides.some((farm) => farmIds.includes(farm))
        : receiptFarms(move).some((farm) => scope.includes(farm));
    })
    .filter((move) => !kind || move.kind === kind)
    .filter((move) => !typeId || move.typeId === typeId || move.typeIdTo === typeId)
    .filter((move) => (!from || move.date >= from) && (!to || move.date <= to))
    .filter((move) => {
      if (!text) return true;
      const type = db.taraTypes.find((item) => item.id === move.typeId)?.name ?? '';
      const hay = [
        move.id,
        type,
        KIND_LABELS[move.kind],
        move.note,
        move.from ? labelOf(move.from) : '',
        move.to ? labelOf(move.to) : '',
      ].join(' ');
      return fold(hay).includes(text);
    });
  return {
    // Every receipt the user may read, of every farm in scope (P:11757).
    total: db.taraMoves.filter((move) => receiptFarms(move).some((farm) => scope.includes(farm)))
      .length,
    matched: matched.length,
    rows: matched.slice(0, limit).map((move) => receiptRow(move, money)),
  };
}

/** «Tara qəbzi — {id}» (P:11590-11609): the row, its value at the type's price and the money record it needs. */
function receiptDetail(move: TaraMove, money: boolean) {
  const type = db.taraTypes.find((item) => item.id === move.typeId);
  const value = type?.price ? Math.round((Math.abs(move.qtyMilli) * type.price) / 1000) : 0;
  return {
    ...receiptRow(move, money),
    value: money && value > 0 ? value : null,
    // The money record whose note names the receipt «({id})» (P:11600-11606): income for qaldi, expense for satis.
    moneyRecord:
      money && value > 0 && (move.kind === 'qaldi' || move.kind === 'satis')
        ? {
            kind: move.kind === 'qaldi' ? ('INCOME' as const) : ('EXPENSE' as const),
            docNo:
              db.financeEvents.find(
                (event) =>
                  // A voided record is no link (`finAct`, P:8209, gate B11c G-17).
                  event.status !== 'VOID' &&
                  event.kind === (move.kind === 'qaldi' ? 'INCOME' : 'EXPENSE') &&
                  (event.note ?? '').includes(`(${move.id})`),
              )?.docNo ?? null,
          }
        : null,
    who: move.who,
    createdAt: move.createdAt,
  };
}

const toggleBody = z.object({ active: z.boolean() });

const MOVE_KINDS = ['gonder', 'qayit', 'satis', 'alis', 'qaldi', 'itki', 'kocur'] as const;
const draftBody = z.object({
  farmId: z.string().nullable(),
  kind: z.enum(MOVE_KINDS),
  typeId: z.string(),
  qtyMilli: z.number().int(),
  from: z.string().nullable(),
  to: z.string().nullable(),
  depositQepik: z.number().int().nullable(),
});
type Draft = z.infer<typeof draftBody>;
const moveBody = draftBody.extend({ date: z.string(), note: z.string() });

const farmOf = (loc: string | null) => (loc?.startsWith('f:') ? loc.slice(2) : null);
const asLoc = (loc: string | null) => (loc as TaraLocation | null) ?? null;

/**
 * The «Tara qəbzi» form figures for a draft (P:11624-11658): the active types of the draft's farm, the «Haradan» /
 * «Hara» options of the kind, the balance line, the value at the type price, the open deposit of a «Haradan» party and
 * the over checks. Farms are the user's farms; parties the registry customers and suppliers of the farm.
 */
function movePreview(draft: Draft, request: Request) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const scope = scopeOf(request);
  // `_actFarmLoc` (P:11463): the active farm; the app writes a receipt in one farm only (owner OQ-2 c).
  const homeFarm = draft.farmId ?? scope[0] ?? 'f1';
  const farms = FARMS.filter((farm) => scope.includes(farm.id)).map((farm) => ({
    value: `f:${farm.id}`,
    label: farm.name,
  }));
  // `_taraParties` (P:11457-11461): the registry customers and suppliers of the farm, not off, by name.
  const parties = [
    ...new Set(
      db.parties
        .filter(
          (party) =>
            (party.type === 'CUSTOMER' || party.type === 'SUPPLIER') &&
            party.active &&
            (draft.farmId ? party.farmId === draft.farmId : scope.includes(party.farmId)),
        )
        .map((party) => party.name),
    ),
  ]
    .toSorted((a, b) => a.localeCompare(b, 'az'))
    .map((name) => ({ value: `p:${name}`, label: name }));
  // Parties holding any tara (P:11622), by label.
  const holders = calc.parties
    .filter((party) => db.taraTypes.some((type) => calc.balanceOf(party, type.id) > 4))
    .toSorted((a, b) => labelOf(a).localeCompare(labelOf(b), 'az'))
    .map((party) => ({ value: party, label: labelOf(party) }));
  const stockOf = (loc: string) => calc.balanceOf(loc as TaraLocation, draft.typeId);
  const fromOptions =
    draft.kind === 'alis'
      ? []
      : draft.kind === 'qayit' || draft.kind === 'qaldi'
        ? holders.filter((option) => stockOf(option.value) > 4)
        : draft.kind === 'itki'
          ? [...farms, ...holders].filter((option) => stockOf(option.value) > 4)
          : farms;
  const toOptions =
    draft.kind === 'alis' || draft.kind === 'qayit' || draft.kind === 'kocur'
      ? farms
      : draft.kind === 'satis' || draft.kind === 'gonder'
        ? parties
        : [];
  // `_locFarm(from, to)` (P:11448): the farm of a side, else the active farm; «Bütün bağlar» lists every farm's types.
  const typeFarm = farmOf(draft.from) ?? farmOf(draft.to) ?? draft.farmId;
  const shape = (type: TaraType) => ({
    id: type.id,
    name: type.name,
    unit: type.unit,
    price: type.price,
  });
  const types = db.taraTypes
    .filter(
      (type) => type.active && (typeFarm ? type.farmId === typeFarm : scope.includes(type.farmId)),
    )
    .map(shape);
  const found = db.taraTypes.find((type) => type.id === draft.typeId);
  const qty = Math.max(0, draft.qtyMilli);
  const balance = (() => {
    if (!found) return null;
    if (draft.kind === 'alis') {
      const loc = asLoc(draft.to) ?? (`f:${homeFarm}` as TaraLocation);
      const have = calc.balanceOf(loc, found.id);
      return {
        mode: 'ALIS' as const,
        label: labelOf(loc),
        haveMilli: have,
        afterMilli: qty > 0 ? have + qty : null,
      };
    }
    if (!draft.from) return { mode: 'NO_FROM' as const };
    const have = calc.balanceOf(draft.from as TaraLocation, found.id);
    return {
      mode: 'FROM' as const,
      label: labelOf(draft.from as TaraLocation),
      side: draft.from.startsWith('p:') ? ('PARTY' as const) : ('FARM' as const),
      haveMilli: have,
      isOver: qty > have + 4,
    };
  })();
  const value = found?.price ? Math.round((qty * found.price) / 1000) : 0;
  // `TC.dep[party]` (P:11628): the party's open deposit over every farm.
  const openDeposit = draft.from?.startsWith('p:')
    ? calc.depositAt(
        draft.from,
        FARMS.map((farm) => farm.id),
      )
    : null;
  return {
    types,
    type: found ? shape(found) : null,
    fromOptions,
    toOptions,
    balance,
    value: value > 0 ? value : null,
    openDeposit,
    depositOver:
      (draft.kind === 'qayit' || draft.kind === 'qaldi') &&
      (draft.depositQepik ?? 0) > 0 &&
      (draft.depositQepik ?? 0) > (openDeposit ?? 0),
  };
}

/** The first failing save rule (P:11645-11658), the money rules 10-11 aside (S3 B11d2); null when the draft may be written. */
function moveError(body: z.infer<typeof moveBody>, preview: ReturnType<typeof movePreview>) {
  const kind = body.kind;
  if (!preview.type) return 'Tara növü seçin';
  if ((kind === 'qayit' || kind === 'qaldi' || kind === 'itki') && !preview.fromOptions.length)
    return 'Bu tara növündə seçiləcək balans yoxdur';
  if (body.qtyMilli <= 0) return 'Say yazın';
  if (!body.date) return 'Tarix seçin';
  if (preview.fromOptions.length && !preview.fromOptions.some((o) => o.value === body.from))
    return '«Haradan» seçin';
  if (preview.toOptions.length && !preview.toOptions.some((o) => o.value === body.to))
    return '«Hara» seçin';
  if (body.from && body.to && body.from === body.to) return 'Haradan və hara eyni ola bilməz';
  if (kind === 'itki' && body.note.trim().length < 3) return 'İtki səbəbini qeyd xanasına yazın';
  if (preview.balance?.mode === 'FROM' && preview.balance.isOver) return 'Balans çatmır';
  if (preview.depositOver) return 'Depozit açıq depozitdən çoxdur';
  return null;
}

export const taraHandlers = [
  http.get(`${v1}/tara/types`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    return paged(
      typeRows(
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
      ),
      request,
    );
  }),

  http.get(`${v1}/tara/summary`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    return ok({ locationCount: locationCount(farmsOf(request).map((farm) => farm.id)) });
  }),

  http.get(`${v1}/tara/balances`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const isAllFarms = !new URL(request.url).searchParams.get('farmId');
    return ok(
      balanceRows(
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
        isAllFarms,
      ),
    );
  }),

  http.get(`${v1}/tara/types/:id/places`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const type = db.taraTypes.find((item) => item.id === params.id);
    if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    const isAllFarms = !new URL(request.url).searchParams.get('farmId');
    return ok(
      typePlaces(
        type.id,
        farmsOf(request).map((farm) => farm.id),
        isAllFarms,
      ),
    );
  }),

  http.get(`${v1}/tara/receipts`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    // A farm outside the user scope is refused (gate B11c G-20).
    const asked = new URL(request.url).searchParams.get('farmId');
    if (asked && !scopeOf(request).includes(asked)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    return ok(
      receiptRows(
        request,
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
      ),
    );
  }),

  http.get(`${v1}/tara/receipts/:id`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const move = db.taraMoves.find((item) => item.id === params.id);
    if (!move) return apiError(404, 'NOT_FOUND', 'Receipt not found');
    const scope = scopeOf(request);
    if (!receiptFarms(move).some((farm) => scope.includes(farm))) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    return ok(receiptDetail(move, seesMoney(request)));
  }),

  http.post(`${v1}/tara/receipts/preview`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = draftBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid draft');
    return ok(movePreview(body.data, request));
  }),

  // «Qəbzi yaz» (P:11665-11692): the receipt, a kocur's receiving-farm type, an itki's Ziyan row; audit «tara qəbzi».
  http.post(`${v1}/tara/receipts`, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const parsed = moveBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid receipt');
    const body = parsed.data;
    const preview = movePreview(body, request);
    const error = moveError(body, preview);
    if (error) return apiError(422, 'VALIDATION', error, { rule: 'R-54' });
    const type = db.taraTypes.find((item) => item.id === body.typeId);
    if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    const from = body.kind === 'alis' ? null : asLoc(body.from);
    const to = preview.toOptions.length ? asLoc(body.to) : null;
    const sides = [farmOf(from), farmOf(to)].filter((farm): farm is string => !!farm);
    const scope = scopeOf(request);
    if (sides.some((farm) => !scope.includes(farm))) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    // A period lock on a farm side, else on the type's farm (P:11673).
    const lockFarms = sides.length ? sides : [type.farmId];
    if (lockFarms.some((farm) => isLocked(farm, body.date))) return locked(lockFarms, body.date);
    const seq = Math.max(0, ...db.taraMoves.map((move) => Number(move.id.slice(3)))) + 1;
    const id = `TA-${String(seq).padStart(3, '0')}`;
    // A transfer into another farm lands on its same-name type, else on a new type with the sender's price
    // (P:11674-11680); the prototype's default life is 5 years (P:7479).
    const toFarm = farmOf(to);
    let typeIdTo: string | undefined;
    if (body.kind === 'kocur' && toFarm && type.farmId !== toFarm) {
      const same = db.taraTypes.find(
        (item) => item.farmId === toFarm && fold(item.name.trim()) === fold(type.name.trim()),
      );
      if (same) typeIdTo = same.id;
      else {
        const created: TaraType = {
          ...type,
          id: `tt-${toFarm}-${String(seq)}`,
          farmId: toFarm,
          note: '',
          lifeYears: 5,
          active: true,
        };
        db.taraTypes = [...db.taraTypes, created];
        typeIdTo = created.id;
      }
    }
    const user = userFromRequest(request);
    db.taraMoves = [
      ...db.taraMoves,
      {
        id,
        kind: body.kind,
        typeId: type.id,
        ...(typeIdTo ? { typeIdTo } : {}),
        qtyMilli: body.qtyMilli,
        date: body.date,
        from,
        to,
        depozit: body.depositQepik && body.depositQepik > 0 ? body.depositQepik : null,
        note: body.note.trim(),
        who: user?.name ?? '',
        createdAt: new Date().toISOString(),
      },
    ];
    // An itki writes a Ziyan row «Tara itkisi — …» (P:11688).
    if (body.kind === 'itki') {
      const qtyText = `${String(body.qtyMilli / 1000)} ${type.unit}`;
      db.writeOffs = [
        ...db.writeOffs,
        {
          id: `zy-${id}`,
          farmId: farmOf(from) ?? type.farmId,
          businessDate: body.date,
          category: 'OTHER',
          parcelId: null,
          description: `Tara itkisi — ${qtyText} ${type.name}${from ? ` (${labelOf(from)})` : ''}: ${body.note.trim()}`,
          quantityMilli: body.qtyMilli,
          unit: type.unit,
          value: preview.value,
          reason: body.note.trim(),
          materialId: null,
          machineId: null,
          createdByName: user?.name ?? null,
          createdAt: new Date().toISOString(),
        },
      ];
    }
    return ok({ id, lossRecorded: body.kind === 'itki' });
  }),

  // «Aktiv» / «Deaktiv» (P:11489-11491); the backend writes the audit «aktivləşdirildi / deaktiv edildi».
  http.patch(`${v1}/tara/types/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = toggleBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'active is required');
    const type = db.taraTypes.find((item) => item.id === params.id);
    if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    if (!farmsOf(request).some((farm) => farm.id === type.farmId)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    db.taraTypes = db.taraTypes.map((item): TaraType =>
      item.id === type.id ? { ...item, active: body.data.active } : item,
    );
    return ok(typeRows([type.farmId], seesMoney(request)).find((item) => item.id === type.id));
  }),
];
