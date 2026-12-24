import { http } from '../journal';
import { z } from 'zod';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { FINANCE_CATEGORIES, type FinanceEvent } from '../finance';
import { settingOf, STAMP, USERS } from '../fixtures';
import { apiError, ok } from '../respond';
import { askedFarmId, deleteRefusal, guard, seesMoney, userFromRequest } from '../session';
import {
  cashPersonRefusal,
  isLocked,
  kassaOf,
  locked,
  WRITERS as FINANCE_WRITERS,
} from './finance';
import { MATERIALS } from '../materials';
import { isDepositTaken, taraCalc, type TaraLocation, type TaraMove, type TaraType } from '../tara';
import { unitTexts } from '../units';
import { farmsOf, paged, READERS, WRITERS } from './materials';

// NOT IN BACKEND YET (AN-90, inferred paths and names): the Tara tab (S3 B11, owner Q49 a). Every figure comes from
// `taraCalc` here, never from the app.
const v1 = `${env.apiBaseUrl}/v1`;
/**
 * An orchard's name from the accounts' own orchards (as `land.ts` / `parties.ts`): FARMS holds only the demo farms, so
 * the season and «Test Bağı» orchards had none (gate BG5 G-35). The rows that ask are already scoped by `scopeOf`.
 */
const farmName = (farmId: string) =>
  USERS.flatMap((user) => user.farms).find((farm) => farm.id === farmId)?.name ?? '';

/** The unit row a type's stored text names (mock `units.ts` `unitTexts`): the backend's `unitId`. */
const unitIdOf = (text: string) =>
  db.units.find((unit) => unitTexts(unit).includes(text))?.id ?? '';
const hasMoves = (typeId: string) =>
  db.taraMoves.some((move) => move.typeId === typeId || move.typeIdTo === typeId);

/** `TaraTypeResponseDTO` (BW8h4): `price` left out for a role without finance read (R-63, owner Q88 a). */
function typeDto(type: TaraType, money: boolean) {
  return {
    id: type.id,
    createdAt: type.createdAt ?? STAMP,
    updatedAt: type.updatedAt ?? STAMP,
    farmId: type.farmId,
    name: type.name,
    unitId: unitIdOf(type.unit),
    ...(money ? { price: type.price } : {}),
    lifeYears: type.lifeYears,
    note: type.note || null,
    active: type.active,
  };
}
/**
 * The types of the farms in scope (P:11481-11482): the DTO with the totals «bağda / kənarda» and
 * their sum, whether a receipt names the type and the farm's name.
 */
function typeRows(farmIds: string[], money: boolean) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  return db.taraTypes
    .filter((type) => farmIds.includes(type.farmId))
    .map((type) => {
      const inFarmMilli = farmIds.reduce(
        (sum, farm) => sum + calc.balanceOf(`f:${farm}`, type.id),
        0,
      );
      const outMilli = calc.parties.reduce(
        (sum, party) => sum + calc.ownAt(party, type.id, farmIds),
        0,
      );
      return {
        ...typeDto(type, money),
        inFarmMilli,
        outMilli,
        totalMilli: inFarmMilli + outMilli,
        hasReceipts: hasMoves(type.id),
        farmName: farmName(type.farmId),
      };
    });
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

/**
 * `cfgTaraDays` (P:6963, P:11462): a party holding tara longer than the orchard's «Kənar tara xəbərdarlığı» is flagged
 * (AN-90); over several orchards («Bütün bağlar») the smallest of them.
 */
const taraDays = (farmIds: readonly string[]) =>
  Math.min(...farmIds.map((farmId) => settingOf(farmId, 'taraWarnDays')));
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

/** The registry party a tara place `p:{name}` names in the type's farm (switched-off ones too), else a stand-in id. */
export const partyOf = (loc: TaraLocation, farmId: string) => {
  const name = loc.slice(2);
  const party = db.parties.find((item) => item.farmId === farmId && item.name === name);
  return { id: party?.id ?? `party:${name}`, name };
};

/**
 * A form place as the store keeps it (D-h1): BW8h6 names a party by its registry id, `p:{partyId}` (a stand-in
 * `p:party:{name}` too); the store and `taraCalc` key parties by name, `p:{name}`. A `p:{name}` (the finance sale, older
 * callers) stays as it is.
 */
export function storeLoc(loc: string | null): TaraLocation | null {
  if (!loc) return null;
  if (!loc.startsWith('p:')) return loc as TaraLocation;
  const key = loc.slice(2);
  if (key.startsWith('party:')) return `p:${key.slice('party:'.length)}`;
  const party = db.parties.find((item) => item.id === key);
  return party ? `p:${party.name}` : (loc as TaraLocation);
}
/** A store place as the forms name it (BW8h6): a party by its registry id in the farm. */
const formLoc = (loc: TaraLocation, farmId: string) =>
  loc.startsWith('p:') ? `p:${partyOf(loc, farmId).id}` : loc;

/** The type at the place is to be counted again (BE tara-move.repo.ts `recounts`): a sale void noted it (`recountAfter`). */
const recountKey = (typeId: string, loc: string) => `${typeId}|${loc}`;

/** The voided sale's moves a later count had counted: both their places are to be counted again. */
export function recountAfter(all: readonly TaraMove[], undone: readonly TaraMove[]) {
  for (const move of undone) {
    for (const loc of [move.from, move.to]) {
      const isCounted = all
        .slice(all.indexOf(move) + 1)
        .some((item) => item.kind === 'sayim' && item.typeId === move.typeId && item.from === loc);
      if (loc && isCounted) db.taraRecounts.add(recountKey(move.typeId, loc));
    }
  }
}

/**
 * The balance places of the farms in scope (P:11513-11574): farm stores and parties by their own share, each with its
 * types (the party age: the oldest in-scope batch, else the last send; the FIFO batches) and the place figures the app
 * shows but does not compute: the total, the oldest age, the warning (`cfgTaraDays`), the open deposit, the owning farms.
 */
export function placeFigures(farmIds: string[]) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const types = db.taraTypes.filter((type) => farmIds.includes(type.farmId));
  const days = taraDays(farmIds);
  const qtyAt = (loc: TaraLocation, typeId: string) =>
    loc.startsWith('f:') ? calc.balanceOf(loc, typeId) : calc.ownAt(loc, typeId, farmIds);
  const locations: TaraLocation[] = [
    ...farmIds.map((farm): TaraLocation => `f:${farm}`),
    ...calc.parties,
  ];
  const places = locations.map((loc) => {
    const isParty = loc.startsWith('p:');
    const items = types
      .map((type) => {
        const qtyMilli = qtyAt(loc, type.id);
        const batches = isParty ? calc.batchesAt(loc, type.id, farmIds) : [];
        const age =
          isParty && qtyMilli > 4
            ? ageOf(batches[0]?.date ?? calc.lastOutAt(loc, type.id) ?? calc.lastOutAt(loc))
            : null;
        return {
          typeId: type.id,
          qtyMilli,
          ageDays: age,
          isWarn: (age ?? 0) > days,
          recountDue: db.taraRecounts.has(recountKey(type.id, loc)),
          batchCount: batches.length,
          batches: batches.map((batch) => ({ ...batch, ageDays: ageOf(batch.date) })),
        };
      })
      .filter((item) => Math.abs(item.qtyMilli) > 4 || item.recountDue);
    const ages = items.map((item) => item.ageDays).filter((age): age is number => age !== null);
    const oldest = ages.length ? Math.max(...ages) : null;
    return {
      loc,
      isParty,
      totalMilli: items.reduce((sum, item) => sum + item.qtyMilli, 0),
      ageDays: oldest,
      ageTypeCount: ages.length,
      isWarn: (oldest ?? 0) > days,
      deposit: isParty ? calc.depositAt(loc, farmIds) : 0,
      // «Bütün bağlar»: the farms owning tara at a party (`_tSrc`, P:11455).
      sourceFarms: farmIds
        .filter((farm) => types.some((type) => calc.ownAt(loc, type.id, [farm]) > 4))
        .map(farmName),
      items,
    };
  });
  return new Map(
    places.filter((place) => place.items.length > 0).map((place) => [place.loc, place]),
  );
}

/**
 * `GET /v1/tara/balances` (openapi `TaraBalanceResponseDTO`, BW8h5): one row per type and place, by type name, the
 * store first, then the parties by name; zero balances left out. The row extras carry what the backend lacks: BR-55
 * `placeTotalMilli`, BR-52 the ages and batches, BR-50 `deposit` (money roles, R-63), BR-05 `farmId` and `sourceFarms`
 * on `farmId=all`.
 */
