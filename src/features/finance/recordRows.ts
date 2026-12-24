import type { TFunction } from 'i18next';
import { finCategoryName, varietyChipName } from '@/features/registry';
import type {
  BalancePartyType,
  ExpenseDetail,
  ExpenseDetailRaw,
  ExpenseRow,
  ExpenseSource,
  ExpenseState,
  FinEvent,
  PurchaseLot,
  SaleRow,
  StorageLotCard,
} from './types';

/**
 * The catalogues a record's ids are named from (D-j3, owner Q514 a): fin-categories, the parties (switched-off ones
 * too), the persons (employees and the system users of the cash lists) and the sorts. An id no list holds is «—».
 */
export type RecordNames = {
  categories: Map<string, string>;
  parties: Map<string, { name: string; type: BalancePartyType }>;
  persons: Map<string, string>;
  varieties: Map<string, string>;
};

export type RecordNameLists = {
  categories: { id: string; name: string; systemKey: string | null }[];
  parties: { id: string; name: string; type: BalancePartyType }[];
  persons: { id: string; name: string }[];
  varieties: { id: string; name: string; systemKey: string | null }[];
};

/** One farm's lists (or every farm's, «Bütün bağlar») as lookups; a system row by its label (owner Q449 a). */
export function recordNames(lists: RecordNameLists[], t: TFunction): RecordNames {
  const all = <K extends keyof RecordNameLists>(key: K) =>
    lists.flatMap((list) => list[key]) as RecordNameLists[K];
  return {
    categories: new Map(all('categories').map((row) => [row.id, finCategoryName(row, t)])),
    parties: new Map(all('parties').map((row) => [row.id, { name: row.name, type: row.type }])),
    persons: new Map(all('persons').map((row) => [row.id, row.name])),
    varieties: new Map(all('varieties').map((row) => [row.id, varietyChipName(row, t)])),
  };
}

/**
 * Where a record comes from (`sourceModule`, BE finance.constant.ts `FIN_SOURCE`): a material purchase `MA-`, a work
 * line `Sİ-`; a salary `MW-` names its employee and month. Another source (fuel, tara, lot) is voided at its source too.
 */
function sourceOf(event: FinEvent): ExpenseSource {
  if (event.source) return event.source;
  if (event.kind === 'INCOME') return 'SALE';
  if (event.sourceModule === 'materials') return 'PURCHASE';
  if (event.sourceModule !== null) return 'FIELD_WORK';
  return event.employeeId !== null && event.salaryMonth !== null ? 'SALARY' : 'MANUAL';
}

/** The mock's state (BR-63); without it the DTO's `status` and `payment` (PARTIAL / SETTLED need what is open). */
const stateOf = (event: FinEvent): ExpenseState =>
  event.state ?? (event.status === 'VOID' ? 'VOID' : event.payment);

/** A joined name, else the stored text the mock keeps (BR-22), else null. */
const nameOf = (map: Map<string, string>, id: string | null, stored?: string | null) =>
  (id !== null ? map.get(id) : undefined) ?? stored ?? null;

/** One person in both roles is written once (`_tvOdStr`, P:8948). */
export function recordRow(event: FinEvent, names: RecordNames, farmName: string): ExpenseRow {
  const party = event.partyId !== null ? names.parties.get(event.partyId) : undefined;
  return {
    id: event.id,
    kind: event.kind,
    farmId: event.farmId,
    farmName,
    docNo: event.docNo || null,
    source: sourceOf(event),
    sourceId: event.sourceId,
    sourceModule: event.sourceModule,
    businessDate: event.businessDate,
    categoryName: nameOf(names.categories, event.categoryId, event.categoryName) ?? '—',
    partyId: event.partyId,
    partyName: party?.name ?? event.partyName ?? null,
    partyType: party?.type ?? event.partyType ?? null,
    description: event.description ?? event.note ?? '',
    assignedById: event.assignedById,
    assignedByName: nameOf(names.persons, event.assignedById, event.assignedByName),
    paidByName: nameOf(names.persons, event.paidById ?? event.receivedById, event.paidByName),
    amount: event.amount ?? null,
    state: stateOf(event),
    remaining: event.remaining ?? null,
    ...(event.partyOwed === undefined ? {} : { partyOwed: event.partyOwed }),
    voidReason: event.voidReason ?? null,
    formerNames: event.formerNames ?? [],
  };
}

/** A sale row: the sort by `varietyId` (or the typed `productName`), Yerli / İxrac by `saleType`, `price` per kq. */
export function saleRow(event: FinEvent, names: RecordNames, farmName: string): SaleRow {
  return {
    ...recordRow(event, names, farmName),
    // A sale has its own note column: the description is the product line's.
    description: event.description ?? '',
    product: nameOf(names.varieties, event.varietyId, event.product) ?? event.productName ?? null,
    covered: event.covered ?? null,
    quantityGram: event.quantityGram,
    unitPrice: event.price ?? null,
    isExport: event.saleType === 'EXPORT',
    payment: event.payment,
    note: event.note ?? null,
  };
}

