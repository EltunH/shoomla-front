import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useCurrentUser } from '@/features/auth';
import { financeKeys } from '@/features/finance';
import { partyNamesQuery, readUnits, unitShort, type Unit } from '@/features/registry';
import {
  apiAllPages,
  apiPage,
  apiRequest,
  farmScopeQuery,
  hiddenMoneySchema,
  isApiError,
  type ApiBody,
  type ApiQuery,
  type ApiSchemas,
} from '@/shared/api';
import { emptyOn403, materialKeys } from './materialsApi';

type FarmScope = string | null;

/**
 * `GET /v1/tara-types?farmId` (openapi `TaraTypeResponseDTO`, BW8h4): the farm's types, active and inactive, the unit
 * by `unitId`. The figures «bağda / kənarda» and their total are BR-55 extras («—» without them, no app sum, Q455 note);
 * `farmName` is the BR-05 extra of a `farmId=all` answer (else the session's farms name it, D-h4).
 */
const taraTypeDtoSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  name: z.string(),
  unitId: z.string(),
  /** Qepik per unit; null without a price; left out for a role without money (R-63, owner Q88 a). */
  price: z.number().int().nullable().optional(),
  lifeYears: z.number().int(),
  note: z.string().nullable(),
  active: z.boolean(),
  inFarmMilli: z.number().int().optional(),
  outMilli: z.number().int().optional(),
  totalMilli: z.number().int().optional(),
  /** A receipt names it: it cannot be deleted (P:11493); without it the delete asks and the backend decides. */
  hasReceipts: z.boolean().optional(),
  farmName: z.string().optional(),
}) satisfies z.ZodType<ApiSchemas['TaraTypeResponseDTO']>;
type TaraTypeDto = z.infer<typeof taraTypeDtoSchema>;
/** A type row with its unit row before the labels (`useTaraTypesQuery` names it in the UI language). */
type JoinedTaraType = TaraTypeDto & { unitRow: Unit | null };
export type TaraTypeRow = Omit<TaraTypeDto, 'farmName'> & {
  /** The unit's short (a system unit by its label, owner Q449 a); empty when the unit is not readable. */
  unit: string;
  farmName: string;
};
export type CreateTaraTypeRequest = Omit<ApiBody<'/v1/tara-types', 'post'>, 'lifeYears'> & {
  /** openapi `default: 5` (generated as required): left out when the form's life is empty or ≤ 0 (P:11720). */
  lifeYears?: number;
};
export type UpdateTaraTypeRequest = ApiBody<'/v1/tara-types/{id}', 'patch'>;
type DeleteTaraTypeQuery = ApiQuery<'/v1/tara-types/{id}', 'delete'>;

/**
 * `GET /v1/tara/summary?farmId` (pending BR-55): balance locations with a non-zero figure (P:11513) for the empty card,
 * and the totals of the balance block (P:11513-11516) the app shows but never adds up itself (Q455 note).
 */
const taraSummarySchema = z.object({
  locationCount: z.number().int(),
  inFarmMilli: z.number().int().optional(),
  outsideMilli: z.number().int().optional(),
  partyCount: z.number().int().optional(),
});
export type TaraSummary = z.infer<typeof taraSummarySchema>;

const placeKind = z.enum(['FARM', 'PARTY']);
const batchSchema = z.object({
  date: z.string(),
  qtyMilli: z.number().int(),
  ageDays: z.number().int().nullable(),
});

/**
 * `GET /v1/tara/balances?farmId[&typeId]` (openapi `TaraBalanceResponseDTO`, BW8h5): one row per type and place, by type
 * name, the store (`partyId` null) first, then the parties by name; zero balances left out. The extras carry what the
 * backend lacks; without them the app shows no age, deposit or owning farms and «—» for a place total (no app sum):
 * BR-05 `farmId` (the store's farm on `farmId=all`) and `sourceFarms`; BR-52 the party age per type (`ageDays`, `isWarn`,
 * `batchCount`, `batches`) and per place (`placeAgeDays`, `placeAgeTypeCount`, `placeIsWarn`); BR-50 `deposit` (the
 * place's open deposit, money roles); BR-55 `placeTotalMilli`.
 */
const balanceRowSchema = z.object({
  typeId: z.string(),
  typeName: z.string(),
  unitId: z.string(),
  partyId: z.string().nullable(),
  partyName: z.string().nullable(),
  balanceMilli: z.number().int(),
  farmId: z.string().optional(),
  sourceFarms: z.array(z.string()).optional(),
  ageDays: z.number().int().nullable().optional(),
  isWarn: z.boolean().optional(),
  batchCount: z.number().int().optional(),
  batches: z.array(batchSchema).optional(),
  placeAgeDays: z.number().int().nullable().optional(),
  placeAgeTypeCount: z.number().int().optional(),
  placeIsWarn: z.boolean().optional(),
  deposit: z.number().int().nullable().optional(),
  placeTotalMilli: z.number().int().optional(),
}) satisfies z.ZodType<ApiSchemas['TaraBalanceResponseDTO']>;
export type TaraBalanceRow = z.infer<typeof balanceRowSchema>;

/** One place of the balance block: the rows of one store or party (display order: `groupTaraPlaces`). */
export type TaraPlace = {
  /** The store `f:{farmId}` or the party's id. */
  key: string;
  /** The place as the receipt form names it: the store `f:{farmId}`, a party by its id `p:{partyId}` (BW8h6). */
  location: string;
  label: string;
  kind: 'FARM' | 'PARTY';
  sourceFarms: string[];
  ageDays: number | null;
  ageTypeCount: number;
  isWarn: boolean;
  deposit: number | null;
  /** The backend's place total; null without it («—»). */
  totalMilli: number | null;
  items: {
    typeId: string;
    name: string;
    unit: string;
    qtyMilli: number;
    ageDays: number | null;
    isWarn: boolean;
    batchCount: number;
    batches: z.infer<typeof batchSchema>[];
  }[];
};

