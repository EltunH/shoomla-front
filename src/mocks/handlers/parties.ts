import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { partyTypeSchema, type Party } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, keepWrittenName, replaceParty } from '../db';
import { activeOpenings, allocate, partyItems } from '../finance';
import { FARMS, USERS } from '../fixtures';
import { nameKey, similarTo } from '../names';
import { apiError, ok, paged } from '../respond';
import {
  askedFarmId,
  guard,
  guardFinanceRead,
  heldFarmsOf,
  holdsFarm,
  seesMoney,
  userFromRequest,
} from '../session';
import { taraCalc } from '../tara';
import { csvText, formulaSafe } from './exports';

// Mock of /v1/parties following backend 3.10 / PLAN-registry rules, so the UI meets the real error paths.
const base = `${env.apiBaseUrl}/v1/parties`;
const importUrl = `${env.apiBaseUrl}/v1/imports/parties`;
const READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];
const WRITERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER'];
const DELETERS: readonly Role[] = ['OWNER', 'ACCOUNTANT'];

// openapi `CreatePartyRequestDTO` / `UpdatePartyRequestDTO`: every text at most 200 characters.
const TEXT_MAX = 200;
const text = z.string().max(TEXT_MAX).nullable().optional();
const fieldsSchema = z.object({
  name: z.string().trim().min(1).max(TEXT_MAX),
  legalForm: z.enum(['INDIVIDUAL', 'LEGAL']).nullable().optional(),
  category: text,
  phone: text,
  address: text,
  taxId: text,
  note: text,
});
const createSchema = fieldsSchema.extend({
  clientUuid: z.string(),
  farmId: z.string(),
  type: partyTypeSchema,
});
const updateSchema = fieldsSchema.partial().extend({
  farmId: z.string(),
  updatedAt: z.string(),
  active: z.boolean().optional(),
});

// Unique per orchard across all party types (Z-17, 3.10-registry.md:95), on the backend key (Z-18).
function duplicateOf(candidate: Pick<Party, 'farmId' | 'name'>, exceptId?: string) {
  return db.parties.find(
    (party) =>
      party.id !== exceptId &&
      party.farmId === candidate.farmId &&
      nameKey(party.name) === nameKey(candidate.name),
  );
}

// AN-278: the answer names the party that holds the name, so the form tells a same-type duplicate (select it) from a
// clash with another type (owner Q422 a, P:16525-16531); `active` names a switched-off holder (owner Q505 a, AU-fix).
const duplicateError = ({ id, name, type, active }: Party) =>
  apiError(422, 'VALIDATION', 'Name already exists', {
    rule: '3.10.5-unique',
    details: { field: 'name', existing: { id, name, type, active } },
  });

function matches(party: Party, q: string, farmName: string | null) {
  if (!q) return true;
  const needle = q.toLocaleLowerCase('az');
  // «Bütün bağlar» rows carry the orchard label, so the search finds it too (P:17104 over «{name} · {farm}»; AN-5).
  return [
    party.name,
    party.phone,
    party.taxId,
    party.note,
    party.category,
    party.address,
    farmName,
  ].some((value) => value?.toLocaleLowerCase('az').includes(needle));
}

const tally = (amounts: number[]) => ({
  count: amounts.length,
  amount: amounts.reduce((sum, value) => sum + value, 0),
});

/** The party's live ledger on its own orchard, as the Kassa reads it (finance `balanceRows`, R-24 allocator). */
function ledgerOf(party: Party) {
  const paid = db.payments.filter(
    (payment) => payment.partyId === party.id && payment.farmId === party.farmId,
  );
  const ledger = {
    events: db.financeEvents,
    purchases: db.purchases,
    openings: [...db.partyOpenings, ...activeOpenings(db.openingBalances)],
  };
  const items = allocate(partyItems(party.id, party.farmId, ledger), paid);
  // A fixture `balance` (also 0: settled before the seed) marks a party with movements; a new party has none.
  const moved =
    party.balance !== null && party.balance !== undefined
      ? true
      : items.length > 0 || paid.some((payment) => payment.status !== 'VOID');
  return {
    items,
    live: paid.filter((payment) => payment.status !== 'VOID'),
    /** AN-2: signed qepik, null = no movement («— hərəkət yoxdur»). */
    balance: moved ? items.reduce((sum, item) => sum + item.remaining, 0) : null,
  };
}