function balanceRows(farmIds: string[], money: boolean, typeId: string | null) {
  const places = placeFigures(farmIds);
  const byLabel = (a: TaraLocation, b: TaraLocation) => labelOf(a).localeCompare(labelOf(b), 'az');
  const parties = [...places.values()]
    .filter((place) => place.isParty)
    .map((place) => place.loc)
    .toSorted(byLabel);
  return db.taraTypes
    .filter((type) => farmIds.includes(type.farmId) && (!typeId || type.id === typeId))
    .toSorted((a, b) => a.name.localeCompare(b.name, 'az') || a.id.localeCompare(b.id))
    .flatMap((type) =>
      [`f:${type.farmId}` as TaraLocation, ...parties].flatMap((loc) => {
        const place = places.get(loc);
        const item = place?.items.find((entry) => entry.typeId === type.id);
        if (!place || !item) return [];
        const party = place.isParty ? partyOf(loc, type.farmId) : null;
        return [
          {
            farmId: type.farmId,
            typeId: type.id,
            typeName: type.name,
            unitId: unitIdOf(type.unit),
            partyId: party?.id ?? null,
            partyName: party?.name ?? null,
            balanceMilli: item.qtyMilli,
            placeTotalMilli: place.totalMilli,
            recountDue: item.recountDue,
            ...(place.isParty
              ? {
                  ageDays: item.ageDays,
                  isWarn: item.isWarn,
                  batchCount: item.batchCount,
                  batches: item.batches,
                  placeAgeDays: place.ageDays,
                  placeAgeTypeCount: place.ageTypeCount,
                  placeIsWarn: place.isWarn,
                  ...(money ? { deposit: place.deposit > 0 ? place.deposit : null } : {}),
                  sourceFarms: place.sourceFarms,
                }
              : {}),
          },
        ];
      }),
    );
}

/** The BR-55 totals of the balance block (P:11513-11516): in the stores, at the parties, and how many parties. */
function balanceTotals(farmIds: string[]) {
  const places = [...placeFigures(farmIds).values()];
  const sum = (isParty: boolean) =>
    places
      .filter((place) => place.isParty === isParty)
      .reduce((total, place) => total + place.totalMilli, 0);
  return {
    inFarmMilli: sum(false),
    outsideMilli: sum(true),
    partyCount: places.filter(
      (place) => place.isParty && place.items.some((item) => Math.abs(item.qtyMilli) > 4),
    ).length,
  };
}

/**
 * «Bağlararası köçürmə» (P:11469-11479): every farm-to-farm `kocur` adds its qty to the pair (lower farm id, its type,
 * higher farm id, its type) when it goes lower → higher and takes it off the other way, so a transfer back is a return;
 * |net| ≤ 0.004 drops. The in list holds the pairs held by the scope's farms, the out list those the active farm owns
 * (none in «Bütün bağlar»); qR = min(net, the holder's balance of its type) gives «Qaytar» in one farm only.
 */
function transfers(farmIds: readonly string[], activeFarm: string | null) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const net = new Map<string, number>();
  const sorted = db.taraMoves.toSorted(
    (a, b) => a.date.localeCompare(b.date) || Number(a.id.slice(3)) - Number(b.id.slice(3)),
  );
  for (const move of sorted) {
    const from = farmOf(move.from);
    const to = farmOf(move.to);
    if (move.kind !== 'kocur' || !from || !to || from === to) continue;
    const typeTo = move.typeIdTo ?? move.typeId;
    const forward = from < to;
    const key = forward
      ? `${from}|${move.typeId}|${to}|${typeTo}`
      : `${to}|${typeTo}|${from}|${move.typeId}`;
    net.set(key, (net.get(key) ?? 0) + (forward ? move.qtyMilli : -move.qtyMilli));
  }
  const typeOf = (id: string) => db.taraTypes.find((type) => type.id === id);
  const pairs = [...net].flatMap(([key, qty]) => {
    if (Math.abs(qty) <= 4) return [];
    const [a = '', ta = '', b = '', tb = ''] = key.split('|');
    return qty > 0
      ? [{ key, owner: a, tOwn: ta, holder: b, tHold: tb, qtyMilli: qty }]
      : [{ key, owner: b, tOwn: tb, holder: a, tHold: ta, qtyMilli: -qty }];
  });
  return {
    inRows: pairs
      .filter((pair) => farmIds.includes(pair.holder))
      .map((pair) => {
        const returnMilli = Math.max(
          0,
          Math.min(pair.qtyMilli, calc.balanceOf(`f:${pair.holder}`, pair.tHold)),
        );
        return {
          key: pair.key,
          typeId: pair.tHold,
          typeIdTo: pair.tOwn,
          name: typeOf(pair.tHold)?.name ?? '—',
          qtyMilli: pair.qtyMilli,
          ownerFarmId: pair.owner,
          ownerLabel: farmName(pair.owner),
          holderFarmId: pair.holder,
          returnMilli: activeFarm && returnMilli > 4 ? returnMilli : null,
        };
      }),
    outRows: pairs
      .filter((pair) => activeFarm !== null && pair.owner === activeFarm)
      .map((pair) => ({
        key: pair.key,
        typeId: pair.tOwn,
        name: typeOf(pair.tOwn)?.name ?? '—',
        qtyMilli: pair.qtyMilli,
        holderFarmId: pair.holder,
        holderLabel: farmName(pair.holder),
      })),
  };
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
/** Every farm the user may read: the orchards it holds (an empty `farmIds` = its organisation's, gate BG5 G-25). */
const scopeOf = (request: Request) => userFromRequest(request)?.farms.map((farm) => farm.id) ?? [];

/** The backend kind of a stored receipt (D-h6); «qaldı» has none yet: `LEFT` is the pending kind of BR-51. */
const WIRE_KIND = {
  alis: 'PURCHASE',
  gonder: 'SHIP',
  qayit: 'RETURN',
  satis: 'SALE',
  qaldi: 'LEFT',
  itki: 'LOSS',
  kocur: 'TRANSFER',
  sayim: 'COUNT',
} as const;
const wireKind = (move: TaraMove) => (move.opening ? 'OPENING' : WIRE_KIND[move.kind]);

/**
 * A journal row as `TaraMoveResponseDTO` (BW8h5): the receipt's farm (its type's), the party by its registry id, the
 * receiving farm of a transfer (or of a return into another farm, owner Q91 a), the note as `reason`; the money keys
 * only for a role with money (R-63, owner Q88 a; a purchase's price and amount at the type price). Extras: BR-55
 * `partyName` and `ret` (a transfer back, P:11586), BR-50 `deposit`.
 */
function moveDto(move: TaraMove, money: boolean) {
  const type = db.taraTypes.find((item) => item.id === move.typeId);
  const farmId = type?.farmId ?? farmOf(move.from) ?? farmOf(move.to) ?? '';
  const partySide = [move.from, move.to].find((loc) => loc?.startsWith('p:')) ?? null;
  const toFarm = farmOf(move.to);
  const kind = wireKind(move);
  const price = kind === 'PURCHASE' ? (type?.price ?? null) : null;
  return {
    id: move.id,
    createdAt: move.createdAt,
    updatedAt: move.createdAt,
    farmId,
    docNo: move.id,
    businessDate: move.date,
    kind,
    typeId: move.typeId,
    quantityMilli: move.qtyMilli,
    // A count without its figure reads «—» (P:11587, gate B11c G-13).
    countedMilli: move.kind === 'sayim' ? (move.totalMilli ?? null) : null,
    partyId: partySide ? partyOf(partySide, farmId).id : null,
    toFarmId: toFarm && toFarm !== farmId ? toFarm : null,
    toTypeId: move.typeIdTo ?? null,
    reason: move.note || null,
    isRetro: false,
    noMoneyRecord: false,
    ...(money
      ? {
          unitPrice: price,
          amount: price ? Math.round((move.qtyMilli * price) / 1000) : null,
          payMethod: null,
          dueDate: null,
          assignedById: null,
          paidById: null,
          paidByUser: false,
          depositQepik: move.depozit || null,
          depositPersonId: move.depositKassa?.personId ?? null,
          depositPersonUser: false,
        }
      : {}),
  };
}
/** A journal row: the move, its party's name and whether it is a transfer back. */
const moveRow = (move: TaraMove, money: boolean) => ({
  ...moveDto(move, money),
  partyName: [move.from, move.to].find((loc) => loc?.startsWith('p:'))?.slice(2) ?? null,
  ret: !!move.ret,
});

/**
 * «Qəbz jurnalı» (P:11575-11589): newest first; an active farm keeps the receipts with it on a side and those with no
 * farm side; kind (the backend enum), type (`typeId` or `typeIdTo`), date range (inclusive) and the pending text search
 * `q` (BR-55, owner Q546 b).
 */
function moveRows(request: Request, farmIds: string[], money: boolean) {
  const query = new URL(request.url).searchParams;
  const kind = query.get('kind') ?? '';
  const typeId = query.get('typeId') ?? '';
  const from = query.get('from') ?? '';
  const to = query.get('to') ?? '';
  const text = fold((query.get('q') ?? '').trim());
  const scope = scopeOf(request);
  return (
    db.taraMoves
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
      // Pending BR-86: «Sayım» (COUNT) lists the opening stock too, a count receipt in the prototype (P:11586, P:11732).
      .filter((move) => !kind || wireKind(move) === kind || (kind === 'COUNT' && !!move.opening))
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
      })
      .map((move) => moveRow(move, money))
  );
}

/**
 * «Tara qəbzi — {docNo}» (P:11590-11609, pending BR-55): the journal row, its value at the type's price, the money
 * record it needs and who wrote it.
 */