/**
 * The flat rows grouped by place (a display grouping, cmp M7; no figure is shown that the backend did not send). The store of a
 * `farmId=all` answer names its farm by the BR-05 extra, else the asked farm; units by the type's unit short.
 */
export function groupTaraPlaces(
  rows: TaraBalanceRow[],
  farmId: FarmScope,
  names: { farm: (id: string) => string; unit: (typeId: string) => string },
): TaraPlace[] {
  const places = new Map<string, TaraPlace>();
  for (const row of rows) {
    const farm = row.farmId ?? farmId ?? '';
    const key = row.partyId === null ? `f:${farm}` : row.partyId;
    const place = places.get(key) ?? {
      key,
      location: row.partyId === null ? `f:${farm}` : `p:${row.partyId}`,
      label: row.partyId === null ? names.farm(farm) : (row.partyName ?? '—'),
      kind: row.partyId === null ? ('FARM' as const) : ('PARTY' as const),
      sourceFarms: row.sourceFarms ?? [],
      ageDays: row.placeAgeDays ?? null,
      ageTypeCount: row.placeAgeTypeCount ?? 0,
      isWarn: row.placeIsWarn ?? false,
      deposit: row.deposit ?? null,
      totalMilli: row.placeTotalMilli ?? null,
      items: [],
    };
    place.items.push({
      typeId: row.typeId,
      name: row.typeName,
      unit: names.unit(row.typeId),
      qtyMilli: row.balanceMilli,
      ageDays: row.ageDays ?? null,
      isWarn: row.isWarn ?? false,
      batchCount: row.batchCount ?? 0,
      batches: row.batches ?? [],
    });
    places.set(key, place);
  }
  // Display order (P:11536-11538, P:11550; gate BG5 G-23): the stores as sent, then the parties by their total, largest
  // first (the backend's `placeTotalMilli`; without it the sent quantities order them, never shown); items by quantity.
  const orderOf = (place: TaraPlace) =>
    place.totalMilli ?? place.items.reduce((sum, item) => sum + item.qtyMilli, 0);
  return [...places.values()]
    .map((place) => ({ ...place, items: place.items.toSorted((a, b) => b.qtyMilli - a.qtyMilli) }))
    .toSorted((a, b) =>
      a.kind !== b.kind
        ? a.kind === 'FARM'
          ? -1
          : 1
        : a.kind === 'PARTY'
          ? orderOf(b) - orderOf(a)
          : 0,
    );
}

/** «harada nə qədər» order (P:11497-11498): the stores first, then by quantity, largest first. */
export const byPlaceQty = (rows: TaraBalanceRow[]) =>
  rows.toSorted(
    (a, b) =>
      Number(a.partyId !== null) - Number(b.partyId !== null) || b.balanceMilli - a.balanceMilli,
  );

/**
 * `GET /v1/tara/transfers?farmId` (pending BR-55): «Bağlararası köçürmə» (P:11469-11479) — the net per farm pair and
 * type; `inRows` held by the scope's farms (holder's type, owner's type), `outRows` of the active farm held elsewhere
 * (none in «Bütün bağlar»). `returnMilli` is qR = min(net, the holder's balance), null when there is no «Qaytar». The
 * unit is the row type's unit short (the types read).
 */
const transfersSchema = z.object({
  inRows: z.array(
    z.object({
      key: z.string(),
      typeId: z.string(),
      typeIdTo: z.string(),
      name: z.string(),
      qtyMilli: z.number().int(),
      ownerFarmId: z.string(),
      ownerLabel: z.string(),
      holderFarmId: z.string(),
      returnMilli: z.number().int().nullable(),
    }),
  ),
  outRows: z.array(
    z.object({
      key: z.string(),
      typeId: z.string(),
      name: z.string(),
      qtyMilli: z.number().int(),
      holderLabel: z.string(),
    }),
  ),
});
export type TaraTransfers = z.infer<typeof transfersSchema>;

export const TARA_KINDS = [
  'alis',
  'satis',
  'gonder',
  'qayit',
  'qaldi',
  'itki',
  'kocur',
  'sayim',
] as const;
export type TaraKind = (typeof TARA_KINDS)[number];

/**
 * The journal's kinds: the form's 8 kinds (P:3111-3113). The type's opening stock (the backend's OPENING) is a count
 * receipt, as the prototype writes it (P:11732 `kind:'sayim', ilkin:1`; gate BG5 G-24): its chip and filter are «Sayım».
 */
export const JOURNAL_KINDS = TARA_KINDS;
export type JournalKind = TaraKind;
/**
 * The backend kind of each journal kind (D-h6); «qaldı» has none yet: `LEFT` is the pending kind of BR-51. The «Sayım»
 * filter sends COUNT and lists the opening stock too (pending BR-86).
 */
const WIRE_KIND = {
  alis: 'PURCHASE',
  satis: 'SALE',
  gonder: 'SHIP',
  qayit: 'RETURN',
  qaldi: 'LEFT',
  itki: 'LOSS',
  kocur: 'TRANSFER',
  sayim: 'COUNT',
} as const satisfies Record<JournalKind, ApiSchemas['TaraMoveKind'] | 'LEFT'>;
type WireKind = (typeof WIRE_KIND)[JournalKind] | 'OPENING';
const KIND_OF_WIRE = {
  ...Object.fromEntries(Object.entries(WIRE_KIND).map(([kind, wire]) => [wire, kind])),
  OPENING: 'sayim',
} as Record<WireKind, JournalKind>;