/** Qəpik a kq as the card's ₼/kq × 10⁴ (a unit, no figure). */
const PER_KG_E4 = 100;

/**
 * A purchase lot (`LotResponseDTO`, owner Q567 a) as a lot row and card: product, sorts and supplier by id (D-j3); the
 * kq of its one sort, or «—» over several (no frontend sum); a purchase lot has no close on the backend, so it is open
 * unless the pending card says otherwise. The card's other keys come when the backend sends them (BR-59), else «—».
 */
export function purchaseLotCard(
  lot: PurchaseLot,
  names: RecordNames,
  farmName: string,
  productName: string,
): StorageLotCard {
  const one = lot.lines.length === 1 ? lot.lines[0] : undefined;
  const variety = (id: string) => names.varieties.get(id) ?? '—';
  const {
    id,
    docNo,
    farmId,
    businessDate,
    note,
    source: _source,
    productId: _productId,
    partyId,
    payMethod,
    dueDate,
    amount,
    lines,
    ...pending
  } = lot;
  return {
    location: null,
    quantityGram: one?.quantityGram ?? null,
    soldGram: one?.soldGram ?? null,
    remainingGram: one?.remainingGram ?? null,
    fullCost: null,
    isComplete: false,
    costPerKgE4: null,
    ageDays: null,
    warnDays: null,
    isOverdue: false,
    status: 'OPEN',
    costCategoryId: null,
    remainderValue: null,
    createdByName: null,
    createdAt: null,
    closed: null,
    reopened: [],
    purchase: {
      docNo,
      partyName: names.parties.get(partyId)?.name ?? null,
      amount,
      state: payMethod === 'CREDIT' ? 'OWED' : 'PAID',
      remaining: null,
      dueDate,
    },
    varietyRows: lines.map((line) => ({
      varietyName: variety(line.varietyId),
      quantityGram: line.quantityGram,
      soldGram: line.soldGram,
      remainingGram: line.remainingGram,
      rateE4: line.price * PER_KG_E4,
      production: line.amount,
      amount: null,
      costPerKgE4: null,
    })),
    expenses: [],
    ...pending,
    id,
    docNo,
    farmId,
    farmName,
    businessDate,
    note,
    product: productName,
    varieties: lines.map((line) => variety(line.varietyId)),
    isPurchase: true,
  };
}

/** The record detail: the DTO, its names by id and the mock's extras; a figure not sent is null (AN-95). */
export function recordDetail(
  raw: ExpenseDetailRaw,
  names: RecordNames,
  farmName: string,
): ExpenseDetail {
  const row = recordRow(raw, names, farmName);
  const isSale = raw.kind === 'INCOME';
  return {
    id: raw.id,
    farmId: raw.farmId,
    isShipment:
      raw.isShipment ?? (isSale && raw.quantityGram !== null && raw.status === 'CONFIRMED'),
    kind: raw.kind,
    docNo: row.docNo,
    source: row.source,
    title:
      (isSale
        ? (nameOf(names.varieties, raw.varietyId, raw.title ?? null) ?? raw.productName)
        : nameOf(names.categories, raw.categoryId, raw.title ?? null)) ?? row.categoryName,
    partyName: row.partyName,
    businessDate: raw.businessDate,
    amount: raw.amount ?? null,
    state: row.state,
    paidVia: raw.paidVia ?? null,
    machineName: raw.machineName ?? null,
    note: raw.note ?? null,
    assignedByName: row.assignedByName,
    paidByName: row.paidByName,
    dueDate: raw.dueDate,
    overdueDays: raw.overdueDays ?? null,
    paid: raw.paid ?? null,
    targetedPaid: raw.targetedPaid ?? null,
    advancePaid: raw.advancePaid ?? null,
    generalPaid: raw.generalPaid ?? null,
    remaining: row.remaining,
    payments: raw.payments ?? [],
    farmName,
    quantityGram: raw.quantityGram,
    unitPrice: raw.price ?? null,
    destination: raw.destCountry ? { country: raw.destCountry, market: raw.destMarket } : null,
    lotTakes: raw.lotTakes ?? [],
    createdByName: raw.createdByName ?? null,
    createdAt: raw.createdAt,
    workers: raw.workers ?? [],
    workSource: raw.workSource ?? null,
    dateFix: raw.dateFix ?? null,
    updatedAt: raw.updatedAt ?? null,
    partyFix: raw.partyFix === true,
  };
}