function receiptDetail(move: TaraMove, money: boolean) {
  const type = db.taraTypes.find((item) => item.id === move.typeId);
  const value = type?.price ? Math.round((Math.abs(move.qtyMilli) * type.price) / 1000) : 0;
  return {
    ...moveRow(move, money),
    value: money && value > 0 ? value : null,
    // The income whose note names a qaldı receipt «({id})» (P:11600-11606); satış writes none (owner Q453 b).
    moneyRecord:
      money && value > 0 && move.kind === 'qaldi'
        ? {
            docNo:
              db.financeEvents.find(
                (event) =>
                  // A voided record is no link (`finAct`, P:8209, gate B11c G-17).
                  event.status !== 'VOID' &&
                  event.kind === 'INCOME' &&
                  (event.note ?? '').includes(`(${move.id})`),
              )?.docNo ?? null,
          }
        : null,
    who: move.who,
  };
}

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
/** The alış «Pul qeydi — SƏRMAYƏ» block (P:6244-6275, S3 B11d2). */
const moneyBody = z.object({
  amountQepik: z.number().int().positive(),
  partyId: z.string().nullable(),
  payment: z.enum(['PAID', 'OWED']),
  dueDate: z.string().nullable(),
  assignedById: z.string(),
  paidById: z.string().nullable(),
});
/** A receipt write; the finance «other-income» handler takes the same body for a pending «qaldı» (S3 B11d2). */
export const taraMoveBody = draftBody.extend({
  date: z.string(),
  note: z.string(),
  money: moneyBody.nullish(),
  /** The inter-farm «Qaytar» (P:11478): the owner farm's type and the return flag. */
  typeIdTo: z.string().nullish(),
  ret: z.boolean().nullish(),
  /** BR-50 (owner Q460 a, Q467 a): who takes the deposit into / pays it out of the kassa. */
  depositPersonId: z.string().nullish(),
});
const moveBody = taraMoveBody;
export type TaraMoveBody = z.infer<typeof taraMoveBody>;
const nextMoveId = () =>
  `TA-${String(Math.max(0, ...db.taraMoves.map((move) => Number(move.id.slice(3)))) + 1).padStart(3, '0')}`;

/** A registry party of the farm by its tara label, the wanted types first (P:11667, P:11691). */
function partyByName(name: string, farmId: string, types: readonly string[]) {
  const named = db.parties.filter(
    (party) => party.farmId === farmId && party.active && party.name === name,
  );
  const party = named.find((item) => types.includes(item.type)) ?? named[0];
  return party ? { id: party.id, name: party.name } : null;
}

const farmOf = (loc: string | null) => (loc?.startsWith('f:') ? loc.slice(2) : null);
const asLoc = (loc: string | null) => (loc as TaraLocation | null) ?? null;

/**
 * The «Tara qəbzi» form figures for a draft (P:11624-11658): the active types of the draft's farm, the «Haradan» /
 * «Hara» options of the kind, the balance line, the value at the type price, the open deposit of a «Haradan» party and
 * the over checks. Farms are the user's farms; parties the registry customers and suppliers of the farm.
 */
function movePreview(input: Draft, request: Request, money = true) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const scope = scopeOf(request);
  // The places as the store keys them; the options name a party by its id (BW8h6).
  const draft = { ...input, from: storeLoc(input.from), to: storeLoc(input.to) };
  // `_actFarmLoc` (P:11463): the active farm; the app writes a receipt in one farm only (owner OQ-2 c).
  const homeFarm = draft.farmId ?? scope[0] ?? 'f1';
  const farms = (userFromRequest(request)?.farms ?? []).map((farm) => ({
    value: `f:${farm.id}`,
    label: farm.name,
  }));
  const typeFarm = typeFarmOf(draft) ?? homeFarm;
  const found = db.taraTypes.find((type) => type.id === draft.typeId);
  // `_taraParties` (P:11457-11461): the registry customers and suppliers of the farm, not off, by name.
  const parties = db.parties
    .filter(
      (party) =>
        (party.type === 'CUSTOMER' || party.type === 'SUPPLIER') &&
        party.active &&
        // The parties of the farm the save writes: the «Haradan» one of a ship or a sale.
        party.farmId === (farmOf(draft.from) ?? homeFarm),
    )
    .toSorted((a, b) => a.name.localeCompare(b.name, 'az'))
    .map((party) => ({ value: `p:${party.id}`, label: party.name }));
  // Parties holding any tara (P:11622), by label.
  const holders = calc.parties
    .filter((party) => db.taraTypes.some((type) => calc.balanceOf(party, type.id) > 4))
    .toSorted((a, b) => labelOf(a).localeCompare(labelOf(b), 'az'))
    .map((party) => ({ value: formLoc(party, homeFarm), label: labelOf(party) }));
  const stockOf = (loc: string) => calc.balanceOf(storeLoc(loc) ?? 'f:', draft.typeId);
  const fromOptions =
    draft.kind === 'alis'
      ? []
      : draft.kind === 'qayit' || draft.kind === 'qaldi'
        ? holders.filter((option) => stockOf(option.value) > 4)
        : draft.kind === 'itki'
          ? // The type's own store, then its holders.
            [...farms.filter((farm) => farm.value === `f:${typeFarm}`), ...holders].filter(
              (option) => stockOf(option.value) > 4,
            )
          : farms;
  const toOptions =
    draft.kind === 'alis' || draft.kind === 'qayit'
      ? farms
      : draft.kind === 'kocur'
        ? farms.filter((farm) => farm.value !== `f:${farmOf(draft.from) ?? homeFarm}`)
        : draft.kind === 'satis' || draft.kind === 'gonder'
          ? parties
          : [];
  // `_locFarm(from, to)` (P:11448): the farm of a side, else the active farm; «Bütün bağlar» lists every farm's types.
  // Owner Q91 a: a party gives back the active farm's tara, also into another farm, so qayıt keeps the active farm's
  // types (the receiving farm's same-name type is the backend's, on the write).
  const shape = (type: TaraType) => ({
    id: type.id,
    name: type.name,
    unit: type.unit,
    ...(money ? { price: type.price } : {}),
  });
  const types = db.taraTypes.filter((type) => type.active && type.farmId === typeFarm).map(shape);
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
    const have = calc.balanceOf(draft.from, found.id);
    return {
      mode: 'FROM' as const,
      label: labelOf(draft.from),
      side: draft.from.startsWith('p:') ? ('PARTY' as const) : ('FARM' as const),
      haveMilli: have,
      isOver: qty > have + 4,
    };
  })();
  const value = money && found?.price ? Math.round((qty * found.price) / 1000) : 0;
  // `TC.dep[party]` (P:11628): the party's open deposit over every farm the user holds (gate BG5 G-35).
  const openDeposit = draft.from?.startsWith('p:') ? calc.depositAt(draft.from, scope) : null;
  // qaldı with a value (S3 B11d2): the Gəlir drawer prefill — the next number and the party. satış: none (owner Q453 b).
  const moneyLink =
    value > 0 && draft.kind === 'qaldi'
      ? {
          nextId: nextMoveId(),
          party: draft.from?.startsWith('p:')
            ? partyByName(draft.from.slice(2), homeFarm, ['CUSTOMER'])
            : null,
        }
      : null;
  return {
    types,
    type: found ? shape(found) : null,
    fromOptions,
    toOptions,
    balance,
    ...(money ? { value: value > 0 ? value : null, openDeposit } : {}),
    depositOver:
      (draft.kind === 'qayit' || draft.kind === 'qaldi') &&
      (draft.depositQepik ?? 0) > 0 &&
      (draft.depositQepik ?? 0) > (openDeposit ?? 0),
    moneyLink,
  };
}

/** The farm whose types a draft takes (BE `receiptFields`): a side's farm, else the active one; a return the active one. */
const typeFarmOf = (draft: Pick<Draft, 'farmId' | 'kind' | 'from' | 'to'>) =>
  draft.kind === 'qayit' ? draft.farmId : (farmOf(draft.from) ?? farmOf(draft.to) ?? draft.farmId);

/**
 * What the backend's receipt preview refuses, in its order (BE tara-preview.service.ts:158-197): a deposit on a kind
 * without one, a deposit without the right, a transfer to the same farm, a party not of the farm, a type not of the farm or
 * switched off (but on a return).
 */
async function previewRefusal(request: Request, draft: Draft) {
  const takesDeposit = isDepositTaken(draft.kind);
  const paysBack = draft.kind === 'qayit' || draft.kind === 'qaldi';
  if (draft.depositQepik !== null) {
    if (!takesDeposit && !paysBack)
      return apiError(422, 'VALIDATION', 'This kind takes no deposit', {
        details: { field: 'depositQepik' },
      });
    const denied = await depositDenied(request, depositKassaOf(draft) ?? '', takesDeposit);
    if (denied) return denied;
  }
  const farmId = draft.kind === 'qayit' ? draft.farmId : (farmOf(draft.from) ?? draft.farmId);
  if (draft.kind === 'kocur' && farmOf(draft.to) === farmId)
    return refused('3.7.5-tara-transfer', 'toFarmId', 'The tara goes to another farm');
  const partyLoc = takesDeposit ? draft.to : draft.from;
  if (partyLoc?.startsWith('p:')) {
    const party = db.parties.find(
      (item) => item.id === partyLoc.slice(2) && item.farmId === farmId,
    );
    const usable = takesDeposit
      ? !!party && party.active && (party.type === 'CUSTOMER' || party.type === 'SUPPLIER')
      : !!party || partyLoc.startsWith('p:party:');
    if (!usable) return refused('3.10.5-fk', 'partyId', 'partyId must name a party of this farm');
  }
  return typeRefusal(draft.typeId, typeFarmOf(draft) ?? '', draft.kind === 'qayit');
}
/** BE `assertTypeUsable`; no type is no refusal. */
function typeRefusal(typeId: string, farmId: string, inactiveToo: boolean) {
  if (typeId === '') return null;
  const type = db.taraTypes.find((item) => item.id === typeId && item.farmId === farmId);
  if (!type)
    return refused('3.10.5-fk', 'typeId', 'typeId must name a live tara type of this farm');
  if (!type.active && !inactiveToo)
    return refused('3.7.5-tara-inactive', 'typeId', 'An inactive tara type takes no new movement');
  return null;
}
/** BE `depositCell`: Sahib, Mühasib and Menecer at Finance «Tam» on the kassa's farm; a payback also needs the money. */
const depositDenied = (request: Request, farmId: string, isIn: boolean) =>
  guard(request, ['OWNER', 'ACCOUNTANT', 'MANAGER'], { module: 'finance', farmId }).then(
    (denied) =>
      denied ??
      (isIn
        ? null
        : guard(request, ['OWNER', 'ACCOUNTANT', 'MANAGER'], {
            farmId,
            toggle: 'finance.SEE_MONEY',
          })),
  );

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
  // Rules 10-11 (P:11656-11658): an alış money record needs its persons; the payer may pay out of the kassa (R-53).
  if (body.money && kind === 'alis') {
    if (!body.money.assignedById) return 'Tapşırıq verəni seçin (pul qeydi üçün)';
    if (body.money.payment === 'PAID') {
      if (!body.money.paidById) return 'Ödəyəni seçin (nağd çıxış)';
    }
  }
  return null;
}