/** openapi `TaraMoveResponseDTO` (BW8h5): every key, so a renamed or dropped backend key fails the typecheck. */
const moveDtoShape = {
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  kind: z.enum([
    'OPENING',
    'PURCHASE',
    'SHIP',
    'RETURN',
    'SALE',
    'LOSS',
    'COUNT',
    'TRANSFER',
    'LEFT',
  ]),
  typeId: z.string(),
  /** A count holds the signed difference. */
  quantityMilli: z.number().int(),
  countedMilli: z.number().int().nullable(),
  partyId: z.string().nullable(),
  toFarmId: z.string().nullable(),
  toTypeId: z.string().nullable(),
  reason: z.string().nullable(),
  isRetro: z.boolean(),
  // A purchase's money; left out for a role without finance read (R-63, owner Q88 a).
  unitPrice: z.number().int().nullable().optional(),
  amount: z.number().int().nullable().optional(),
  payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']).nullable().optional(),
  dueDate: z.string().nullable().optional(),
  assignedById: z.string().nullable().optional(),
  paidById: z.string().nullable().optional(),
  paidByUser: z.boolean().optional(),
} satisfies Record<keyof ApiSchemas['TaraMoveResponseDTO'], z.ZodType>;
/** The answer of a `POST /v1/tara-moves/*` write (BW8h6). */
const moveDtoSchema = z.object(moveDtoShape);
/**
 * A journal row: the DTO plus the BR extras — BR-55 `partyName` (without it the app joins the farm's parties) and `ret`
 * (a transfer back, «Qaytarma», P:11586), BR-50 `deposit` (qepik, money roles).
 */
const moveRowSchema = z.object({
  ...moveDtoShape,
  partyName: z.string().nullable().optional(),
  deposit: z.number().int().nullable().optional(),
  ret: z.boolean().optional(),
});
export type TaraMoveRow = z.infer<typeof moveRowSchema>;
/** The journal kind of a row (its chip and the form's kind keys). */
export const journalKindOf = (row: TaraMoveRow) => KIND_OF_WIRE[row.kind];
/**
 * The counted figure of a count row; an opening stock counts its own quantity (the type starts at nothing: P:11732
 * `total: init`, «5 (+5)»), unless the backend sends `countedMilli` (pending BR-86). null reads «—».
 */
export const countedOf = (row: TaraMoveRow) =>
  row.countedMilli ?? (row.kind === 'OPENING' ? row.quantityMilli : null);

/**
 * `GET /v1/tara/receipts/{id}` (pending BR-55): «Tara qəbzi — {docNo}» (P:11590-11609), by the move id: the row plus
 * who wrote it, the value at the type price and the «qaldı» income link.
 */
export const receiptDetailSchema = moveRowSchema.extend({
  /** |qty| × the type's price, qepik; null without a price or money (a count: the difference). */
  value: hiddenMoneySchema,
  /** `qaldi` with a value: its income record, `docNo` null when none was written (satış has none, owner Q453 b). */
  moneyRecord: z.object({ docNo: z.string().nullable() }).nullable().default(null),
  who: z.string().nullable(),
});
export type TaraReceiptDetail = z.infer<typeof receiptDetailSchema>;

/** `GET /v1/tara-moves` takes `kind`, `typeId`, `from`, `to`; `q` and the kind `LEFT` are pending (BR-55, BR-51). */
type TaraMovesQuery = Omit<ApiQuery<'/v1/tara-moves', 'get'>, 'kind'> & {
  kind?: WireKind;
  q?: string;
};
/** The journal page size (P:11584); the backend takes at most 100. */
export const JOURNAL_PAGE = 30;

/** The seven kinds of the «Tara qəbzi» form, in its select order (P:11618); a count has its own form. */
export const TARA_MOVE_KINDS = [
  'gonder',
  'qayit',
  'satis',
  'alis',
  'qaldi',
  'itki',
  'kocur',
] as const;
export type TaraMoveKind = (typeof TARA_MOVE_KINDS)[number];

export type TaraMoveDraft = {
  /** The active farm: a receipt is written in one farm only («Bütün bağlar» is view only, owner OQ-2 c). */
  farmId: string;
  kind: TaraMoveKind;
  typeId: string;
  /** 0 when the typed figure is not a positive number (`nn`, P:11630). */
  qtyMilli: number;
  from: string | null;
  to: string | null;
  depositQepik: number | null;
};
/** The inter-farm «Qaytar» (P:11478): the owner farm's type and the return flag; a type change clears both (P:11774). */
export type TaraReturnLink = { typeIdTo: string; ret: true };

const optionSchema = z.object({ value: z.string(), label: z.string() });
const moveTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  unit: z.string(),
  /** Qepik; null without a price. */
  price: z.number().int().nullable(),
});

/**
 * `POST /v1/tara/receipts/preview` (AN-90, inferred): what the form shows for a draft (P:11624-11658) — the active types of
 * the draft's farm, the «Haradan» / «Hara» options of the kind (empty = the field is hidden), the balance line, the value
 * at the type price, the open deposit of the «Haradan» party and whether the quantity or the returned deposit is over.
 */
const movePreviewSchema = z.object({
  types: z.array(moveTypeSchema),
  /** The draft's type, also when it is not in `types` (`_ttOfF`, P:11446); null when unknown. */
  type: moveTypeSchema.nullable(),
  fromOptions: z.array(optionSchema),
  toOptions: z.array(optionSchema),
  balance: z
    .discriminatedUnion('mode', [
      z.object({
        mode: z.literal('ALIS'),
        label: z.string(),
        haveMilli: z.number().int(),
        /** After this receipt; null without a quantity. */
        afterMilli: z.number().int().nullable(),
      }),
      z.object({ mode: z.literal('NO_FROM') }),
      z.object({
        mode: z.literal('FROM'),
        label: z.string(),
        side: z.enum(['FARM', 'PARTY']),
        haveMilli: z.number().int(),
        isOver: z.boolean(),
      }),
    ])
    .nullable(),
  /** Quantity × price in qepik; null at 0 or without a price. */
  value: z.number().int().nullable(),
  /** The open deposit of the «Haradan» party (qepik); null when «Haradan» is no party. */
  openDeposit: z.number().int().nullable(),
  depositOver: z.boolean(),
  /**
   * qaldı with a value (S3 B11d2): what the Gəlir drawer is prefilled with (P:11667) — the number the next receipt gets
   * (the pending note names it) and the «Haradan» party as a registry party (null when none matches).
   */
  moneyLink: z
    .object({
      nextId: z.string(),
      party: z.object({ id: z.string(), name: z.string() }).nullable(),
    })
    .nullable(),
});
export type TaraMovePreview = z.infer<typeof movePreviewSchema>;