/** Live records of the party on its own orchard (owner Q143 a). */
function recordsOf(party: Party) {
  const own = <T extends { farmId: string; partyId: string | null; status: string }>(rows: T[]) =>
    rows.filter(
      (row) => row.partyId === party.id && row.farmId === party.farmId && row.status !== 'VOID',
    );
  const events = own(db.financeEvents);
  return {
    sales: events.filter((event) => event.kind === 'INCOME'),
    expenses: events.filter((event) => event.kind !== 'INCOME'),
    purchases: own(db.purchases),
  };
}

const amounts = (rows: { amount?: number | null }[]) => rows.map((row) => row.amount ?? 0);

/**
 * AN-3 related records (P:9843-9854): sales = INCOME events; open credit = what payments left open of its sales
 * (`allocate`, like the Kassa); purchases = stock purchases; expenses = EXPENSE + CAPEX events; payments by direction.
 */
function summaryOf(party: Party) {
  const { items, live } = ledgerOf(party);
  const { sales, expenses, purchases } = recordsOf(party);
  return {
    sales: tally(amounts(sales)),
    openCredit: items
      .filter((item) => item.kind === 'SALE' && item.remaining > 0)
      .reduce((sum, item) => sum + item.remaining, 0),
    paymentsIn: tally(amounts(live.filter((payment) => payment.direction === 'IN'))),
    purchases: tally(amounts(purchases)),
    expenses: tally(amounts(expenses)),
    paymentsOut: tally(amounts(live.filter((payment) => payment.direction === 'OUT'))),
  };
}

/**
 * AN-4 delete impact (P:9680-9689): the ledger balance, and the linked records: customers sales + payments, suppliers
 * and landowners purchases + expense / capex + payments.
 */
function impactOf(party: Party) {
  const { balance, live } = ledgerOf(party);
  const { sales, expenses, purchases } = recordsOf(party);
  const records = party.type === 'CUSTOMER' ? sales.length : purchases.length + expenses.length;
  return { balance, linkedCount: records + live.length };
}

// openapi `PartyImportRequestDTO`: one party type per file.
const importSchema = z.object({
  farmId: z.string().min(1),
  csv: z.string(),
  partyType: partyTypeSchema,
  dryRun: z.boolean().optional(),
});
// The backend's request body cap: over it 400 BAD_REQUEST (BE:src/common/filters/all-exceptions.filter.ts:64-71).
const IMPORT_BODY_MAX = 100 * 1024;
// The template header (BE:src/modules/imports/imports.constant.ts:19).
const IMPORT_HEADER = ['Ad', 'Növ', 'Telefon', 'Ünvan', 'VÖEN', 'Qeyd'] as const;
/** Customers' «Növ» → `legalForm` (BR-28 mock extra, owner Q167 a): either word in any Azerbaijani case. */
const IMPORT_KINDS: Record<string, 'INDIVIDUAL' | 'LEGAL'> = {
  fiziki: 'INDIVIDUAL',
  hüquqi: 'LEGAL',
};
const IMPORT_PHONE = /^[\d+ ()-]{1,20}$/;

/**
 * The backend's CSV records (BE:src/modules/imports/utils/csv.helper.ts `splitRecords`): «;» between cells, `"…"` around
 * a cell with `""` inside, LF or CRLF; each record with the line it starts on. null: a quoted cell never closed.
 */
export function csvRecords(text: string) {
  const records: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let start = 1;
  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else {
        if (char === '\n') line += 1;
        cell += char;
      }
    } else if (char === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (char === ';') {
      cells.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      cells.push(cell);
      records.push({ line: start, cells });
      cells = [];
      cell = '';
      line += 1;
      start = line;
    } else cell += char;
  }
  if (quoted) return null;
  if (cell !== '' || cells.length > 0) records.push({ line: start, cells: [...cells, cell] });
  return records;
}

const importFormat = (line: number, message: string) =>
  apiError(422, 'VALIDATION', message, {
    rule: 'IM-format',
    details: { errors: [{ line, message }] },
  });