/**
 * The checks of a receipt write (P:11645-11673): the rules, the user's farms, the period lock; null when it may be
 * written. The finance «other-income» handler runs them for a pending «qaldı» before the income (S3 B11d2).
 */
export function taraMoveRefusal(request: Request, sent: TaraMoveBody) {
  // A party named by its name (the finance tests) or by its id (BW8h6) is compared as the options name it.
  const partyFarm =
    sent.farmId ?? db.taraTypes.find((item) => item.id === sent.typeId)?.farmId ?? '';
  const asForm = (loc: string | null) => {
    const kept = storeLoc(loc);
    return kept ? formLoc(kept, partyFarm) : null;
  };
  const body = { ...sent, from: asForm(sent.from), to: asForm(sent.to) };
  const preview = movePreview(body, request);
  const error = moveError(body, preview);
  if (error) return apiError(422, 'VALIDATION', error, { rule: 'R-54' });
  const type = db.taraTypes.find((item) => item.id === body.typeId);
  if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
  const sides = moveSides(body, preview);
  const scope = scopeOf(request);
  if (sides.some((farm) => !scope.includes(farm))) {
    return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
  }
  const deposit = depositOf(body);
  if (deposit > 0) {
    const refused = depositPersonRefusal(request, body);
    if (refused) return refused;
  }
  // A period lock on a farm side, else on the type's farm (P:11673).
  const lockFarms = sides.length ? sides : [type.farmId];
  if (lockFarms.some((farm) => isLocked(farm, body.date))) return locked(lockFarms, body.date);
  const kassaFarm = depositKassaOf(body);
  if (deposit > 0 && kassaFarm && !isDepositTaken(body.kind) && deposit > kassaOf(kassaFarm)) {
    return apiError(409, 'OVERDRAFT', 'Deposit is over the farm cash balance', {
      rule: 'R-01',
      details: { balance: kassaOf(kassaFarm), farmId: kassaFarm },
    });
  }
  return null;
}

/**
 * BR-50 (owner Q460 a, Q467): the deposit moves the kassa of the receipt's farm side (the sending farm of a gonder /
 * satış, the receiving farm of a qayıt, the active farm of a qaldı). The person takes the money in (R-53 «in») or pays
 * it out (R-53 «out»); a deposit paid back may not take the kassa below zero (R-01). Checked after the period lock, in
 * the backend's order 422 → 423 → 409.
 */
function depositKassaOf(body: Draft) {
  const type = db.taraTypes.find((item) => item.id === body.typeId);
  return (
    farmOf(body.kind === 'alis' ? null : body.from) ??
    farmOf(body.to) ??
    body.farmId ??
    type?.farmId ??
    null
  );
}
const depositOf = (body: TaraMoveBody) => Math.max(0, body.depositQepik ?? 0);

/** Who takes the deposit in or pays it out: the kassa's cash list, employees with the grant and system users (R-53). */
function depositPersonRefusal(request: Request, body: TaraMoveBody) {
  const direction = isDepositTaken(body.kind) ? 'IN' : 'OUT';
  if (!body.depositPersonId)
    return refused('R-26', 'depositPersonId', 'A deposit names who took or paid it');
  return cashPersonRefusal(
    request,
    'depositPersonId',
    body.depositPersonId,
    depositKassaOf(body) ?? '',
    direction,
    false,
  );
}

function moveSides(body: TaraMoveBody, preview: ReturnType<typeof movePreview>) {
  const from = body.kind === 'alis' ? null : asLoc(body.from);
  const to = preview.toOptions.length ? asLoc(body.to) : null;
  return [farmOf(from), farmOf(to)].filter((farm): farm is string => !!farm);
}

/**
 * Writes a receipt `taraMoveRefusal` let through (P:11665-11692): a transfer or a return into another farm lands on
 * its same-name type, else on a new type with the sender's price (P:11674-11680, owner Q91 a); an itki writes its Ziyan
 * row (P:11688); an alış with money its «sərmayə» record `SR-NNN` (P:11682-11687).
 */
export function writeTaraMove(request: Request, body: TaraMoveBody) {
  const preview = movePreview(body, request);
  const type = db.taraTypes.find((item) => item.id === body.typeId);
  if (!type) throw new Error('writeTaraMove without its checks');
  const from = body.kind === 'alis' ? null : storeLoc(body.from);
  // The kinds with a «Hara» (P:11624-11629) keep it; qaldı and itki have none.
  const to = body.kind === 'qaldi' || body.kind === 'itki' ? null : storeLoc(body.to);
  const id = nextMoveId();
  const seq = Number(id.slice(3));
  // The prototype's default life of a new type is 5 years (P:7479).
  const toFarm = farmOf(to);
  let typeIdTo: string | undefined;
  let ret = false;
  if ((body.kind === 'kocur' || body.kind === 'qayit') && toFarm && type.farmId !== toFarm) {
    // The «Qaytar» owner type when it is the receiving farm's, else the same-name type there (P:11674-11676); a return
    // only when the prefilled owner type is the one used.
    const same =
      db.taraTypes.find((item) => item.id === body.typeIdTo && item.farmId === toFarm) ??
      db.taraTypes.find(
        (item) => item.farmId === toFarm && fold(item.name.trim()) === fold(type.name.trim()),
      );
    ret = !!body.ret && !!same && same.id === body.typeIdTo;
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
      ...(ret ? { ret } : {}),
      qtyMilli: body.qtyMilli,
      date: body.date,
      from,
      to,
      depozit: body.depositQepik && body.depositQepik > 0 ? body.depositQepik : null,
      // BR-50: the receipt and its kassa entry in one write (the checks ran in `taraMoveRefusal`).
      ...(depositOf(body) > 0 && body.depositPersonId
        ? {
            depositKassa: {
              farmId: depositKassaOf(body) ?? type.farmId,
              personId: body.depositPersonId,
            },
          }
        : {}),
      note: body.note.trim(),
      who: user?.name ?? '',
      createdAt: new Date().toISOString(),
    },
  ];
  const qtyText = `${String(body.qtyMilli / 1000)} ${type.unit}`;
  // An itki writes a Ziyan row «Tara itkisi — …» (P:11688).
  if (body.kind === 'itki') {
    db.writeOffs = [
      ...db.writeOffs,
      {
        id: `zy-${id}`,
        farmId: farmOf(from) ?? type.farmId,
        businessDate: body.date,
        category: 'OTHER',
        source: 'TARA_LOSS',
        taraTypeId: type.id,
        parcelId: null,
        description: `Tara itkisi — ${qtyText} ${type.name}${from ? ` (${labelOf(from)})` : ''}: ${body.note.trim()}`,
        quantityMilli: body.qtyMilli,
        unit: type.unit,
        value: preview.value ?? null,
        reason: body.note.trim(),
        materialId: null,
        machineId: null,
        createdByName: user?.name ?? null,
        createdAt: new Date().toISOString(),
      },
    ];
  }
  // An alış with money: a «sərmayə» record on the receiving farm, category «Tara — {name}» (P:11682-11687); the
  // category is a system one, so no picker lists it.
  if (body.kind === 'alis' && body.money) {
    const farmId = toFarm ?? type.farmId;
    const categoryId = `fc-${farmId}-tara-${type.id}`;
    if (!FINANCE_CATEGORIES.some((item) => item.id === categoryId)) {
      FINANCE_CATEGORIES.push({
        id: categoryId,
        farmId,
        name: `Tara — ${type.name}`,
        kind: 'SYSTEM',
        systemKey: 'TARA',
        statusLocked: true,
        active: true,
        updatedAt: new Date().toISOString(),
      });
    }
    // One Sərmayə event under the receipt's TA- number (openapi `POST /v1/tara-moves/purchases`, BW8h6).
    const record: FinanceEvent = {
      id: `ev-ta-${id}`,
      farmId,
      docNo: id,
      kind: 'CAPEX',
      categoryId,
      partyId: body.money.partyId,
      amount: body.money.amountQepik,
      payment: body.money.payment,
      businessDate: body.date,
      machineId: null,
      lines: null,
      note: `Tara alışı — ${qtyText} (${id})`,
      lateReason: null,
      objectGroup: null,
      isExport: false,
      dest: null,
      phiReason: null,
      shipReminderDays: null,
      shipmentIds: null,
      lotIds: null,
      purchaseLotId: null,
      product: null,
      quantityGram: null,
      dueDate: body.money.payment === 'OWED' ? body.money.dueDate : null,
      assignedById: body.money.assignedById,
      paidById: body.money.payment === 'PAID' ? body.money.paidById : null,
      status: 'CONFIRMED',
      voidReason: null,
      createdAt: new Date().toISOString(),
      createdById: user?.id ?? null,
    };
    db.financeEvents = [record, ...db.financeEvents];
  }
  return { id, lossRecorded: body.kind === 'itki' };
}