/**
 * The alış «Pul qeydi — SƏRMAYƏ» block (P:6244-6275): the backend writes the Sərmayə event under the receipt's TA-
 * number. `totalQepik` is the typed «Cəm məbləğ» (null: the backend prices it at the type's price).
 */
export type TaraMoveMoney = {
  totalQepik: number | null;
  partyId: string | null;
  payment: 'PAID' | 'OWED';
  dueDate: string | null;
  assignedById: string;
  paidById: string | null;
};
export type CreateTaraMoveRequest = TaraMoveDraft & {
  date: string;
  note: string;
  /** alış: the type's price (qepik), the purchase's `unitPrice`; null without one. */
  unitPrice?: number | null;
  /** alış with a money record; without it the purchase is sent with `noMoneyRecord` (owner Q3, Q544 b). */
  money?: TaraMoveMoney;
  /** With a deposit only (BR-50, owner Q460 a, Q467 a): who takes it into / pays it out of the kassa. */
  depositPersonId?: string;
} & Partial<TaraReturnLink>;
/** «Onlarda qaldı» on the pending `POST /v1/tara/receipts` (BR-51): the `TA-NNN` number and the Ziyan flag. */
const createdMoveSchema = z.object({
  id: z.string(),
  lossRecorded: z.boolean(),
});
/** A written receipt: its number and whether it is a loss (the toast «ziyan jurnalına düşdü», cmp M13). */
export type TaraMoveSaved = { docNo: string; isLoss: boolean };

/**
 * `CreateTaraPartyMoveRequestDTO` (ships, sales, returns) plus the pending keys: BR-50 the deposit (owner Q543 a), BR-83
 * a return into another farm's store (owner Q549 a).
 */
type PartyMoveBody = ApiBody<'/v1/tara-moves/ships', 'post'> & {
  depositQepik?: number;
  depositPersonId?: string;
  toFarmId?: string;
};
/**
 * `CreateTaraPurchaseRequestDTO` as the form writes it (owner Q544 b): `unitPrice` only when the type has a price,
 * `retro` never; pending BR-77 `totalQepik` (the typed total) and `noMoneyRecord` (no Sərmayə event).
 */
type PurchaseBody = Omit<ApiBody<'/v1/tara-moves/purchases', 'post'>, 'unitPrice' | 'retro'> & {
  unitPrice?: number;
  totalQepik?: number;
  noMoneyRecord?: true;
};
type MoveWire =
  | {
      path: '/tara-moves/ships' | '/tara-moves/sales' | '/tara-moves/returns';
      body: PartyMoveBody;
    }
  | { path: '/tara-moves/losses'; body: ApiBody<'/v1/tara-moves/losses', 'post'> }
  | { path: '/tara-moves/transfers'; body: ApiBody<'/v1/tara-moves/transfers', 'post'> }
  | { path: '/tara-moves/purchases'; body: PurchaseBody };

const farmOfPlace = (place: string | null) => (place?.startsWith('f:') ? place.slice(2) : null);
const partyOfPlace = (place: string | null) => (place?.startsWith('p:') ? place.slice(2) : null);

/**
 * The backend body of a receipt (cmp M2, D-h6): the farm whose store or type moves (`f:` side, else the active farm; a
 * return is the active farm's, owner Q91 a), the party by id, `note` as `reason`; null for «qaldı» (pending BR-51).
 */
function moveWire(body: CreateTaraMoveRequest, clientUuid: string): MoveWire | null {
  const home = body.farmId;
  const base = {
    clientUuid,
    typeId: body.typeId,
    businessDate: body.date,
    quantityMilli: body.qtyMilli,
  };
  const reason = body.note ? { reason: body.note } : {};
  const deposit = body.depositQepik
    ? {
        depositQepik: body.depositQepik,
        ...(body.depositPersonId ? { depositPersonId: body.depositPersonId } : {}),
      }
    : {};
  switch (body.kind) {
    case 'gonder':
    case 'satis':
      return {
        path: body.kind === 'gonder' ? '/tara-moves/ships' : '/tara-moves/sales',
        body: {
          ...base,
          farmId: farmOfPlace(body.from) ?? home,
          partyId: partyOfPlace(body.to) ?? '',
          ...reason,
          ...deposit,
        },
      };
    case 'qayit': {
      const farmId = home || (farmOfPlace(body.to) ?? '');
      const to = farmOfPlace(body.to);
      return {
        path: '/tara-moves/returns',
        body: {
          ...base,
          farmId,
          partyId: partyOfPlace(body.from) ?? '',
          ...(to && to !== farmId ? { toFarmId: to } : {}),
          ...reason,
          ...deposit,
        },
      };
    }
    case 'itki': {
      const party = partyOfPlace(body.from);
      return {
        path: '/tara-moves/losses',
        body: {
          ...base,
          farmId: farmOfPlace(body.from) ?? home,
          ...(party ? { partyId: party } : {}),
          reason: body.note,
        },
      };
    }
    case 'kocur':
      return {
        path: '/tara-moves/transfers',
        body: {
          ...base,
          farmId: farmOfPlace(body.from) ?? home,
          toFarmId: farmOfPlace(body.to) ?? '',
          ...(body.typeIdTo ? { toTypeId: body.typeIdTo } : {}),
          ...reason,
        },
      };
    case 'alis': {
      const money = body.money;
      return {
        path: '/tara-moves/purchases',
        body: {
          ...base,
          farmId: farmOfPlace(body.to) ?? home,
          ...(body.unitPrice ? { unitPrice: body.unitPrice } : {}),
          ...reason,
          ...(money
            ? {
                payMethod: money.payment === 'OWED' ? ('CREDIT' as const) : ('CASH' as const),
                assignedById: money.assignedById,
                ...(money.partyId ? { partyId: money.partyId } : {}),
                ...(money.payment === 'OWED'
                  ? money.dueDate
                    ? { dueDate: money.dueDate }
                    : {}
                  : { paidById: money.paidById ?? '' }),
                ...(money.totalQepik === null ? {} : { totalQepik: money.totalQepik }),
              }
            : { noMoneyRecord: true as const }),
        },
      };
    }
    case 'qaldi':
      return null;
  }
}