/** The backend's request body cap on an import (`IMPORT_BODY_MAX`): over it 400 BAD_REQUEST, else null. */
export const importBodyTooLarge = (text: string) =>
  new TextEncoder().encode(text).length > IMPORT_BODY_MAX
    ? apiError(400, 'BAD_REQUEST', 'The request body is over the 100 KB limit')
    : null;

const IMPORT_CSV_MAX = 102_400;
const IMPORT_ROWS_MAX = 20_000;
/**
 * The CSV import caps (openapi `ImportRequestDTO` / `PartyImportRequestDTO` `csv` maxLength 102 400 → 422 VALIDATION on
 * `csv`; «at most 20000 data rows (422 IM-format)» naming the first line over, :30862; FX5b): a refusal, else null.
 */
export function importCapRefusal(csv: string) {
  if (csv.length > IMPORT_CSV_MAX) {
    return apiError(422, 'VALIDATION', 'Validation failed', {
      details: [
        { field: 'csv', constraints: ['csv must be shorter than or equal to 102400 characters'] },
      ],
    });
  }
  const records = csvRecords(csv.startsWith('﻿') ? csv.slice(1) : csv) ?? [];
  const over = records.slice(1).filter((record) => record.cells.some((cell) => cell.trim()))[
    IMPORT_ROWS_MAX
  ];
  return over
    ? importFormat(over.line, `The file has more than ${String(IMPORT_ROWS_MAX)} rows`)
    : null;
}

/** The «Bütün bağlar» export's last column (owner Q645 a). */
const FARM_COLUMN = 'Bağ';
const IMPORT_NAME_MAX = 120;

/** One broken cell of `details.errors` (BE `RowError`): the rule's stable code and the field of the record. */
export type ImportRowError = {
  line: number;
  column: string;
  code: string;
  field: string;
  message: string;
};
export type ImportSkip = { line: number; name: string; reason: 'EXISTS' | 'OTHER_FARM' };

/** What is wrong with a name cell (BE import-sheet.service.ts `nameProblem`, `refuseRepeats`). */
export function nameProblems(name: string, repeated: boolean): { code: string; message: string }[] {
  const problems: { code: string; message: string }[] = [];
  if (name === '') problems.push({ code: 'NAME_EMPTY', message: 'The row has a name' });
  else if (name.length < 2) {
    problems.push({ code: 'NAME_SHORT', message: 'A name of at least 2 characters' });
  } else if (name.length > IMPORT_NAME_MAX) {
    problems.push({
      code: 'NAME_LONG',
      message: `A name of at most ${String(IMPORT_NAME_MAX)} characters`,
    });
  }
  if (name !== '' && repeated) {
    problems.push({ code: 'NAME_REPEATED', message: 'An earlier line has this name' });
  }
  return problems;
}

/** Each list of an import answer in line order (BE `settle`). */
export const byLine = <T extends { line: number }>(rows: readonly T[]) =>
  rows.toSorted((a, b) => a.line - b.line);

/** 422 `IM-rows`: every broken cell and the lines the same file would skip; nothing written. */
export const rowsRefusal = (errors: readonly ImportRowError[], skipped: readonly ImportSkip[]) =>
  apiError(422, 'VALIDATION', `${String(errors.length)} row(s) break a rule; nothing was written`, {
    rule: 'IM-rows',
    details: { errors: byLine(errors), skipped: byLine(skipped) },
  });

/**
 * BR-96, BR-99, BR-101, BR-103 (owner Q651 a, Q658 a): the party and catalogue imports take the «Bağ» column of a «Bütün
 * bağlar» export after the template's columns. A row whose «Bağ» names another orchard of the organisation, the caller's
 * or not (name key, Z-18), is skipped OTHER_FARM, unchecked; an empty cell is the picked orchard's; a name no orchard has
 * is a row error on «Bağ», the row's other cells unchecked (BE import-sheet.service.ts `ownRows`).
 * The kept records go on without the column, so the planner reads the template as before; a file without the column
 * passes as it is. A line with another cell count than the header is `IM-format`.
 */