const countDraft = z.object({
  farmId: z.string().nullable(),
  location: z.string(),
  typeId: z.string(),
  totalMilli: z.number().int().nullable(),
});

/**
 * «Tara sayımı» figures (P:11804-11808): the places (the user's farms, then the registry parties of the farm, by id since
 * BW8h6), the active types of the place's farm (a party → the active farm's), the physical balance and the difference
 * rounded to 0.01 of a unit, 0 within 0.004 (P:11807).
 */
function countPreview(input: z.infer<typeof countDraft>, request: Request, money: boolean) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  const scope = scopeOf(request);
  const draft = { ...input, location: storeLoc(input.location) ?? 'f:' };
  const homeFarm = draft.farmId ?? scope[0] ?? 'f1';
  const farms = (userFromRequest(request)?.farms ?? []).map((farm) => ({
    value: `f:${farm.id}`,
    label: farm.name,
    kind: 'FARM' as const,
  }));
  const parties = db.parties
    .filter(
      (party) =>
        (party.type === 'CUSTOMER' || party.type === 'SUPPLIER') &&
        party.active &&
        party.farmId === homeFarm,
    )
    .toSorted((a, b) => a.name.localeCompare(b.name, 'az'))
    .map((party) => ({ value: `p:${party.id}`, label: party.name, kind: 'PARTY' as const }));
  const typeFarm = farmOf(draft.location) ?? homeFarm;
  const shape = (type: TaraType) => ({
    id: type.id,
    name: type.name,
    unit: type.unit,
    ...(money ? { price: type.price } : {}),
  });
  const types = db.taraTypes.filter((type) => type.active && type.farmId === typeFarm).map(shape);
  const found = db.taraTypes.find((type) => type.id === draft.typeId);
  const systemMilli = found ? calc.balanceOf(draft.location, found.id) : 0;
  const total = draft.totalMilli === null ? null : Math.max(0, draft.totalMilli);
  // Δ rounded to 0.01 of a unit (10 milli); within 0.004 there is no difference.
  const raw = total === null ? null : total - systemMilli;
  const diffMilli = raw === null ? null : Math.abs(raw) <= 4 ? 0 : Math.round(raw / 10) * 10;
  return {
    places: [...farms, ...parties],
    types,
    type: found ? shape(found) : null,
    systemMilli,
    diffMilli,
    recountDue: db.taraRecounts.has(recountKey(draft.typeId, draft.location)),
  };
}

// Type form «Yeni tara növü» / «Tara növü — redaktə» (P:11709-11738, map Modals §6).

/** `_nrmNm` (P:7747) without the final squeeze: lower case, no diacritics, ə→e, ı→i. */
const plainName = (name: string) =>
  name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replaceAll('ə', 'e').replaceAll('ı', 'i');
/** `_nrmNm` (P:7747): letters and digits only. */
const foldName = (name: string) => plainName(name).replace(/[^a-z0-9]+/g, '');
const SIM_STOP = new Set([
  'tara',
  'plastik',
  'metal',
  'taxta',
  'beton',
  'boyuk',
  'kicik',
  'yeni',
  'kohne',
]);
/** `_simNm` (P:7749): words of ≥ 4 letters (common adjectives out), root = the first 5 letters. */
const simRoots = (name: string) =>
  plainName(name)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 4 && !SIM_STOP.has(word))
    .map((word) => word.slice(0, 5));
export const isSimilar = (a: string, b: string) => {
  const roots = new Set(simRoots(b));
  return simRoots(a).some((root) => roots.has(root));
};
const typeDraft = z.object({
  farmId: z.string(),
  /** null = a new type. */
  typeId: z.string().nullable(),
  name: z.string(),
});
/** A type of the farm with the same folded name (`_nrmNm`, P:7747), off types too, the edited one out. */
const sameName = (farmId: string, name: string, exceptId: string | null) => {
  const folded = foldName(name);
  return db.taraTypes.some(
    (type) => type.farmId === farmId && type.id !== exceptId && foldName(type.name) === folded,
  );
};

/**
 * The checks of a type draft (P:11712-11721, pending BR-08): a duplicate in the farm's list and the first similar
 * catalogue material of a new type (not the chemicals and seedlings; a warning only, owner Q252 a).
 */
function typePreview(draft: z.infer<typeof typeDraft>) {
  const name = draft.name.trim();
  const duplicate = !!name && sameName(draft.farmId, name, draft.typeId);
  const similar =
    !draft.typeId && name.length >= 2 && !duplicate
      ? MATERIALS.find(
          (material) =>
            material.farmId === draft.farmId &&
            material.category !== 'AGROCHEMICAL' &&
            material.category !== 'SEEDLING' &&
            isSimilar(name, material.name),
        )
      : undefined;
  return { duplicate, similarMaterial: similar?.name ?? null };
}

/** openapi `CreateTaraTypeRequestDTO` (BW8h4). */
const createTypeBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  name: z.string(),
  unitId: z.string().nullish(),
  newUnit: z.object({ name: z.string().min(2), shortName: z.string().min(1) }).nullish(),
  price: z.number().int().min(0).optional(),
  lifeYears: z.number().int().min(1).max(50).optional(),
  note: z.string().max(200).optional(),
  openingMilli: z.number().int().min(0).optional(),
});
/** openapi `UpdateTaraTypeRequestDTO`: `lifeYears` is not nullable. */
const updateTypeBody = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().optional(),
  unitId: z.string().optional(),
  price: z.number().int().min(0).nullable().optional(),
  lifeYears: z.number().int().min(1).max(50).optional(),
  note: z.string().max(200).nullable().optional(),
  active: z.boolean().optional(),
  openingMilli: z.number().int().min(0).optional(),
});

/** A domain refusal on one field (BE tara-type.service.ts). */
const refused = (rule: string, field: string, message: string) =>
  apiError(422, 'VALIDATION', message, { rule, details: { field } });
/** The backend's `nameTaken()`: 422 rule 3.10.5-unique on `name`. */
const nameTaken = () =>
  refused('3.10.5-unique', 'name', 'This farm already has a live tara type with this name');
const openingNeedsPrice = () =>
  refused('3.7.5-tara-opening', 'price', 'An opening quantity needs the type’s price above 0');
/** The DTO check of a name: 2 .. 120 after the trim (openapi). */
const badName = (name: string) =>
  name.length < 2 || name.length > 120
    ? apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'name', constraints: ['name must be 2 .. 120 characters'] }],
      })
    : null;
const liveUnit = (unitId: string) => db.units.find((unit) => unit.id === unitId && unit.active);
const outOfScope = () => apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');

/**
 * The opening stock (P:11716-11724): a `sayim` receipt «İlkin qalıq» dated today in the farm's store (D-h1: the store
 * keeps its kinds; the backend writes a TA- OPENING with its value batch).
 */
function writeOpening(request: Request, type: TaraType, quantityMilli: number) {
  db.taraMoves = [
    ...db.taraMoves,
    {
      id: nextMoveId(),
      kind: 'sayim',
      typeId: type.id,
      qtyMilli: quantityMilli,
      totalMilli: quantityMilli,
      date: todayIso(),
      from: `f:${type.farmId}`,
      to: null,
      depozit: null,
      note: 'İlkin qalıq',
      opening: true,
      who: userFromRequest(request)?.name ?? '',
      createdAt: new Date().toISOString(),
    },
  ];
}

// BW8h6: the per-kind writes of openapi `POST /v1/tara-moves/*`. Each maps onto the store receipt (D-h1) and answers
// `TaraMoveResponseDTO`; a `clientUuid` sent again returns the move it wrote.
const movedBase = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  typeId: z.string(),
  businessDate: z.string(),
  quantityMilli: z.number().int().min(1),
  reason: z.string().max(200).optional(),
});
const partyMoveWire = movedBase.extend({
  partyId: z.string(),
  /** BR-50 (owner Q543 a): the deposit and who takes it in / pays it out. */
  depositQepik: z.number().int().positive().optional(),
  depositPersonId: z.string().optional(),
  /** Pending BR-83 (owner Q549 a): a return into another farm's store. */
  toFarmId: z.string().optional(),
});
const lossWire = movedBase.extend({
  partyId: z.string().optional(),
  reason: z.string().min(3).max(200),
});
const transferWire = movedBase.extend({ toFarmId: z.string(), toTypeId: z.string().optional() });
const purchaseWire = movedBase.extend({
  unitPrice: z.number().int().min(1).optional(),
  retro: z.boolean().optional(),
  payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']).optional(),
  partyId: z.string().optional(),
  dueDate: z.string().optional(),
  assignedById: z.string().optional(),
  paidById: z.string().optional(),
  /** Pending BR-77 (owner Q544 b): the typed «Cəm məbləğ», and a purchase without a money record. */
  totalQepik: z.number().int().min(1).optional(),
  noMoneyRecord: z.literal(true).optional(),
});
const countWire = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  typeId: z.string(),
  partyId: z.string().optional(),
  countedMilli: z.number().int().min(0),
  reason: z.string().max(200).optional(),
});