/**
 * «Onlarda qaldı» on the pending `POST /v1/tara/receipts` (BR-51), also the other-income `taraMove` (BR-65): its own keys
 * only, so a kept «Qaytar» link (P:11620 keeps it over a kind change) or a purchase key never goes with it.
 */
export const leftBody = (body: CreateTaraMoveRequest, clientUuid: string) => ({
  clientUuid,
  farmId: body.farmId,
  kind: body.kind,
  typeId: body.typeId,
  qtyMilli: body.qtyMilli,
  date: body.date,
  from: body.from,
  to: body.to,
  depositQepik: body.depositQepik,
  ...(body.depositPersonId ? { depositPersonId: body.depositPersonId } : {}),
  note: body.note,
});

/**
 * `POST /v1/tara/counts/preview` (AN-90, inferred): «Tara sayımı» for a draft (P:11804-11808) — the places (the user's
 * farms, then the registry parties), the active types of the place's farm (a party → the active farm's), the physical
 * balance and the difference to the typed total (null without one; 0 within 0.004).
 */
const countPreviewSchema = z.object({
  places: z.array(z.object({ value: z.string(), label: z.string(), kind: placeKind })),
  types: z.array(moveTypeSchema),
  type: moveTypeSchema.nullable(),
  systemMilli: z.number().int(),
  diffMilli: z.number().int().nullable(),
});
export type TaraCountPreview = z.infer<typeof countPreviewSchema>;
export type TaraCountDraft = {
  /** The active farm (the count opens on one farm only). */
  farmId: string;
  location: string;
  typeId: string;
  /** null while «İndi neçə var?» is empty; a negative figure is sent as 0 (`nn`, P:11806). */
  totalMilli: number | null;
};
export type TaraCountSave = TaraCountDraft & { totalMilli: number; reason: string };
/** A written count: the signed difference the backend found; a shortfall is a loss (cmp M13). */
export type TaraCountSaved = { docNo: string; diffMilli: number; isLoss: boolean };

/**
 * `POST /v1/tara/types/preview` (AN-90, pending BR-08): the type form checks (P:11712-11721) — a folded duplicate in the
 * farm's list and the first similar catalogue material of a new type (a warning only, owner Q252 a). The units come
 * from «Reyestr › Vahidlər» (BW8h4).
 */
const typePreviewSchema = z.object({
  duplicate: z.boolean(),
  similarMaterial: z.string().nullable(),
});
export type TaraTypeDraft = { farmId: string; typeId: string | null; name: string };

export type TaraReceiptFilters = {
  q: string;
  kind: string;
  typeId: string;
  from: string;
  to: string;
  limit: number;
};

export const taraKeys = {
  types: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'types'] as const,
  summary: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'summary'] as const,
  balances: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'balances'] as const,
  places: (farmId: FarmScope, typeId: string) =>
    [...materialKeys.farm(farmId), 'tara', 'places', typeId] as const,
  transfers: (farmId: FarmScope) => [...materialKeys.farm(farmId), 'tara', 'transfers'] as const,
  moves: (farmId: FarmScope, filters: Omit<TaraReceiptFilters, 'limit'>, page: number) =>
    [...materialKeys.farm(farmId), 'tara', 'moves', filters, page] as const,
  /** Every receipt of the user's farms (P:11757): the journal counter's total. */
  movesTotal: () => [...materialKeys.all, 'tara', 'moves-total'] as const,
  receipt: (id: string) => [...materialKeys.all, 'tara', 'receipt', id] as const,
};
const NO_FILTERS = { q: '', kind: '', typeId: '', from: '', to: '' };