export function farmScopedRecords(
  records: { line: number; cells: string[] }[],
  width: number,
  farmId: string,
  farms: readonly { id: string; name: string }[],
):
  | { refusal: ReturnType<typeof importFormat> }
  | {
      records: { line: number; cells: string[] }[];
      other: ImportSkip[];
      errors: ImportRowError[];
    } {
  const head = records[0]?.cells.map((cell) => cell.trim()) ?? [];
  if (head.length !== width + 1 || head.at(-1) !== FARM_COLUMN) {
    return { records, other: [], errors: [] };
  }
  const kept: { line: number; cells: string[] }[] = [];
  const other: ImportSkip[] = [];
  const errors: ImportRowError[] = [];
  // The mock's organisation: the demo orchards, or the caller's own when the picked one is outside them.
  const named = FARMS.some((item) => item.id === farmId) ? [...farms, ...FARMS] : farms;
  for (const [index, record] of records.entries()) {
    const cells = record.cells.slice(0, width);
    const farmName = record.cells.at(-1)?.trim() ?? '';
    if (record.cells.every((cell) => cell.trim() === '')) continue;
    if (record.cells.length !== head.length) {
      return {
        refusal: importFormat(
          record.line,
          `The line has ${record.cells.length} cells; the header has ${head.length}`,
        ),
      };
    }
    const farm = named.find((item) => nameKey(item.name) === nameKey(farmName));
    if (index > 0 && farmName !== '' && !farm) {
      errors.push({
        line: record.line,
        column: FARM_COLUMN,
        code: 'FARM_UNKNOWN',
        field: 'farmId',
        message: 'No farm has this name',
      });
    } else if (index > 0 && farm && farm.id !== farmId) {
      other.push({ line: record.line, name: cells[0]?.trim() ?? '', reason: 'OTHER_FARM' });
    } else kept.push({ line: record.line, cells });
  }
  return { records: kept, other, errors };
}

/**
 * The party import as the backend runs it (BE:src/modules/imports/services/party-import.service.ts): the template
 * header with an optional «Bağ», else 422 `IM-format`; every row checked first (name 2 .. 120, an earlier line's name, a
 * customer's «Növ», the phone, texts at most 200, a name a party of another type holds), all broken cells under 422
 * `IM-rows`; a name a party of the type holds is skipped EXISTS. Names compare on the backend name key (Z-18).
 */
function planImport(
  { farmId, csv, partyType }: z.infer<typeof importSchema>,
  farms: readonly { id: string; name: string }[],
) {
  const capped = importCapRefusal(csv);
  if (capped) return { refusal: capped };
  const parsed = csvRecords(csv.startsWith('\uFEFF') ? csv.slice(1) : csv);
  if (!parsed) return { refusal: importFormat(1, 'A quoted cell is never closed') };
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
  const rows: { line: number; cells: Record<string, string>; legalForm: Party['legalForm'] }[] = [];
  const seen = new Set<string>();
  const holderOf = (name: string) =>
    db.parties.find((party) => party.farmId === farmId && nameKey(party.name) === nameKey(name));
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
    const cells = Object.fromEntries(
      IMPORT_HEADER.map((column, index) => [column, (record.cells[index] ?? '').trim()]),
    );
    const refuse = (column: string, field: string, code: string, message: string) =>
      errors.push({ line, column, code, field, message });
    const name = cells.Ad ?? '';
    for (const { code, message } of nameProblems(name, seen.has(nameKey(name)))) {
      refuse('Ad', 'name', code, message);
    }
    seen.add(nameKey(name));
    const kind = cells['Növ'] ?? '';
    const legalForm = kind ? IMPORT_KINDS[nameKey(kind)] : undefined;
    if (partyType === 'CUSTOMER' && kind && !legalForm) {
      refuse('Növ', 'legalForm', 'NOV_INVALID', 'Fiziki or Hüquqi, or empty');
    }
    const text = (column: string, field: string) => {
      if ((cells[column] ?? '').length > TEXT_MAX) {
        refuse(column, field, 'TEXT_LONG', `At most ${String(TEXT_MAX)} characters`);
      }
    };
    if (partyType === 'SUPPLIER') text('Növ', 'category');
    const phone = cells.Telefon ?? '';
    if (phone && !(IMPORT_PHONE.test(phone) && phone.replace(/\D/g, '').length >= 5)) {
      refuse(
        'Telefon',
        'phone',
        'PHONE_INVALID',
        'Digits, +, spaces, ( ) and - only: at least 5 digits, at most 20 characters',
      );
    }
    text('Ünvan', 'address');
    text('VÖEN', 'taxId');
    text('Qeyd', 'note');
    const holder = holderOf(name);
    if (holder && holder.type !== partyType) {
      refuse('Ad', 'name', 'NAME_TAKEN', 'A party of another type on this farm has this name');
    }
    if (errors.some((error) => error.line === line)) continue;
    rows.push({
      line,
      cells,
      legalForm: partyType === 'CUSTOMER' ? (legalForm ?? null) : null,
    });
  }
  const skipped: ImportSkip[] = [...scope.other];
  const fresh = rows.filter((row) => {
    const name = row.cells.Ad ?? '';
    const exists = holderOf(name) !== undefined;
    if (exists) skipped.push({ line: row.line, name, reason: 'EXISTS' });
    return !exists;
  });
  if (errors.length) return { refusal: rowsRefusal(errors, skipped) };
  return { fresh, skipped: byLine(skipped) };
}

