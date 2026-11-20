import { http } from 'msw';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { partyTypeSchema, type Party } from '@/features/registry';
import { env } from '@/shared/config/env';
import { db, replaceParty } from '../db';
import { activeOpenings, allocate, partyItems } from '../finance';
import { USERS } from '../fixtures';
import { nameKey, similarTo } from '../names';
import { apiError, ok, paged } from '../respond';
import { askedFarmId, guard, heldFarmsOf, holdsFarm } from '../session';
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

const cellSchema = z.string().optional();
const importSchema = z.object({
  type: partyTypeSchema,
  farmId: z.string().min(1),
  dryRun: z.boolean(),
  rows: z.array(
    z.object({
      line: z.number().int(),
      name: cellSchema,
      nov: cellSchema,
      phone: cellSchema,
      addr: cellSchema,
      voen: cellSchema,
      note: cellSchema,
    }),
  ),
});
type ImportBody = z.infer<typeof importSchema>;

// The form's limits (src/features/registry/schemas.ts): name 120 (owner Q168 a), phone 20.
const IMPORT_NAME_MAX = 120;
const IMPORT_PHONE_MAX = 20;
const IMPORT_PHONE = /^[+\d\s()-]+$/;
/** Customers' «Növ» (owner Q167 a, P:9491): either word in any Azerbaijani case, stored in this spelling. */
const IMPORT_KINDS: Record<string, { label: string; legalForm: 'INDIVIDUAL' | 'LEGAL' }> = {
  fiziki: { label: 'Fiziki', legalForm: 'INDIVIDUAL' },
  hüquqi: { label: 'Hüquqi', legalForm: 'LEGAL' },
};

/**
 * The import dry run (AN-197, prototype rules P:9485-9497 with the owner answers): per row the name length, a folded
 * name earlier in the file (also an earlier error row), customers' «Növ», the phone, then the orchard's parties by the
 * form's name rule (Q168 a): the same type = existing, skipped (Q160 b); another type = an error.
 */