export const taraApi = {
  /** The types with their unit rows (the organisation's units; a role that may not read them joins none). */
  types: async (farmId: FarmScope, signal?: AbortSignal): Promise<JoinedTaraType[]> => {
    const [rows, units] = await Promise.all([
      apiAllPages('/tara-types', taraTypeDtoSchema, farmScopeQuery(farmId), signal),
      readUnits(signal).catch(emptyOn403),
    ]);
    return rows.map((row) => ({
      ...row,
      unitRow: units.find((unit) => unit.id === row.unitId) ?? null,
    }));
  },
  summary: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/summary', taraSummarySchema, {
      query: farmScopeQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  /** Every page of the balance rows; `typeId` narrows to one type («harada nə qədər», P:11494). */
  balances: (farmId: FarmScope, typeId: string | null, signal?: AbortSignal) =>
    apiAllPages(
      '/tara/balances',
      balanceRowSchema,
      { ...farmScopeQuery(farmId), ...(typeId ? { typeId } : {}) },
      signal,
    ),
  transfers: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/transfers', transfersSchema, {
      query: farmScopeQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  /** One journal page, newest first; an empty filter is left out, the search sent trimmed (owner Q546 b). */
  moves: (
    farmId: FarmScope,
    filters: Omit<TaraReceiptFilters, 'limit'>,
    page: number,
    limit: number,
    signal?: AbortSignal,
  ) => {
    const query: TaraMovesQuery = {
      ...farmScopeQuery(farmId),
      ...(filters.q.trim() ? { q: filters.q.trim() } : {}),
      ...(filters.kind ? { kind: WIRE_KIND[filters.kind as JournalKind] } : {}),
      ...(filters.typeId ? { typeId: filters.typeId } : {}),
      ...(filters.from ? { from: filters.from } : {}),
      ...(filters.to ? { to: filters.to } : {}),
      page,
      limit,
    };
    return apiPage('/tara-moves', moveRowSchema, { query, ...(signal ? { signal } : {}) });
  },
  receipt: (id: string, signal?: AbortSignal) =>
    apiRequest(`/tara/receipts/${encodeURIComponent(id)}`, receiptDetailSchema, {
      ...(signal ? { signal } : {}),
    }),
  previewMove: (body: TaraMoveDraft, signal?: AbortSignal) =>
    apiRequest('/tara/receipts/preview', movePreviewSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  /**
   * A receipt on its kind's `POST /v1/tara-moves/*` (BW8h6); «qaldı» on the pending `POST /v1/tara/receipts` with its
   * own body (BR-51). One `clientUuid` per open form: sent again it returns the move it wrote.
   */
  createMove: async (
    body: CreateTaraMoveRequest,
    clientUuid: string = crypto.randomUUID(),
  ): Promise<TaraMoveSaved> => {
    const wire = moveWire(body, clientUuid);
    if (!wire) {
      const created = await apiRequest('/tara/receipts', createdMoveSchema, {
        method: 'POST',
        body: leftBody(body, clientUuid),
      });
      return { docNo: created.id, isLoss: created.lossRecorded };
    }
    const move = await apiRequest(wire.path, moveDtoSchema, { method: 'POST', body: wire.body });
    return { docNo: move.docNo, isLoss: move.kind === 'LOSS' };
  },
  previewCount: (body: TaraCountDraft, signal?: AbortSignal) =>
    apiRequest('/tara/counts/preview', countPreviewSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  /**
   * `POST /v1/tara-moves/counts` (BW8h6): the place's farm (`f:{farmId}`, a party at the active farm's), the party by id,
   * the counted total; the answer's `quantityMilli` is the signed difference.
   */
  createCount: async (
    { farmId, location, typeId, totalMilli, reason }: TaraCountSave,
    clientUuid: string = crypto.randomUUID(),
  ): Promise<TaraCountSaved> => {
    const party = partyOfPlace(location);
    const body: ApiBody<'/v1/tara-moves/counts', 'post'> = {
      clientUuid,
      farmId: farmOfPlace(location) ?? farmId,
      typeId,
      countedMilli: totalMilli,
      ...(party ? { partyId: party } : {}),
      ...(reason ? { reason } : {}),
    };
    const move = await apiRequest('/tara-moves/counts', moveDtoSchema, { method: 'POST', body });
    return { docNo: move.docNo, diffMilli: move.quantityMilli, isLoss: move.quantityMilli < 0 };
  },
  previewType: (body: TaraTypeDraft, signal?: AbortSignal) =>
    apiRequest('/tara/types/preview', typePreviewSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  /** A `clientUuid` sent again returns the type it created; an opening stock needs a price (422 3.7.5-tara-opening). */
  createType: (body: CreateTaraTypeRequest) =>
    apiRequest('/tara-types', taraTypeDtoSchema, { method: 'POST', body }),
  /** The edit and the «Aktiv» toggle under the `updatedAt` read (409 STALE_UPDATE). */
  updateType: (id: string, body: UpdateTaraTypeRequest) =>
    apiRequest(`/tara-types/${encodeURIComponent(id)}`, taraTypeDtoSchema, {
      method: 'PATCH',
      body,
    }),
  /** Only a type no movement names (P:11493, 422 3.7.5-tara-type-used); a reason of 3+ (owner Q547 a). */
  deleteType: (id: string, query: DeleteTaraTypeQuery) =>
    apiRequest(`/tara-types/${encodeURIComponent(id)}`, taraTypeDtoSchema, {
      method: 'DELETE',
      query,
    }),
};

/**
 * `enabled` false: the materials header reads the list only on the Tara tab. The unit by its short in the UI language
 * (through `select`); under «Bütün bağlar» each row names its farm (the BR-05 extra, else the session's farms).
 */
export function useTaraTypesQuery(farmId: FarmScope, enabled = true) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const select = useCallback(
    (rows: JoinedTaraType[]): TaraTypeRow[] =>
      rows.map(({ unitRow, farmName, ...row }) => ({
        ...row,
        unit: unitRow ? unitShort(unitRow, t) : '',
        farmName: farmName ?? farms.find((farm) => farm.id === row.farmId)?.name ?? '',
      })),
    [t, farms],
  );
  return useQuery({
    queryKey: taraKeys.types(farmId),
    queryFn: ({ signal }) => taraApi.types(farmId, signal),
    select,
    enabled,
  });
}

export function useTaraSummaryQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.summary(farmId),
    queryFn: ({ signal }) => taraApi.summary(farmId, signal),
  });
}

export function useTaraBalancesQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.balances(farmId),
    queryFn: ({ signal }) => taraApi.balances(farmId, null, signal),
  });
}

export function useTaraPlacesQuery(farmId: FarmScope, typeId: string, enabled = true) {
  return useQuery({
    queryKey: taraKeys.places(farmId, typeId),
    queryFn: ({ signal }) => taraApi.balances(farmId, typeId, signal),
    enabled,
  });
}

/** The unit short of a type of the scope by its id (the types read joins it by `unitId`); '' while unknown. */
export function useTaraUnitOf(farmId: FarmScope) {
  const types = useTaraTypesQuery(farmId);
  return {
    isReady: types.data !== undefined || types.isError,
    unitOf: (typeId: string) => types.data?.find((type) => type.id === typeId)?.unit ?? '',
  };
}