const EXPORT_NAMES = {
  CUSTOMER: 'customers',
  SUPPLIER: 'suppliers',
  LANDOWNER: 'landowners',
} as const;
const LEGAL_FORMS = { INDIVIDUAL: 'Fiziki', LEGAL: 'Hüquqi' } as const;
/** `dsh` (P:14290): trimmed, «—» = empty, any other text as stored. */
const cell = (value: string | null) => {
  const trimmed = (value ?? '').trim();
  return trimmed === '—' ? '' : trimmed;
};

/**
 * AN-199 (`_regExGo` P:14289-14321 with the owner answers): the tab's parties of the orchards in scope, active or not,
 * in creation order; the import template's columns (landowners without «Növ», Q165 b) + «Mənbə» «import / əlavə ·
 * {orchard}» (Q170 b) + «Status»; formula-like cells guarded (AN-195, Q169 a).
 */
function partyExportRows(type: Party['type'], farms: readonly { id: string; name: string }[]) {
  const head = ['Ad', 'Növ', 'Telefon', 'Ünvan', 'VÖEN', 'Qeyd', 'Mənbə', 'Status'];
  const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name ?? '';
  const body = db.parties
    .filter((party) => party.type === type && farms.some((farm) => farm.id === party.farmId))
    .map((party) => [
      party.name,
      type === 'CUSTOMER'
        ? party.legalForm
          ? LEGAL_FORMS[party.legalForm]
          : ''
        : cell(party.category),
      cell(party.phone),
      cell(party.address),
      cell(party.taxId),
      cell(party.note),
      `${party.source === 'IMPORT' ? 'import' : 'əlavə'} · ${farmName(party.farmId)}`,
      party.active ? 'aktiv' : 'deaktiv',
    ]);
  const noKind = type === 'LANDOWNER' ? 1 : -1;
  return [head, ...body].map((line) =>
    line.filter((_, index) => index !== noKind).map(formulaSafe),
  );
}

/**
 * The orchard's tara a party holds, in milli-units over every tara type (BE `taraHeldMilli`, W6): the mock's tara
 * ledger names a party location by its name (`p:{name}`).
 */
function taraHeldMilli(party: Party) {
  const calc = taraCalc(db.taraMoves, db.taraTypes);
  return db.taraTypes.reduce(
    (sum, type) => sum + calc.ownAt(`p:${party.name}`, type.id, [party.farmId]),
    0,
  );
}

/** The backend's `q` maximum (openapi `GET /v1/parties` q 1 .. 100). */
const Q_MAX = 100;

/** The row of every answer but the list: no `balance` (openapi: on the list rows only). */
function card(party: Party): Party {
  const { balance: _balance, ...row } = party;
  return row;
}
/** The list row: the balance from the ledger (AN-2, owner Q510 a), left out for a caller who sees no money. */
const served = (party: Party, money: boolean): Party =>
  money ? { ...party, balance: ledgerOf(party).balance } : card(party);