/** The DTO check (BE ValidationPipe): `details` per field. */
const dtoRefusal = (error: z.ZodError) =>
  apiError(422, 'VALIDATION', 'Validation failed', {
    details: error.issues.map((issue) => ({
      field: String(issue.path[0] ?? ''),
      constraints: [issue.message],
    })),
  });
function answerMove(request: Request, id: string) {
  const move = db.taraMoves.find((item) => item.id === id);
  if (!move) throw new Error(`tara move ${id} is not in the store`);
  return ok(moveDto(move, seesMoney(request)), 201);
}
/** «Sending it again returns the movement it created» (openapi). */
function replayed(request: Request, clientUuid: string) {
  const id = db.createdByClient.get(clientUuid);
  return id && db.taraMoves.some((move) => move.id === id) ? answerMove(request, id) : null;
}
/** The latest day a move names the type (either side of a transfer). */
const lastMoveOn = (typeId: string) =>
  db.taraMoves
    .filter((move) => move.typeId === typeId || move.typeIdTo === typeId)
    .reduce((last, move) => (move.date > last ? move.date : last), '');

/**
 * The backend's refusals of a move before its stock (BE tara-move.service.ts, tara-ledger.service.ts): the farm in
 * scope, a live active type of the farm (`allowInactive`: a return of a switched-off type, owner Q97 a, BR-84), not in
 * the future, not before the type's latest move, and the party: one a move goes to is an active customer or supplier,
 * one tara leaves is a live party of the farm.
 */
function moveRefusal(
  request: Request,
  wire: { farmId: string; typeId: string; businessDate?: string; partyId?: string },
  party: 'goesTo' | 'leaves' | null,
  allowInactive: boolean,
) {
  if (!farmsOf(request).some((farm) => farm.id === wire.farmId)) return outOfScope();
  const type = db.taraTypes.find((item) => item.id === wire.typeId && item.farmId === wire.farmId);
  if (!type)
    return refused('3.10.5-fk', 'typeId', 'typeId must name a live tara type of this farm');
  if (!type.active && !allowInactive) {
    return refused('3.7.5-tara-inactive', 'typeId', 'An inactive tara type takes no new movement');
  }
  if (wire.businessDate !== undefined) {
    if (wire.businessDate > todayIso()) {
      return refused('3.0.9-3', 'businessDate', 'The movement date is in the future');
    }
    if (wire.businessDate < lastMoveOn(type.id)) {
      return refused('3.7.5-tara-backdate', 'businessDate', 'This tara type moved later');
    }
  }
  if (party && wire.partyId !== undefined) {
    const row = db.parties.find((item) => item.id === wire.partyId && item.farmId === wire.farmId);
    // A tara holder without a registry row (the mock's stand-in id) still gives back what it holds.
    const usable =
      party === 'goesTo'
        ? !!row && row.active && (row.type === 'CUSTOMER' || row.type === 'SUPPLIER')
        : !!row || wire.partyId.startsWith('party:');
    if (!usable) return refused('3.10.5-fk', 'partyId', 'partyId must name a party of this farm');
  }
  return null;
}
/** P:11650: the place tara leaves holds at least the quantity, else 409 (BE `assertHeld`). */
function stockRefusal(
  place: TaraLocation,
  wire: { typeId: string; quantityMilli: number; partyId?: string },
) {
  const held = taraCalc(db.taraMoves, db.taraTypes).balanceOf(place, wire.typeId);
  if (held + 4 >= wire.quantityMilli) return null;
  return apiError(409, 'STOCK_INSUFFICIENT', 'The place holds less tara than asked for', {
    rule: '3.7.5-tara-stock',
    details: {
      typeId: wire.typeId,
      partyId: wire.partyId ?? null,
      requestedMilli: wire.quantityMilli,
      availableMilli: held,
    },
  });
}
/** The store receipt and its replay key; the answer is the DTO. */
function written(request: Request, clientUuid: string, body: TaraMoveBody) {
  const { id } = writeTaraMove(request, body);
  db.createdByClient.set(clientUuid, id);
  return answerMove(request, id);
}

/**
 * ships, sales, returns (`CreateTaraPartyMoveRequestDTO`) plus the pending deposit (BR-50, booked in the kassa as BW3b)
 * and the return into another farm (BR-83, onto that farm's same-name type, owner Q91 a).
 */
async function partyMove(request: Request, kind: 'gonder' | 'satis' | 'qayit') {
  const denied = await guard(request, WRITERS);
  if (denied) return denied;
  const parsed = partyMoveWire.safeParse(await request.json());
  if (!parsed.success) return dtoRefusal(parsed.error);
  const wire = parsed.data;
  // The deposit is kassa money with its own right (owner Q757 a).
  if ((wire.depositQepik ?? 0) > 0) {
    const denied = await depositDenied(request, wire.toFarmId ?? wire.farmId, kind !== 'qayit');
    if (denied) return denied;
  }
  const again = replayed(request, wire.clientUuid);
  if (again) return again;
  const isReturn = kind === 'qayit';
  const bad = moveRefusal(request, wire, isReturn ? 'leaves' : 'goesTo', isReturn);
  if (bad) return bad;
  if (
    wire.toFarmId !== undefined &&
    (!isReturn ||
      wire.toFarmId === wire.farmId ||
      !farmsOf(request).some((farm) => farm.id === wire.toFarmId))
  ) {
    return refused('3.7.5-tara-transfer', 'toFarmId', 'toFarmId must name another farm of yours');
  }
  const party = storeLoc(`p:${wire.partyId}`) ?? (`p:${wire.partyId}` as const);
  const store = `f:${wire.toFarmId ?? wire.farmId}` as const;
  const body: TaraMoveBody = {
    farmId: wire.farmId,
    kind,
    typeId: wire.typeId,
    qtyMilli: wire.quantityMilli,
    from: isReturn ? party : `f:${wire.farmId}`,
    to: isReturn ? store : party,
    depositQepik: wire.depositQepik ?? null,
    ...(wire.depositPersonId ? { depositPersonId: wire.depositPersonId } : {}),
    date: wire.businessDate,
    note: wire.reason?.trim() ?? '',
  };
  const farms = [...new Set([wire.farmId, wire.toFarmId ?? wire.farmId])];
  if (farms.some((farm) => isLocked(farm, wire.businessDate))) {
    return locked(farms, wire.businessDate);
  }
  const short = stockRefusal(isReturn ? party : `f:${wire.farmId}`, wire);
  if (short) return short;
  const deposit = depositOf(body);
  if (deposit > 0) {
    const person = depositPersonRefusal(request, body);
    if (person) return person;
    if (!isDepositTaken(kind)) {
      const open = taraCalc(db.taraMoves, db.taraTypes).depositAt(party, scopeOf(request));
      // BR-50 «422 with a rule» (gate BG5 G-27): the rule and the open deposit, so the form names the real reason.
      if (deposit > open) {
        return apiError(422, 'VALIDATION', 'The deposit paid back is over the open deposit', {
          rule: '3.7.5-tara-deposit',
          details: { field: 'depositQepik', openDeposit: open },
        });
      }
      const kassaFarm = depositKassaOf(body);
      if (kassaFarm && deposit > kassaOf(kassaFarm)) {
        return apiError(409, 'OVERDRAFT', 'Deposit is over the farm cash balance', {
          rule: 'R-01',
          details: { balance: kassaOf(kassaFarm), farmId: kassaFarm },
        });
      }
    }
  }
  return written(request, wire.clientUuid, body);
}