export function useTaraTransfersQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.transfers(farmId),
    queryFn: ({ signal }) => taraApi.transfers(farmId, signal),
  });
}

/**
 * The journal pages 1 .. ⌈limit / 30⌉ (P:11584): «Daha çox göstər» reads the next page only; a filter change reads as
 * many pages as were shown (the page size is kept, P:11758-11765). Each page keeps its rows until the next answer.
 */
export function useTaraMovesQuery(farmId: FarmScope, { limit, ...filters }: TaraReceiptFilters) {
  return useQueries({
    queries: Array.from({ length: Math.max(1, Math.ceil(limit / JOURNAL_PAGE)) }, (_, index) => ({
      queryKey: taraKeys.moves(farmId, filters, index + 1),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        taraApi.moves(farmId, filters, index + 1, JOURNAL_PAGE, signal),
      placeholderData: keepPreviousData,
    })),
  });
}

/** The counter's total: `meta.total` of an unfiltered read of every farm of the user (P:11757, BR-05). */
export function useTaraMovesTotalQuery() {
  return useQuery({
    queryKey: taraKeys.movesTotal(),
    queryFn: async ({ signal }) => (await taraApi.moves(null, NO_FILTERS, 1, 1, signal)).meta.total,
  });
}

export function useTaraReceiptQuery(id: string) {
  return useQuery({
    queryKey: taraKeys.receipt(id),
    queryFn: ({ signal }) => taraApi.receipt(id, signal),
  });
}

/**
 * The form figures for a draft (AN-90, pending BR-08); the last answer stays while the next one loads. `enabled` false
 * once the preview answered 404: the form reads the backend lists instead (owner Q545 a).
 */
export function useTaraMovePreviewQuery(body: TaraMoveDraft, enabled = true) {
  return useQuery({
    queryKey: [...materialKeys.farm(body.farmId), 'tara', 'move-preview', body],
    queryFn: ({ signal }) => taraApi.previewMove(body, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** A pending read or preview the backend does not serve yet (owner Q494 a, Q545 a). */
export const isMissingRoute = (error: unknown) => isApiError(error) && error.status === 404;

const typeShape = (type: TaraTypeRow) => ({
  id: type.id,
  name: type.name,
  unit: type.unit,
  price: type.price ?? null,
});

/**
 * «Tara qəbzi» without its preview (owner Q545 a, BR-08): the active types of the draft's farm from `GET /v1/tara-types`,
 * the farms of the session and the farm's active customers and suppliers, the holders of the type from
 * `GET /v1/tara/balances?typeId` with «var» = that row (a place without a row holds 0: zero balances are left out,
 * openapi); the value, «sonra», the over checks and the open deposit's check are left to the backend («—»).
 */
export function useTaraMoveFallback(
  draft: TaraMoveDraft,
  enabled: boolean,
): TaraMovePreview | undefined {
  const { farms } = useCurrentUser();
  const home = draft.farmId;
  // `_locFarm` (P:11448): a side's farm, else the active one; qayıt keeps the active farm's types (owner Q91 a).
  const typeFarm =
    draft.kind === 'qayit' ? home : (farmOfPlace(draft.from) ?? farmOfPlace(draft.to) ?? home);
  const types = useTaraTypesQuery(typeFarm, enabled);
  const parties = useQuery({ ...partyNamesQuery(home), enabled: enabled && !!home });
  const holders = useTaraPlacesQuery(typeFarm, draft.typeId, enabled && !!draft.typeId);
  return useMemo(() => {
    if (!enabled || !types.data || !parties.data || (!!draft.typeId && !holders.data)) {
      return undefined;
    }
    const rows = holders.data ?? [];
    const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name ?? '';
    const farmOptions = farms.map((farm) => ({ value: `f:${farm.id}`, label: farm.name }));
    const partyOptions = parties.data
      .filter((party) => party.active && (party.type === 'CUSTOMER' || party.type === 'SUPPLIER'))
      .map((party) => ({ value: `p:${party.id}`, label: party.name }));
    const holderOptions = rows
      .filter((row) => row.partyId !== null && row.balanceMilli > 0)
      .map((row) => ({ value: `p:${row.partyId ?? ''}`, label: row.partyName ?? '' }));
    const store = rows.find((row) => row.partyId === null);
    const rowAt = (place: string) => {
      const party = partyOfPlace(place);
      return party ? rows.find((row) => row.partyId === party) : store;
    };
    const labelAt = (place: string) => {
      const party = partyOfPlace(place);
      if (!party) return farmName(farmOfPlace(place) ?? '');
      return rowAt(place)?.partyName ?? parties.data.find((item) => item.id === party)?.name ?? '';
    };
    const found = types.data.find((type) => type.id === draft.typeId);
    const kind = draft.kind;
    const fromOptions =
      kind === 'alis'
        ? []
        : kind === 'qayit' || kind === 'qaldi'
          ? holderOptions
          : kind === 'itki'
            ? [
                ...(store && store.balanceMilli > 0
                  ? [{ value: `f:${typeFarm}`, label: farmName(typeFarm) }]
                  : []),
                ...holderOptions,
              ]
            : farmOptions;
    const toOptions =
      kind === 'alis' || kind === 'qayit' || kind === 'kocur'
        ? farmOptions
        : kind === 'gonder' || kind === 'satis'
          ? partyOptions
          : [];
    const balance: TaraMovePreview['balance'] = !found
      ? null
      : kind === 'alis'
        ? {
            mode: 'ALIS',
            label: farmName(farmOfPlace(draft.to) ?? home),
            haveMilli: store?.balanceMilli ?? 0,
            afterMilli: null,
          }
        : !draft.from
          ? { mode: 'NO_FROM' }
          : {
              mode: 'FROM',
              label: labelAt(draft.from),
              side: partyOfPlace(draft.from) ? 'PARTY' : 'FARM',
              haveMilli: rowAt(draft.from)?.balanceMilli ?? 0,
              isOver: false,
            };
    return {
      types: types.data.filter((type) => type.active).map(typeShape),
      type: found ? typeShape(found) : null,
      fromOptions,
      toOptions,
      balance,
      value: null,
      openDeposit:
        draft.from && partyOfPlace(draft.from) ? (rowAt(draft.from)?.deposit ?? null) : null,
      depositOver: false,
      moneyLink: null,
    };
  }, [
    enabled,
    types.data,
    parties.data,
    holders.data,
    farms,
    home,
    typeFarm,
    draft.kind,
    draft.typeId,
    draft.from,
    draft.to,
  ]);
}

/**
 * «Qəbzi yaz» (P:11665-11692): every tara list re-reads; an itki also writes a Ziyan row, an alış a Sərmayə record, a
 * deposit a kassa entry (finance lists).
 */
export function useCreateTaraMove() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, clientUuid }: { body: CreateTaraMoveRequest; clientUuid: string }) =>
      taraApi.createMove(body, clientUuid),
    onSuccess: (saved, { body }) => {
      void queryClient.invalidateQueries({ queryKey: materialKeys.all });
      if (saved.isLoss || body.money || body.depositPersonId)
        void queryClient.invalidateQueries({ queryKey: financeKeys.all });
    },
  });
}