function planImport({ type, farmId, rows }: ImportBody) {
  const seen = new Set<string>();
  const planned = rows.map((row) => {
    const [name, nov, phone, addr, voen, note] = [
      row.name,
      row.nov,
      row.phone,
      row.addr,
      row.voen,
      row.note,
    ].map((value) => (value ?? '').trim()) as [string, string, string, string, string, string];
    const kind = type === 'CUSTOMER' ? IMPORT_KINDS[nov.toLocaleLowerCase('az')] : undefined;
    const values = {
      name,
      ...(type === 'LANDOWNER' ? {} : { nov: kind?.label ?? nov }),
      phone,
      addr,
      voen,
      note,
    };
    const key = nameKey(name);
    const existing = db.parties.find(
      (party) => party.farmId === farmId && nameKey(party.name) === key,
    );
    const error = (() => {
      if (name.length < 2) return { code: 'NAME_SHORT', value: name } as const;
      if (name.length > IMPORT_NAME_MAX) return { code: 'NAME_LONG', value: name } as const;
      const repeated = seen.has(key);
      seen.add(key);
      if (repeated) return { code: 'DUPLICATE_IN_FILE', value: name } as const;
      if (type === 'CUSTOMER' && nov && !kind) return { code: 'KIND_INVALID', value: nov } as const;
      const digits = phone.replace(/\D/g, '').length;
      if (phone && (!IMPORT_PHONE.test(phone) || digits < 5 || phone.length > IMPORT_PHONE_MAX)) {
        return { code: 'PHONE_INVALID', value: phone } as const;
      }
      if (existing && existing.type !== type) return { code: 'NAME_TAKEN', value: name } as const;
      return null;
    })();
    const status = error ? 'ERROR' : existing ? 'UNCHANGED' : 'NEW';
    return {
      line: row.line,
      status,
      error,
      values,
      kind,
      fields: { name, nov, phone, addr, voen, note },
    };
  });
  const count = (status: string) => planned.filter((row) => row.status === status).length;
  const counts = { new: count('NEW'), unchanged: count('UNCHANGED'), error: count('ERROR') };
  return {
    planned,
    // All or nothing (owner Q160 b): one error row and «Yaz» writes nothing.
    counts: { ...counts, writable: counts.error > 0 ? 0 : counts.new },
  };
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

/** The backend's `q` minimum (openapi `GET /v1/parties` q minLength 2). */
const Q_MIN = 2;

/**
 * The list row: `PartyResponseDTO` plus the mock's BR-30 extras, the balance from the ledger (AN-2, owner Q510 a) and
 * `source` (AN-3); the real backend sends neither («—»).
 */
const served = (party: Party): Party => ({ ...party, balance: ledgerOf(party).balance });

export const partiesHandlers = [
  // AN-199: the party list file of one tab; no `farmId` = «Bütün bağlar», every orchard the user holds. A read: every
  // Reyestr reader (owner Q131 b); the audit line «Reyestr · ixrac» is the backend's (P:14321).
  http.get(`${base}/export`, ({ request }) => {
    const denied = guard(request, READERS);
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

  http.get(`${base}/:id/summary`, ({ request, params }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === params.id && item.farmId === farmId);
    if (!party) return apiError(404, 'NOT_FOUND', 'Party not found');
    return ok(summaryOf(party));
  }),

  http.get(`${base}/:id/delete-impact`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === params.id && item.farmId === farmId);
    if (!party) return apiError(404, 'NOT_FOUND', 'Party not found');
    return ok(impactOf(party));
  }),

  // The backend's card (openapi `GET /v1/parties/{id}`): another farm's party is a 404. `opening-balances` is the
  // finance mock's route until BW8c2 moves it to /v1/finance/opening-balances: passed on.
  http.get(`${base}/:id`, ({ request, params }) => {
    if (params.id === 'opening-balances') return undefined;
    const denied = guard(request, READERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const party = db.parties.find((item) => item.id === params.id && item.farmId === farmId);
    return party ? ok(served(party)) : apiError(404, 'NOT_FOUND', 'Party not found');
  }),

  http.get(base, ({ request }) => {
    const params = new URL(request.url).searchParams;
    // The Aqronom reads the landowner names of the land detail's tenure cell, not the registry (owner LND-27, AN-178).
    const denied = guard(
      request,
      params.get('type') === 'LANDOWNER' ? [...READERS, 'AGRONOMIST'] : READERS,
    );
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
    if (params.has('q') && q.length < Q_MIN) {
      return apiError(422, 'VALIDATION', 'q must be longer than or equal to 2 characters');
    }
    const activeOnly = params.get('active') === 'true';
    const rows = db.parties
      .filter(
        (party) =>
          held.includes(party.farmId) &&
          (!type || party.type === type) &&
          (!activeOnly || party.active) &&
          matches(party, q, labelOf(party.farmId)),
      )
      // Ordered by name, like the backend (openapi; owner Q507 a: the creation order stays AN-7).
      .toSorted((a, b) => a.name.localeCompare(b.name, 'az'));
    const typed = params.get('similarTo');
    const listed = typed === null ? rows : similarTo(rows, typed, (party) => party.name);
    return paged(listed.map(served), request);
  }),

  http.post(base, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));

    const existingId = db.createdByClient.get(body.data.clientUuid);
    const existing = db.parties.find((party) => party.id === existingId);
    if (existing) return ok(existing, 201); // idempotent retry (3.0.5)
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
    return ok(created, 201);
  }),

  http.patch(`${base}/:id`, async ({ request, params }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = updateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = db.parties.find(
      (party) => party.id === params.id && party.farmId === body.data.farmId,
    );
    if (!current) return apiError(404, 'NOT_FOUND', 'Party not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Party was changed by someone else');
    }

    const { farmId, updatedAt, ...changes } = body.data;
    const next: Party = { ...current, ...changes, farmId, updatedAt: new Date().toISOString() };
    if (updatedAt === next.updatedAt) next.updatedAt = new Date(Date.now() + 1).toISOString();
    const holder = changes.name === undefined ? undefined : duplicateOf(next, current.id);
    if (holder) return duplicateError(holder);
    replaceParty(next);
    return ok(served(next));
  }),

  http.delete(`${base}/:id`, ({ request, params }) => {
    const denied = guard(request, DELETERS);
    if (denied) return denied;
    const farmId = askedFarmId(request);
    const current = db.parties.find((party) => party.id === params.id && party.farmId === farmId);
    if (!current) return apiError(404, 'NOT_FOUND', 'Party not found');
    // BE party.service.ts:178-196: an open balance, then a fuel debt (no party fuel in the mock), then held tara.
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
    db.parties = db.parties.filter((party) => party.id !== current.id);
    // The backend answers 200 with the row as deleted (openapi `DELETE /v1/parties/{id}`).
    return ok(current);
  }),

  // AN-197 / AN-198: the party import. A dry run answers per row; a write re-runs the rules and is all or nothing.
  http.post(importUrl, async ({ request }) => {
    const denied = guard(request, WRITERS);
    if (denied) return denied;
    const body = importSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    if (!holdsFarm(request, body.data.farmId)) return apiError(404, 'NOT_FOUND', 'Farm not found');
    const { planned, counts } = planImport(body.data);
    if (body.data.dryRun) {
      return ok({
        rows: planned.map(({ line, status, error, values }) => ({ line, status, error, values })),
        counts,
      });
    }
    if (counts.error > 0) {
      return apiError(422, 'VALIDATION', 'Import has error rows', {
        rule: 'import-all-or-nothing',
        details: { lines: planned.filter((row) => row.error).map((row) => row.line) },
      });
    }
    const now = new Date().toISOString();
    const { farmId, type } = body.data;
    const orNull = (value: string) => value || null;
    const created = planned
      .filter((row) => row.status === 'NEW')
      .map(({ kind, fields }): Party => ({
        id: `pty-${crypto.randomUUID()}`,
        farmId,
        type,
        name: fields.name,
        legalForm: kind?.legalForm ?? null,
        category: type === 'SUPPLIER' ? orNull(fields.nov) : null,
        phone: orNull(fields.phone),
        address: orNull(fields.addr),
        taxId: orNull(fields.voen),
        note: orNull(fields.note),
        active: true,
        balance: null,
        source: 'IMPORT',
        createdAt: now,
        updatedAt: now,
      }));
    db.parties = [...db.parties, ...created];
    return ok({ created: created.length, skipped: counts.unchanged });
  }),
];
