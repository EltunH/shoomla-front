import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useCurrentUser } from '@/features/auth';
import { financeKeys } from '@/features/finance';
import { readUnits, unitShort, type Unit } from '@/features/registry';
import {
  apiAllPages,
  apiRequest,
  farmScopeQuery,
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

/** `GET /v1/tara/summary?farmId` (AN-90, inferred): balance locations with a non-zero figure (P:11513). */
const taraSummarySchema = z.object({ locationCount: z.number().int() });

const placeKind = z.enum(['FARM', 'PARTY']);
const batchSchema = z.object({
  date: z.string(),
  qtyMilli: z.number().int(),
  ageDays: z.number().int().nullable(),
});

/**
 * `GET /v1/tara/balances?farmId` (AN-90, inferred): «Balans — kimdə nə var» (P:11513-11574) as the backend builds it:
 * the sums, the places in order and per place the types with ages, the warning flag (`cfgTaraDays`) and the batches.
 */
const balanceSchema = z.object({
  /** The types with a figure, in the types table order: the type filter (P:11571). */
  types: z.array(z.object({ typeId: z.string(), name: z.string() })),
  inFarmMilli: z.number().int(),
  outsideMilli: z.number().int(),
  partyCount: z.number().int(),
  rows: z.array(
    z.object({
      location: z.string(),
      label: z.string(),
      kind: placeKind,
      /** «Bütün bağlar»: the farms owning tara at a party (P:11455). */
      sourceFarms: z.array(z.string()),
      ageDays: z.number().int().nullable(),
      /** How many types have an age: more than one adds «(ən köhnəsi)» (P:11546). */
      ageTypeCount: z.number().int(),
      isWarn: z.boolean(),
      /** Open deposit in qepik; null without one or for a role without money (R-63). */
      deposit: z.number().int().nullable(),
      totalMilli: z.number().int(),
      items: z.array(
        z.object({
          typeId: z.string(),
          name: z.string(),
          unit: z.string(),
          qtyMilli: z.number().int(),
          ageDays: z.number().int().nullable(),
          isWarn: z.boolean(),
          batchCount: z.number().int(),
          batches: z.array(batchSchema),
        }),
      ),
    }),
  ),
});
export type TaraBalance = z.infer<typeof balanceSchema>;
export type TaraPlace = TaraBalance['rows'][number];

/** `GET /v1/tara/types/{id}/places?farmId` (AN-90, inferred): «{type} — harada nə qədər» (P:11494-11507). */
const placesSchema = z.object({
  totalMilli: z.number().int(),
  rows: z.array(
    z.object({
      location: z.string(),
      label: z.string(),
      kind: placeKind,
      sourceFarms: z.array(z.string()),
      ageDays: z.number().int().nullable(),
      isWarn: z.boolean(),
      qtyMilli: z.number().int(),
    }),
  ),
});

/**
 * `GET /v1/tara/transfers?farmId` (AN-90, inferred): «Bağlararası köçürmə» (P:11469-11479) — the net per farm pair and
 * type; `inRows` held by the scope's farms (holder's type, owner's type), `outRows` of the active farm held elsewhere
 * (none in «Bütün bağlar»). `returnMilli` is qR = min(net, the holder's balance), null when there is no «Qaytar».
 */
const transfersSchema = z.object({
  inRows: z.array(
    z.object({
      key: z.string(),
      typeId: z.string(),
      typeIdTo: z.string(),
      name: z.string(),
      unit: z.string(),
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
      name: z.string(),
      unit: z.string(),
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

const receiptRowSchema = z.object({
  id: z.string(),
  date: z.string(),
  kind: z.enum(TARA_KINDS),
  /** A transfer back: the chip reads «Qaytarma» (P:11586). */
  ret: z.boolean(),
  typeId: z.string(),
  typeName: z.string().nullable(),
  unit: z.string(),
  /** A count holds the signed difference. */
  qtyMilli: z.number().int(),
  /** A count: the counted figure. */
  totalMilli: z.number().int().nullable(),
  fromLabel: z.string().nullable(),
  toLabel: z.string().nullable(),
  /** Qepik; null without one or for a role without money (R-63). */
  deposit: z.number().int().nullable(),
  note: z.string(),
});
export type TaraReceiptRow = z.infer<typeof receiptRowSchema>;

/** `GET /v1/tara/receipts` (AN-90, inferred): the journal page, the matching count and every farm's receipt count. */
const receiptsSchema = z.object({
  total: z.number().int(),
  matched: z.number().int(),
  rows: z.array(receiptRowSchema),
});

/** `GET /v1/tara/receipts/{id}` (AN-90, inferred): «Tara qəbzi — {id}» (P:11590-11609). */
const receiptDetailSchema = receiptRowSchema.extend({
  /** |qty| × the type's price, qepik; null without a price or money (a count: the difference). */
  value: z.number().int().nullable(),
  /** `qaldi` with a value: its income record, `docNo` null when none was written (satış has none, owner Q453 b). */
  moneyRecord: z.object({ docNo: z.string().nullable() }).nullable(),
  who: z.string().nullable(),
  createdAt: z.string().nullable(),
});
export type TaraReceiptDetail = z.infer<typeof receiptDetailSchema>;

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
  /** The active farm; null = «Bütün bağlar». */
  farmId: string | null;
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

/** The alış «Pul qeydi — SƏRMAYƏ» block (P:6244-6275): the backend writes the `SR-NNN` record with the receipt. */
export type TaraMoveMoney = {
  amountQepik: number;
  partyId: string | null;
  payment: 'PAID' | 'OWED';
  dueDate: string | null;
  assignedById: string;
  paidById: string | null;
};
export type CreateTaraMoveRequest = Omit<TaraMoveDraft, 'farmId'> & {
  farmId: string | null;
  date: string;
  note: string;
  money?: TaraMoveMoney;
  /** With a deposit only (BR-50, owner Q460 a, Q467 a): who takes it into / pays it out of the kassa. */
  depositPersonId?: string;
} & Partial<TaraReturnLink>;
/**
 * `POST /v1/tara/receipts` (AN-90, inferred): the `TA-NNN` number, whether an itki wrote its Ziyan row and the `SR-NNN`
 * of an alış money record. A deposit is booked into the kassa with the receipt (BR-50: 409 OVERDRAFT R-01 when one
 * paid back is over the kassa).
 */
const createdMoveSchema = z.object({
  id: z.string(),
  lossRecorded: z.boolean(),
  capexDocNo: z.string().nullable(),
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
  farmId: string | null;
  location: string;
  typeId: string;
  /** null while «İndi neçə var?» is empty; a negative figure is sent as 0 (`nn`, P:11806). */
  totalMilli: number | null;
};
/** `POST /v1/tara/counts` (AN-90, inferred): the `sayim` receipt and whether a shortfall wrote its Ziyan row. */
const createdCountSchema = z.object({
  id: z.string(),
  diffMilli: z.number().int(),
  lossRecorded: z.boolean(),
});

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
  receipts: (farmId: FarmScope, filters: TaraReceiptFilters) =>
    [...materialKeys.farm(farmId), 'tara', 'receipts', filters] as const,
  receipt: (id: string) => [...materialKeys.all, 'tara', 'receipt', id] as const,
};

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
  balances: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/balances', balanceSchema, {
      query: farmScopeQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  places: (farmId: FarmScope, typeId: string, signal?: AbortSignal) =>
    apiRequest(`/tara/types/${encodeURIComponent(typeId)}/places`, placesSchema, {
      query: farmScopeQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  transfers: (farmId: FarmScope, signal?: AbortSignal) =>
    apiRequest('/tara/transfers', transfersSchema, {
      query: farmScopeQuery(farmId),
      ...(signal ? { signal } : {}),
    }),
  receipts: (farmId: FarmScope, filters: TaraReceiptFilters, signal?: AbortSignal) =>
    apiRequest('/tara/receipts', receiptsSchema, {
      query: {
        ...farmScopeQuery(farmId),
        ...Object.fromEntries(
          Object.entries({ ...filters, q: filters.q.trim() }).filter(([, value]) => value !== ''),
        ),
        limit: String(filters.limit),
      },
      ...(signal ? { signal } : {}),
    }),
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
  createMove: (body: CreateTaraMoveRequest) =>
    apiRequest('/tara/receipts', createdMoveSchema, { method: 'POST', body }),
  previewCount: (body: TaraCountDraft, signal?: AbortSignal) =>
    apiRequest('/tara/counts/preview', countPreviewSchema, {
      method: 'POST',
      body,
      ...(signal ? { signal } : {}),
    }),
  createCount: (body: TaraCountDraft & { totalMilli: number; reason: string }) =>
    apiRequest('/tara/counts', createdCountSchema, { method: 'POST', body }),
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
    queryFn: ({ signal }) => taraApi.balances(farmId, signal),
  });
}

export function useTaraPlacesQuery(farmId: FarmScope, typeId: string) {
  return useQuery({
    queryKey: taraKeys.places(farmId, typeId),
    queryFn: ({ signal }) => taraApi.places(farmId, typeId, signal),
  });
}

export function useTaraTransfersQuery(farmId: FarmScope) {
  return useQuery({
    queryKey: taraKeys.transfers(farmId),
    queryFn: ({ signal }) => taraApi.transfers(farmId, signal),
  });
}

export function useTaraReceiptsQuery(farmId: FarmScope, filters: TaraReceiptFilters) {
  return useQuery({
    queryKey: taraKeys.receipts(farmId, filters),
    queryFn: ({ signal }) => taraApi.receipts(farmId, filters, signal),
    // A filter or «Daha çox göstər» keeps the shown rows until the next page answers.
    placeholderData: keepPreviousData,
  });
}

export function useTaraReceiptQuery(id: string) {
  return useQuery({
    queryKey: taraKeys.receipt(id),
    queryFn: ({ signal }) => taraApi.receipt(id, signal),
  });
}

/** The form figures for a draft (AN-90); the last answer stays while the next one loads. */
export function useTaraMovePreviewQuery(body: TaraMoveDraft) {
  return useQuery({
    queryKey: [...materialKeys.farm(body.farmId), 'tara', 'move-preview', body],
    queryFn: ({ signal }) => taraApi.previewMove(body, signal),
    placeholderData: keepPreviousData,
  });
}

/**
 * «Qəbzi yaz» (P:11665-11692): every tara list re-reads; an itki also writes a Ziyan row, an alış a Sərmayə record, a
 * deposit a kassa entry (finance lists).
 */
export function useCreateTaraMove() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTaraMoveRequest) => taraApi.createMove(body),
    onSuccess: (created, body) => {
      void queryClient.invalidateQueries({ queryKey: materialKeys.all });
      if (created.lossRecorded || created.capexDocNo || body.depositPersonId)
        void queryClient.invalidateQueries({ queryKey: financeKeys.all });
    },
  });
}

/** The count figures for a draft (AN-90); the last answer stays while the next one loads. */
export function useTaraCountPreviewQuery(body: TaraCountDraft) {
  return useQuery({
    queryKey: [...materialKeys.farm(body.farmId), 'tara', 'count-preview', body],
    queryFn: ({ signal }) => taraApi.previewCount(body, signal),
    placeholderData: keepPreviousData,
  });
}

/** «Tara sayımı» save (P:11701-11708): every tara list re-reads; a shortfall also writes a Ziyan row (finance). */
export function useCreateTaraCount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TaraCountDraft & { totalMilli: number; reason: string }) =>
      taraApi.createCount(body),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: materialKeys.all });
      if (created.lossRecorded) void queryClient.invalidateQueries({ queryKey: financeKeys.all });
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