/** The count figures for a draft (AN-90, pending BR-08); `enabled` false after a 404 (owner Q545 a). */
export function useTaraCountPreviewQuery(body: TaraCountDraft, enabled = true) {
  return useQuery({
    queryKey: [...materialKeys.farm(body.farmId), 'tara', 'count-preview', body],
    queryFn: ({ signal }) => taraApi.previewCount(body, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/**
 * «Tara sayımı» without its preview (owner Q545 a, BR-08): the session's farms and the active farm's active customers
 * and suppliers, the active types of the place's farm, the system figure from the balances row of that place and type
 * (0 without a row: zero balances are left out, openapi); the difference is the backend's («—»).
 */
export function useTaraCountFallback(
  draft: TaraCountDraft,
  enabled: boolean,
): TaraCountPreview | undefined {
  const { farms } = useCurrentUser();
  const home = draft.farmId;
  const typeFarm = farmOfPlace(draft.location) ?? home;
  const types = useTaraTypesQuery(typeFarm, enabled);
  const parties = useQuery({ ...partyNamesQuery(home), enabled: enabled && !!home });
  const rows = useTaraPlacesQuery(typeFarm, draft.typeId, enabled && !!draft.typeId);
  return useMemo(() => {
    if (!enabled || !types.data || !parties.data || (!!draft.typeId && !rows.data)) {
      return undefined;
    }
    const party = partyOfPlace(draft.location);
    const row = (rows.data ?? []).find((item) => item.partyId === party);
    const found = types.data.find((type) => type.id === draft.typeId);
    return {
      places: [
        ...farms.map((farm) => ({
          value: `f:${farm.id}`,
          label: farm.name,
          kind: 'FARM' as const,
        })),
        ...parties.data
          .filter((item) => item.active && (item.type === 'CUSTOMER' || item.type === 'SUPPLIER'))
          .map((item) => ({ value: `p:${item.id}`, label: item.name, kind: 'PARTY' as const })),
      ],
      types: types.data.filter((type) => type.active).map(typeShape),
      type: found ? typeShape(found) : null,
      systemMilli: row?.balanceMilli ?? 0,
      diffMilli: null,
    };
  }, [enabled, types.data, parties.data, rows.data, farms, draft.location, draft.typeId]);
}

/** «Tara sayımı» save (P:11701-11708): every tara list re-reads; a shortfall also writes a Ziyan row (finance). */
export function useCreateTaraCount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, clientUuid }: { body: TaraCountSave; clientUuid: string }) =>
      taraApi.createCount(body, clientUuid),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: materialKeys.all });
      if (saved.isLoss) void queryClient.invalidateQueries({ queryKey: financeKeys.all });
    },
  });
}

/** The type form checks for a draft (AN-90); the last answer stays while the next one loads. */
export function useTaraTypePreviewQuery(body: TaraTypeDraft) {
  return useQuery({
    queryKey: [...materialKeys.farm(body.farmId), 'tara', 'type-preview', body],
    queryFn: ({ signal }) => taraApi.previewType(body, signal),
    placeholderData: keepPreviousData,
  });
}

/**
 * «Yadda saxla» of the type form (P:11724-11738): a new type (no id) or an edit; every tara list re-reads, also after a
 * failure (a 409 STALE_UPDATE means the list is out of date).
 */
export function useSaveTaraType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      save: { id: null; body: CreateTaraTypeRequest } | { id: string; body: UpdateTaraTypeRequest },
    ) =>
      save.id === null ? taraApi.createType(save.body) : taraApi.updateType(save.id, save.body),
    onSettled: () => queryClient.invalidateQueries({ queryKey: materialKeys.all }),
  });
}

/** «Sil» (P:11739-11740); re-reads every tara list. */
export function useDeleteTaraType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...query }: DeleteTaraTypeQuery & { id: string }) =>
      taraApi.deleteType(id, query),
    onSettled: () => queryClient.invalidateQueries({ queryKey: materialKeys.all }),
  });
}

/** «Aktiv» / «Deaktiv» (P:11489-11491): a PATCH of `active` alone; re-reads every tara list of the materials cache. */
export function useSetTaraTypeActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateTaraTypeRequest & { id: string }) =>
      taraApi.updateType(id, body),
    onSettled: () => queryClient.invalidateQueries({ queryKey: materialKeys.all }),
  });
}