export const taraHandlers = [
  // «Tara növləri» (openapi `GET /v1/tara-types`, BW8h4): every role that reads the warehouse; `farmId=all` = the
  // user's farms (BR-05).
  http.get(`${v1}/tara-types`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    return paged(
      typeRows(
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
      ),
      request,
    );
  }),

  http.get(`${v1}/tara/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmIds = farmsOf(request).map((farm) => farm.id);
    // Pending BR-55: the location count of the empty card and the totals of the balance block.
    return ok({ locationCount: locationCount(farmIds), ...balanceTotals(farmIds) });
  }),

  http.get(`${v1}/tara/transfers`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    return ok(
      transfers(
        farmsOf(request).map((farm) => farm.id),
        askedFarmId(request),
      ),
    );
  }),

  // openapi `GET /v1/tara/balances` (BW8h5): paged flat rows; `typeId` narrows to one type («harada nə qədər»).
  http.get(`${v1}/tara/balances`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    return paged(
      balanceRows(
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
        new URL(request.url).searchParams.get('typeId'),
      ),
      request,
    );
  }),

  // openapi `GET /v1/tara-moves` (BW8h5): the journal, one page.
  http.get(`${v1}/tara-moves`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    // A farm outside the user scope is refused (gate B11c G-20).
    const asked = askedFarmId(request);
    if (asked && !scopeOf(request).includes(asked)) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    }
    return paged(
      moveRows(
        request,
        farmsOf(request).map((farm) => farm.id),
        seesMoney(request),
      ),
      request,
    );
  }),

  http.get(`${v1}/tara/receipts/:id`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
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
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = draftBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid draft');
    const refusal = await previewRefusal(request, body.data);
    if (refusal) return refusal;
    return ok(movePreview(body.data, request, seesMoney(request)));
  }),

  // «Qəbzi yaz» (P:11665-11692): the receipt, a kocur's or qayıt's receiving-farm type, an itki's Ziyan row, an alış's
  // Sərmayə record; audit «tara qəbzi».
  http.post(`${v1}/tara/receipts`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = moveBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid receipt');
    // A money record or a kassa deposit (BR-50, Q467 b) is a finance write (owner Q3, gate B11d2 G-4): Sahib and
    // Mühasib only.
    if (parsed.data.money) {
      const noFinance = await guard(request, FINANCE_WRITERS);
      if (noFinance) return noFinance;
    }
    if ((parsed.data.depositQepik ?? 0) > 0) {
      const denied = await depositDenied(request, parsed.data.farmId ?? '', false);
      if (denied) return denied;
    }
    const refusal = taraMoveRefusal(request, parsed.data);
    if (refusal) return refusal;
    return ok(writeTaraMove(request, parsed.data), 201);
  }),

  http.post(`${v1}/tara/counts/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = countDraft.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid count draft');
    // BE tara-preview.service.ts:129: a live, active type of the place's farm (a party's is the active one).
    const placeFarm = farmOf(body.data.location) ?? body.data.farmId ?? '';
    const refusal = typeRefusal(body.data.typeId, placeFarm, false);
    if (refusal) return refusal;
    return ok(countPreview(body.data, request, seesMoney(request)));
  }),

  // openapi `POST /v1/tara-moves/{ships,sales,returns}` (BW8h6): custody to a party, ownership out, a party gives back.
  http.post(`${v1}/tara-moves/ships`, ({ request }) => partyMove(request, 'gonder')),
  http.post(`${v1}/tara-moves/sales`, ({ request }) => partyMove(request, 'satis')),
  http.post(`${v1}/tara-moves/returns`, ({ request }) => partyMove(request, 'qayit')),

  // openapi `POST /v1/tara-moves/losses` (BW8h6): at the store, or at a party; the reason 3+; a Ziyan row (P:11688).
  http.post(`${v1}/tara-moves/losses`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = lossWire.safeParse(await request.json());
    if (!parsed.success) return dtoRefusal(parsed.error);
    const wire = parsed.data;
    const again = replayed(request, wire.clientUuid);
    if (again) return again;
    const bad = moveRefusal(request, wire, 'leaves', false);
    if (bad) return bad;
    const place = wire.partyId ? storeLoc(`p:${wire.partyId}`) : null;
    const from = place ?? (`f:${wire.farmId}` as const);
    if (isLocked(wire.farmId, wire.businessDate)) return locked([wire.farmId], wire.businessDate);
    const short = stockRefusal(from, wire);
    if (short) return short;
    return written(request, wire.clientUuid, {
      farmId: wire.farmId,
      kind: 'itki',
      typeId: wire.typeId,
      qtyMilli: wire.quantityMilli,
      from,
      to: null,
      depositQepik: null,
      date: wire.businessDate,
      note: wire.reason.trim(),
    });
  }),

  // openapi `POST /v1/tara-moves/transfers` (BW8h6): onto the receiving farm's named type, else its same-name type,
  // else a new one. A transfer that takes back an earlier one is the journal's «Qaytarma» (BR-55 `ret`); an off type of
  // such a return still goes (owner Q97 a, BR-84).
  http.post(`${v1}/tara-moves/transfers`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = transferWire.safeParse(await request.json());
    if (!parsed.success) return dtoRefusal(parsed.error);
    const wire = parsed.data;
    const again = replayed(request, wire.clientUuid);
    if (again) return again;
    if (!farmsOf(request).some((farm) => farm.id === wire.toFarmId)) return outOfScope();
    const ret =
      !!wire.toTypeId &&
      db.taraMoves.some(
        (move) =>
          move.kind === 'kocur' && move.typeId === wire.toTypeId && move.typeIdTo === wire.typeId,
      );
    const bad = moveRefusal(request, wire, null, ret);
    if (bad) return bad;
    if (wire.toFarmId === wire.farmId) {
      return refused('3.7.5-tara-transfer', 'toFarmId', 'A transfer goes to another farm');
    }
    if (
      wire.toTypeId &&
      !db.taraTypes.some((type) => type.id === wire.toTypeId && type.farmId === wire.toFarmId)
    ) {
      return refused(
        '3.10.5-fk',
        'toTypeId',
        'toTypeId must name a tara type of the receiving farm',
      );
    }
    const farms = [wire.farmId, wire.toFarmId];
    if (farms.some((farm) => isLocked(farm, wire.businessDate))) {
      return locked(farms, wire.businessDate);
    }
    const short = stockRefusal(`f:${wire.farmId}`, wire);
    if (short) return short;
    return written(request, wire.clientUuid, {
      farmId: wire.farmId,
      kind: 'kocur',
      typeId: wire.typeId,
      qtyMilli: wire.quantityMilli,
      from: `f:${wire.farmId}`,
      to: `f:${wire.toFarmId}`,
      depositQepik: null,
      date: wire.businessDate,
      note: wire.reason?.trim() ?? '',
      ...(wire.toTypeId ? { typeIdTo: wire.toTypeId } : {}),
      ...(ret ? { ret } : {}),
    });
  }),

  // openapi `POST /v1/tara-moves/purchases` (BW8h6): the receipt and its Sərmayə event under the same TA- number; the
  // form's typed total `totalQepik` and a purchase without a money record `noMoneyRecord` are pending (owner Q544 b,
  // BR-77). A money record is a finance write (owner Q3): Sahib and Mühasib only.
  http.post(`${v1}/tara-moves/purchases`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = purchaseWire.safeParse(await request.json());
    if (!parsed.success) return dtoRefusal(parsed.error);
    const wire = parsed.data;
    const hasMoney = !wire.noMoneyRecord && !wire.retro;
    if (hasMoney) {
      const noFinance = await guard(request, FINANCE_WRITERS);
      if (noFinance) return noFinance;
    }
    const again = replayed(request, wire.clientUuid);
    if (again) return again;
    const bad = moveRefusal(request, wire, null, false);
    if (bad) return bad;
    if (
      wire.partyId &&
      !db.parties.some(
        (item) =>
          item.id === wire.partyId &&
          item.farmId === wire.farmId &&
          item.type === 'SUPPLIER' &&
          item.active,
      )
    )
      return refused('3.10.5-fk', 'partyId', 'partyId must name a live, active supplier');
    const amount =
      wire.totalQepik ??
      (wire.unitPrice ? Math.round((wire.quantityMilli * wire.unitPrice) / 1000) : 0);
    if (hasMoney) {
      if (amount <= 0) return refused('3.7.5-payment', 'unitPrice', 'A purchase is priced');
      if (!wire.payMethod)
        return refused('3.7.5-payment', 'payMethod', 'A purchase is paid somehow');
      if (!wire.assignedById)
        return refused('R-26', 'assignedById', 'A purchase names who ordered it');
      if (wire.payMethod !== 'CREDIT') {
        if (!wire.paidById)
          return refused('R-26', 'paidById', 'Money that leaves the cash names who paid it');
        const payer = cashPersonRefusal(
          request,
          'paidById',
          wire.paidById,
          wire.farmId,
          'OUT',
          false,
        );
        if (payer) return payer;
      }
    }
    if (isLocked(wire.farmId, wire.businessDate)) return locked([wire.farmId], wire.businessDate);
    return written(request, wire.clientUuid, {
      farmId: wire.farmId,
      kind: 'alis',
      typeId: wire.typeId,
      qtyMilli: wire.quantityMilli,
      from: null,
      to: `f:${wire.farmId}`,
      depositQepik: null,
      date: wire.businessDate,
      note: wire.reason?.trim() ?? '',
      money: hasMoney
        ? {
            amountQepik: amount,
            partyId: wire.partyId ?? null,
            payment: wire.payMethod === 'CREDIT' ? 'OWED' : 'PAID',
            dueDate: wire.payMethod === 'CREDIT' ? (wire.dueDate ?? null) : null,
            assignedById: wire.assignedById ?? '',
            paidById: wire.payMethod === 'CREDIT' ? null : (wire.paidById ?? null),
          }
        : null,
    });
  }),

  // openapi `POST /v1/tara-moves/counts` (BW8h6, P:11701-11708): a COUNT dated the farm's today with the signed
  // difference; no difference 422 3.7.5-tara-count-same, a difference without a reason 422 R-12; a shortfall writes a
  // Ziyan row.
  http.post(`${v1}/tara-moves/counts`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = countWire.safeParse(await request.json());
    if (!parsed.success) return dtoRefusal(parsed.error);
    const wire = parsed.data;
    const again = replayed(request, wire.clientUuid);
    if (again) return again;
    const date = todayIso();
    const bad = moveRefusal(request, wire, 'goesTo', false);
    if (bad) return bad;
    if (isLocked(wire.farmId, date)) return locked([wire.farmId], date);
    const type = db.taraTypes.find((item) => item.id === wire.typeId);
    if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    const loc = (wire.partyId ? storeLoc(`p:${wire.partyId}`) : null) ?? `f:${wire.farmId}`;
    const held = taraCalc(db.taraMoves, db.taraTypes).balanceOf(loc, type.id);
    const diff = wire.countedMilli - held;
    const isSame = Math.abs(diff) <= 4;
    if (isSame && !db.taraRecounts.has(recountKey(type.id, loc))) {
      return apiError(
        422,
        'VALIDATION',
        'The count finds what the system holds; nothing is written',
        {
          rule: '3.7.5-tara-count-same',
          details: { field: 'countedMilli', heldMilli: held },
        },
      );
    }
    // BE materials.constant.ts TARA_EQUAL_COUNT_REASON.
    const reason = (wire.reason ?? (isSame ? 'Yenidən sayıldı — fərq yoxdur' : '')).trim();
    if (reason.length < 3) {
      return apiError(
        422,
        'VALIDATION',
        'A count that differs says why, three characters at least',
        {
          rule: 'R-12',
          details: { field: 'reason', heldMilli: held, differenceMilli: diff },
        },
      );
    }
    const id = nextMoveId();
    const user = userFromRequest(request);
    const lockFarm = wire.farmId;
    const body = { totalMilli: wire.countedMilli, reason };
    db.taraRecounts.delete(recountKey(type.id, loc));
    db.createdByClient.set(wire.clientUuid, id);
    db.taraMoves = [
      ...db.taraMoves,
      {
        id,
        kind: 'sayim',
        typeId: type.id,
        qtyMilli: diff,
        totalMilli: Math.max(0, body.totalMilli),
        date,
        from: loc,
        to: null,
        depozit: null,
        note: body.reason.trim(),
        who: user?.name ?? '',
        createdAt: new Date().toISOString(),
      },
    ];
    // A shortfall goes to the Ziyan journal at the catalogue price (P:11706).
    if (diff < 0) {
      const qty = Math.abs(diff);
      db.writeOffs = [
        ...db.writeOffs,
        {
          id: `zy-${id}`,
          farmId: lockFarm,
          businessDate: date,
          category: 'OTHER',
          source: 'TARA_COUNT',
          taraTypeId: type.id,
          parcelId: null,
          description: `Tara sayım əskiyi — ${String(qty / 1000)} ${type.unit} ${type.name} (${labelOf(loc)}): ${body.reason.trim()}`,
          quantityMilli: qty,
          unit: type.unit,
          value: type.price ? Math.round((qty * type.price) / 1000) : null,
          reason: body.reason.trim(),
          materialId: null,
          machineId: null,
          createdByName: user?.name ?? null,
          createdAt: new Date().toISOString(),
        },
      ];
    }
    return answerMove(request, id);
  }),

  // The type form checks (P:11712-11721): duplicate, similar material, unit options (AN-90, new need).
  http.post(`${v1}/tara/types/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = typeDraft.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid type draft');
    return ok(typePreview(body.data));
  }),

  // «Yadda saxla» on a new type (P:11724-11738; openapi `POST /v1/tara-types`): owner and manager.
  http.post(`${v1}/tara-types`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = createTypeBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', z.prettifyError(parsed.error));
    const body = parsed.data;
    const money = seesMoney(request);
    // «Sending the same clientUuid again returns the type it created» (openapi).
    const earlier = db.taraTypes.find(
      (type) => type.id === db.createdByClient.get(body.clientUuid),
    );
    if (earlier) return ok(typeDto(earlier, money), 201);
    if (!farmsOf(request).some((farm) => farm.id === body.farmId)) return outOfScope();
    const name = body.name.trim();
    const bad = badName(name);
    if (bad) return bad;
    const added = body.newUnit;
    if (added && db.units.some((item) => fold(item.name) === fold(added.name)))
      return refused('3.10.5-unique', 'newUnit.name', 'A live unit already has this name');
    const newUnit = added && {
      id: `unit-${crypto.randomUUID()}`,
      ...added,
      systemKey: null,
      active: true,
      createdAt: STAMP,
      updatedAt: STAMP,
    };
    const unit = newUnit ?? liveUnit(body.unitId ?? '');
    if (!unit) return refused('3.10.5-fk', 'unitId', 'Not a live, active unit');
    const opening = body.openingMilli ?? 0;
    if (opening > 0 && !((body.price ?? 0) > 0)) return openingNeedsPrice();
    const date = todayIso();
    if (opening > 0 && isLocked(body.farmId, date)) return locked([body.farmId], date);
    if (sameName(body.farmId, name, null)) return nameTaken();
    // One transaction: a refused type leaves no unit.
    if (newUnit) db.units = [...db.units, newUnit];
    const stamp = new Date().toISOString();
    const created: TaraType = {
      id: `tt-${body.farmId}-${crypto.randomUUID()}`,
      farmId: body.farmId,
      name,
      // D-h1: the store keeps the unit text the other tara mocks read.
      unit: unitTexts(unit)[0],
      price: body.price ?? null,
      note: body.note?.trim() ?? '',
      lifeYears: body.lifeYears ?? 5,
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    };
    db.taraTypes = [...db.taraTypes, created];
    db.createdByClient.set(body.clientUuid, created.id);
    if (opening > 0) writeOpening(request, created, opening);
    return ok(typeDto(created, money), 201);
  }),

  // The edit (P:11735) and «Aktiv» / «Deaktiv» (P:11489-11491) (openapi `PATCH /v1/tara-types/{id}`): under the
  // `updatedAt` the client read; a type with movements keeps its unit and takes no opening stock.
  http.patch(`${v1}/tara-types/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parsed = updateTypeBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', z.prettifyError(parsed.error));
    const body = parsed.data;
    if (!farmsOf(request).some((farm) => farm.id === body.farmId)) return outOfScope();
    const current = db.taraTypes.find(
      (type) => type.id === params.id && type.farmId === body.farmId,
    );
    if (!current) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    const opening = body.openingMilli ?? 0;
    const date = todayIso();
    if (opening > 0 && isLocked(current.farmId, date)) return locked([current.farmId], date);
    const moved = hasMoves(current.id);
    let unit = current.unit;
    if (body.unitId !== undefined && body.unitId !== unitIdOf(current.unit)) {
      const row = liveUnit(body.unitId);
      if (!row) return refused('3.10.5-fk', 'unitId', 'Not a live, active unit');
      if (moved) {
        return refused('3.7.5-unit', 'unitId', 'A tara type that has movements keeps its unit');
      }
      unit = unitTexts(row)[0];
    }
    const price = body.price === undefined ? current.price : body.price;
    const active = body.active ?? current.active;
    if (opening > 0) {
      if (moved) {
        return refused(
          '3.7.5-tara-opening',
          'openingMilli',
          'An opening quantity is entered only on a type with no movement',
        );
      }
      if (!((price ?? 0) > 0)) return openingNeedsPrice();
      if (!active) return refused('3.7.5-tara-inactive', 'active', 'The tara type is inactive');
    }
    if ((current.updatedAt ?? STAMP) !== body.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'The tara type was changed after you read it');
    }
    const name = body.name === undefined ? current.name : body.name.trim();
    if (body.name !== undefined) {
      const bad = badName(name);
      if (bad) return bad;
      if (sameName(current.farmId, name, current.id)) return nameTaken();
    }
    const updated: TaraType = {
      ...current,
      name,
      unit,
      price,
      note: body.note === undefined ? current.note : (body.note?.trim() ?? ''),
      lifeYears: body.lifeYears ?? current.lifeYears,
      active,
      updatedAt: new Date(
        Math.max(Date.now(), Date.parse(current.updatedAt ?? STAMP) + 1),
      ).toISOString(),
    };
    db.taraTypes = db.taraTypes.map((type) => (type.id === updated.id ? updated : type));
    if (opening > 0) writeOpening(request, updated, opening);
    return ok(typeDto(updated, seesMoney(request)));
  }),

  // «Sil» (P:11739-11740; openapi `DELETE /v1/tara-types/{id}?farmId&reason`): a reason of 3+ (owner Q547 a); a type
  // any movement names stays (422 3.7.5-tara-type-used); 200 with the row as it was deleted.
  http.delete(`${v1}/tara-types/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Materiallar «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'materials.DELETE');
    if (off) return off;
    const query = new URL(request.url).searchParams;
    const farmId = query.get('farmId') ?? '';
    const reason = (query.get('reason') ?? '').trim();
    if (reason.length < 3 || reason.length > 200) {
      return apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'reason', constraints: ['reason must be 3 .. 200 characters'] }],
      });
    }
    if (!farmsOf(request).some((farm) => farm.id === farmId)) return outOfScope();
    const type = db.taraTypes.find((item) => item.id === params.id && item.farmId === farmId);
    if (!type) return apiError(404, 'NOT_FOUND', 'Tara type not found');
    if (hasMoves(type.id)) {
      return apiError(
        422,
        'VALIDATION',
        'The tara type has movements; it stays — deactivate it instead',
        { rule: '3.7.5-tara-type-used' },
      );
    }
    const answer = typeDto(type, seesMoney(request));
    db.taraTypes = db.taraTypes.filter((item) => item.id !== type.id);
    return ok(answer);
  }),
];