export const partiesHandlers = [
  // AN-199: the party list file of one tab; no `farmId` = «Bütün bağlar», every orchard the user holds. A read: every
  // Reyestr reader (owner Q131 b); the audit line «Reyestr · ixrac» is the backend's (P:14321).
  http.get(`${base}/export`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const type = partyTypeSchema.safeParse(new URL(request.url).searchParams.get('type'));
    if (!type.success) return apiError(422, 'VALIDATION', 'Unknown party type');
    const farms = heldFarmsOf(request);
    if (!farms) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const rows = partyExportRows(type.data, farms);
    return ok({
      fileName: `agri-reyestr-${EXPORT_NAMES[type.data]}-${todayIso()}.csv`,
      content: csvText(rows),
      rowCount: rows.length - 1,
    });
  }),

  http.get(`${base}/:id/summary`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === params.id && item.farmId === farmId);
    if (!party) return apiError(404, 'NOT_FOUND', 'Party not found');
    return ok(summaryOf(party));
  }),

  http.get(`${base}/:id/delete-impact`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS, { toggle: 'registry.DELETE' });
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === params.id && item.farmId === farmId);
    if (!party) return apiError(404, 'NOT_FOUND', 'Party not found');
    return ok(impactOf(party));
  }),

  // The backend's card (openapi `GET /v1/parties/{id}`): another farm's party is a 404.
  http.get(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === params.id && item.farmId === farmId);
    return party ? ok(card(party)) : apiError(404, 'NOT_FOUND', 'Party not found');
  }),

  http.get(base, async ({ request }) => {
    const params = new URL(request.url).searchParams;
    // The tenure card names its landowner (`ownerName`, BW8e2): the Aqronom no longer reads landowners here. A role
    // raised to Maliyyə «Baxır» reads them for that screen (BG1b G-28).
    const denied = await guardFinanceRead(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    // No farm = «Bütün bağlar»: every orchard the user holds (AN-5, P:9627, P:9803).
    const asked = USERS.flatMap((user) => user.farms).find((farm) => farm.id === farmId);
    const farms = farmId ? (asked ? [asked] : []) : (heldFarmsOf(request) ?? []);
    // Every demo farm, also the ones outside FARMS (yeni@ Test Bağı, sezon@ orchards): an empty registry, not a 404.
    if (farmId && farms.length === 0) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const held = farms.map((farm) => farm.id);
    const labelOf = (id: string) =>
      farmId ? null : (farms.find((farm) => farm.id === id)?.name ?? null);

    const type = params.get('type');
    const q = params.get('q') ?? '';
    if (params.has('q') && (q.length < 1 || q.length > Q_MAX)) {
      return apiError(422, 'VALIDATION', 'q must have 1 to 100 characters');
    }
    const activeOnly = params.get('active') === 'true';
    const rows = db.parties
      .filter(
        (party) =>
          held.includes(party.farmId) &&
          // The finance mock's ledger copy of a paid employee (`ensureEmployeeParty`) is no registry party (BW8j7).
          (party.type as string) !== 'EMPLOYEE' &&
          (!type || party.type === type) &&
          (!activeOnly || party.active) &&
          matches(party, q, labelOf(party.farmId)),
      )
      // Ordered by name, like the backend (openapi; owner Q507 a: the creation order stays AN-7).
      .toSorted((a, b) => a.name.localeCompare(b.name, 'az'));
    const typed = params.get('similarTo');
    const listed = typed === null ? rows : similarTo(rows, typed, (party) => party.name);
    const money = seesMoney(request);
    return paged(
      listed.map((party) => served(party, money)),
      request,
    );
  }),

  http.post(base, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));

    const existingId = db.createdByClient.get(body.data.clientUuid);
    const existing = db.parties.find((party) => party.id === existingId);
    if (existing) return ok(card(existing), 201); // idempotent retry (3.0.5)
    const holder = duplicateOf(body.data);
    if (holder) return duplicateError(holder);

    const now = new Date().toISOString();
    const { clientUuid, ...fields } = body.data;
    const created: Party = {
      legalForm: null,
      category: null,
      phone: null,
      address: null,
      taxId: null,
      note: null,
      ...fields,
      id: `pty-${crypto.randomUUID()}`,
      active: true,
      balance: null,
      source: 'USER',
      createdAt: now,
      updatedAt: now,
    };
    db.createdByClient.set(clientUuid, created.id);
    db.parties = [...db.parties, created];
    return ok(card(created), 201);
  }),

  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = db.parties.find(
      (party) => party.id === params.id && party.farmId === body.data.farmId,
    );
    if (!current) return apiError(404, 'NOT_FOUND', 'Party not found');

    const { farmId, updatedAt, ...changes } = body.data;
    const next: Party = { ...current, ...changes, farmId, updatedAt: new Date().toISOString() };
    if (updatedAt === next.updatedAt) next.updatedAt = new Date(Date.now() + 1).toISOString();
    const holder = changes.name === undefined ? undefined : duplicateOf(next, current.id);
    if (holder) return duplicateError(holder);
    // The name clash answers before the token (BE party.service.ts `update`).
    if (current.updatedAt !== updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Party was changed by someone else');
    }
    if (next.name !== current.name) keepWrittenName(current.id, current.name);
    replaceParty(next);
    return ok(card(next));
  }),

  http.delete(`${base}/:id`, async ({ request, params }) => {
    const denied = await guard(request, DELETERS, { toggle: 'registry.DELETE' });
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const current = db.parties.find((party) => party.id === params.id && party.farmId === farmId);
    if (!current) return apiError(404, 'NOT_FOUND', 'Party not found');
    // BE party.service.ts:255-285: an open balance, then a fuel debt (no party fuel in the mock), then held tara, then
    // its open tara deposit over every farm (named only to a caller who sees money).
    const { balance } = ledgerOf(current);
    if (balance) {
      return apiError(422, 'VALIDATION', 'Open balance', {
        rule: '3.10.5-balance',
        details: { balance },
      });
    }
    const taraMilli = taraHeldMilli(current);
    if (taraMilli !== 0) {
      return apiError(422, 'VALIDATION', 'The party still holds the farm tara', {
        rule: '3.10.5-balance',
        details: { taraMilli },
      });
    }
    const openDeposit = taraCalc(db.taraMoves, db.taraTypes).depositAt(
      `p:${current.name}`,
      (userFromRequest(request)?.farms ?? []).map((farm) => farm.id),
    );
    if (openDeposit !== 0) {
      return apiError(422, 'VALIDATION', 'The farm still holds this party’s tara deposit', {
        rule: '3.10.5-balance',
        details: seesMoney(request) ? { openDeposit } : {},
      });
    }
    db.parties = db.parties.filter((party) => party.id !== current.id);
    db.deletedPartyNames.set(current.id, current.name);
    // The backend answers 200 with the row as deleted (openapi `DELETE /v1/parties/{id}`).
    return ok(card(current));
  }),

  // openapi `POST /v1/imports/parties`: a dry run reports, a write is all or nothing (owner Q160 b).
  http.post(importUrl, async ({ request }) => {
    const text = await request.text();
    const tooLarge = importBodyTooLarge(text);
    if (tooLarge) return tooLarge;
    const body = importSchema.safeParse(JSON.parse(text || 'null'));
    const denied = await guard(request, WRITERS, { farmId: body.data?.farmId });
    if (denied) return denied;
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const plan = planImport(body.data, userFromRequest(request)?.farms ?? []);
    if ('refusal' in plan) return plan.refusal;
    const { fresh, skipped } = plan;
    const dryRun = body.data.dryRun === true;
    if (dryRun || !fresh.length) return ok({ dryRun, created: fresh.length, skipped });
    const now = new Date().toISOString();
    const { farmId, partyType } = body.data;
    const orNull = (value: string | undefined) => value || null;
    const created = fresh.map(({ cells, legalForm }): Party => ({
      id: `pty-${crypto.randomUUID()}`,
      farmId,
      type: partyType,
      name: cells.Ad ?? '',
      legalForm,
      // «Növ» is the supplier's category (BE: every type's; the customer's goes to `legalForm`, BR-28).
      category: partyType === 'SUPPLIER' ? orNull(cells['Növ']) : null,
      phone: orNull(cells.Telefon),
      address: orNull(cells['Ünvan']),
      taxId: orNull(cells['VÖEN']),
      note: orNull(cells.Qeyd),
      active: true,
      balance: null,
      source: 'IMPORT',
      createdAt: now,
      updatedAt: now,
    }));
    db.parties = [...db.parties, ...created];
    return ok({ dryRun: false, created: created.length, skipped });
  }),
];
