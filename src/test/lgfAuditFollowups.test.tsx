import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { changeLine, detailParts, moduleLabel, searchKeys } from '@/features/audit';
import { instantOf } from '@/features/audit/window';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { logAudit } from '@/mocks/audit';
import { seedAttendanceDays } from '@/mocks/attendance';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney, formatNumber } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Group LGF (docs/inventory/drafts/lgf-audit-followups.md): the search words → codes (BR-123, mock only), the finance
// kind words and the field catalogue (BR-121, BR-125), the money mask of the mock journal, the capped counts and the
// file cap (BR-119, BR-124), and the LG gate round 2 nits R2-1 .. R2-4.

// The app runs on the mock here (`VITE_API_MOCKING=false` in the test env): the search keys go to the mock only.
const mutableEnv = env as { isApiMocking: boolean };
beforeEach(() => {
  mutableEnv.isApiMocking = true;
});
afterEach(() => {
  mutableEnv.isApiMocking = false;
});

const az = i18n.getFixedT('az');
const en = i18n.getFixedT('en');
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const FROM = '2000-01-01T00:00:00Z';
const FARMS = [{ id: 'f1', name: 'Quba Bağı' }];
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

type Row = Parameters<typeof changeLine>[0];
const entry = (patch: Partial<Row>, index = 1): Row => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  occurredAt: '2026-12-01T08:00:00.000Z',
  actorKind: 'USER',
  actorId: null,
  actorName: 'Elçin Şəfa',
  actorRole: 'OWNER',
  farmId: null,
  sourceModule: 'finance',
  sourceEntityId: null,
  operation: 'fin_event_recorded',
  diff: [],
  reason: null,
  docNo: null,
  errorCode: null,
  rule: null,
  names: {},
  namesApproximate: false,
  ...patch,
});

const user = (email: string) => USERS.find((item) => item.email === email)!;
async function call(email: string, method: string, path: string, body?: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user(email).id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    status: response.status,
    body: (await response.json()) as {
      data: never;
      meta: Record<string, unknown>;
      error: { rule?: string; details?: unknown };
    },
  };
}
type JournalRow = Row & { sourceEntityId: string | null };
const journal = async (email: string, extra = '') =>
  (await call(email, 'GET', `/audit?from=${encodeURIComponent(FROM)}&limit=100${extra}`)).body
    .data as JournalRow[];
/** Every row of the reader's journal, page by page. */
async function wholeJournal(email: string, extra = '') {
  const rows: JournalRow[] = [];
  for (let page = 1; ; page += 1) {
    const read = await call(
      email,
      'GET',
      `/audit?from=${encodeURIComponent(FROM)}&limit=100&page=${String(page)}${extra}`,
    );
    rows.push(...(read.body.data as JournalRow[]));
    if (page * 100 >= (read.body.meta.total as number)) return rows;
  }
}

function open(email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(MODULE_PATHS.audit);
}
const searchBox = () => screen.getByRole('textbox', { name: az('audit.search') });
const params = (url: string) => new URL(url).searchParams;
const countChip = () => screen.findByText(/^[\d\s]+\+? \/ \S+(\s\S+)? qeyd/);

function serve(rows: Row[], meta: Record<string, unknown> = {}) {
  server.use(
    http.get(`${v1}/audit`, () =>
      HttpResponse.json({
        data: rows,
        meta: {
          requestId: 'r',
          page: 1,
          limit: 50,
          total: rows.length,
          totalCapped: false,
          ...meta,
        },
      }),
    ),
  );
}

describe('LGF1 search words → codes (BR-123)', () => {
  // Gate LGF + MX G-3 added the field and value words (`qField`, `qValue`): «giriş» is also «Son giriş» (lastLoginAt).
  const none = { qField: [], qValue: [] };
  test('T1 module and operation words add their codes, any i / İ case', () => {
    expect(searchKeys('giriş')).toEqual({
      qModule: ['auth'],
      qOperation: ['login'],
      qField: ['lastLoginAt'],
      qValue: [],
    });
    expect(searchKeys('GİRİŞ')).toEqual({
      qModule: ['auth'],
      qOperation: ['login'],
      qField: ['lastLoginAt'],
      qValue: [],
    });
    expect(searchKeys('yaradıldı')).toEqual({
      qModule: [],
      qOperation: ['created', 'planned', 'transfer'],
      ...none,
    });
    expect(searchKeys('Reyestr')).toEqual({ qModule: ['registry'], qOperation: [], ...none });
    expect(searchKeys('Bağlar')).toEqual({ qModule: ['land'], qOperation: [], ...none });
    // Owner Q716 b: `tenure` reads «Mülkiyyət / İcarə».
    expect(searchKeys('İcarə')).toEqual({ qModule: ['tenure'], qOperation: [], ...none });
    expect(searchKeys('rədd')).toEqual({ qModule: [], qOperation: ['forbidden'], ...none });
    expect(searchKeys('sahib')).toEqual({ qModule: [], qOperation: [], ...none });
  });

  test('T2 the English words count too', () => {
    expect(searchKeys('Sign-in')).toEqual({
      qModule: ['auth'],
      qOperation: [],
      qField: ['lastLoginAt'],
      qValue: [],
    });
    expect(searchKeys('signed in')).toEqual({ qModule: [], qOperation: ['login'], ...none });
    expect(searchKeys('refused')).toEqual({ qModule: [], qOperation: ['forbidden'], ...none });
    expect(searchKeys('Lease')).toEqual({ qModule: ['tenure'], qOperation: [], ...none });
  });

  test('T3 a typed day, minute or month is sent as its instants in the browser zone; no such day adds none', () => {
    expect(searchKeys('03.12.2026')).toEqual({
      qModule: [],
      qOperation: [],
      ...none,
      qFrom: instantOf('2026-12-03', 'start'),
      qTo: instantOf('2026-12-03', 'end'),
    });
    const zone = instantOf('2026-12-03', 'start').slice(-6);
    expect(searchKeys('03.12.2026 14:49')).toMatchObject({
      qFrom: `2026-12-03T14:49:00${zone}`,
      qTo: `2026-12-03T14:49:59.999${zone}`,
    });
    expect(searchKeys('12.2026')).toMatchObject({
      qFrom: instantOf('2026-12-01', 'start'),
      qTo: instantOf('2026-12-31', 'end'),
    });
    expect(searchKeys('31.02.2026')).toEqual({ qModule: [], qOperation: [], ...none });
  });

  test('T1b the journal read carries the keys next to q (mock)', async () => {
    serve([entry({})]);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await screen.findByRole('table');
    fireEvent.change(searchBox(), { target: { value: 'giriş' } });
    await waitFor(() => expect(reads.some((url) => params(url).get('q') === 'giriş')).toBe(true));
    const read = params(reads.find((url) => params(url).get('q') === 'giriş')!);
    expect(read.getAll('qModule')).toEqual(['auth']);
    expect(read.getAll('qOperation')).toEqual(['login']);
    expect(read.has('qFrom')).toBe(false);
  });

  test('T4 on the real backend the search sends q alone', async () => {
    mutableEnv.isApiMocking = false;
    serve([entry({})]);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await screen.findByRole('table');
    fireEvent.change(searchBox(), { target: { value: 'giriş' } });
    await waitFor(() => expect(reads.some((url) => params(url).get('q') === 'giriş')).toBe(true));
    const read = params(reads.find((url) => params(url).get('q') === 'giriş')!);
    expect(read.has('qModule')).toBe(false);
    expect(read.has('qOperation')).toBe(false);
  });

  test('T5 the journal file is asked with the same keys (mock)', async () => {
    serve([entry({})]);
    const previews = recordRequests('GET', '/v1/exports/preview');
    const { user: actor } = open();
    await screen.findByRole('table');
    fireEvent.change(searchBox(), { target: { value: 'giriş' } });
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: az('audit.search') })).toHaveValue('giriş'),
    );
    await new Promise((resolve) => setTimeout(resolve, 400));
    await actor.click(await screen.findByRole('button', { name: az('audit.export') }));
    const drawer = within(await screen.findByRole('dialog', { name: az('exports.title') }));
    await actor.selectOptions(drawer.getByRole('combobox'), 'audit');
    await waitFor(() =>
      expect(previews.some((url) => params(url).get('type') === 'audit')).toBe(true),
    );
    const preview = params(previews.find((url) => params(url).get('type') === 'audit')!);
    expect(preview.get('q')).toBe('giriş');
    expect(preview.getAll('qModule')).toEqual(['auth']);
    expect(preview.getAll('qOperation')).toEqual(['login']);
  });

  test('T6 the mock ORs the keys with the text, matches docNo and reason, folds i / İ', async () => {
    const all = await wholeJournal(SAHIB);
    const planned = await wholeJournal(SAHIB, '&q=zzqq&qOperation=planned');
    expect(planned.length).toBeGreaterThan(0);
    expect(planned.length).toBe(all.filter((row) => row.operation.endsWith('_planned')).length);
    const registry = await wholeJournal(SAHIB, '&q=zzqq&qModule=registry');
    expect(registry.length).toBe(
      all.filter(
        (row) => row.sourceModule === 'registry' || row.sourceModule.startsWith('registry:'),
      ).length,
    );
    const withDoc = all.find((row) => row.docNo !== null && row.docNo.length >= 3)!;
    const byDoc = await wholeJournal(SAHIB, `&q=${encodeURIComponent(withDoc.docNo!)}`);
    expect(byDoc.map((row) => row.id)).toContain(withDoc.id);
    const withReason = all.find((row) => row.reason !== null && /[\p{L}]{4}/u.test(row.reason))!;
    const word = /[\p{L}]{4,}/u.exec(withReason.reason!)![0];
    expect(
      (await wholeJournal(SAHIB, `&q=${encodeURIComponent(word)}`)).map((row) => row.id),
    ).toContain(withReason.id);
    const upper = await wholeJournal(SAHIB, `&q=${encodeURIComponent('ELÇİN')}`);
    const lower = await wholeJournal(SAHIB, `&q=${encodeURIComponent('elçin')}`);
    expect(upper.length).toBeGreaterThan(0);
    expect(upper.map((row) => row.id)).toEqual(lower.map((row) => row.id));
    const at = all[0]!.occurredAt;
    const minute = (ms: number) => new Date(Date.parse(at) + ms).toISOString();
    const timed = await wholeJournal(
      SAHIB,
      `&q=zzqq&qFrom=${encodeURIComponent(minute(-60_000))}&qTo=${encodeURIComponent(minute(60_000))}`,
    );
    expect(timed.map((row) => row.id)).toContain(all[0]!.id);
    expect(
      timed.every((row) => Math.abs(Date.parse(row.occurredAt) - Date.parse(at)) <= 60_000),
    ).toBe(true);
  });

  test('T7 the mock refuses a key without q, half a range, a turned range and over 50 values', async () => {
    const base = `/audit?from=${encodeURIComponent(FROM)}`;
    const alone = await call(SAHIB, 'GET', `${base}&qModule=auth`);
    expect(alone.status).toBe(422);
    expect((alone.body.error.details as { field: string }[])[0]!.field).toBe('qModule');
    const half = await call(SAHIB, 'GET', `${base}&q=zzqq&qFrom=${encodeURIComponent(FROM)}`);
    expect(half.status).toBe(422);
    expect((half.body.error.details as { field: string }[])[0]!.field).toBe('qTo');
    const turned = await call(
      SAHIB,
      'GET',
      `${base}&q=zzqq&qFrom=${encodeURIComponent('2026-12-03T00:00:00Z')}&qTo=${encodeURIComponent('2026-12-01T00:00:00Z')}`,
    );
    expect(turned.status).toBe(422);
    expect(turned.body.error.rule).toBe('3.15.5-range');
    const many = Array.from({ length: 51 }, (_, index) => `&qModule=m${String(index)}`).join('');
    const tooMany = await call(SAHIB, 'GET', `${base}&q=zzqq${many}`);
    expect(tooMany.status).toBe(422);
    expect((tooMany.body.error.details as { field: string }[])[0]!.field).toBe('qModule');
  });
});

describe('LGF2 finance kinds, field catalogue, money mask (BR-121, BR-125)', () => {
  test('T8 the finance kind codes read Gəlir, Məsrəf, … in az and en; an unknown kind reads Maliyyə; the search finds them', () => {
    const codes = ['income', 'expense', 'capex', 'cash', 'cost', 'damage'].map(
      (kind) => `finance:${kind}`,
    );
    expect(codes.map((code) => moduleLabel(code, az))).toEqual([
      'Gəlir',
      'Məsrəf',
      'Sərmayə',
      'Kassa & Balanslar',
      'Maya',
      'Ziyan',
    ]);
    expect(codes.map((code) => moduleLabel(code, en))).toEqual([
      'Income',
      'Expense',
      'Capex',
      'Cash & Balances',
      'Cost',
      'Loss',
    ]);
    expect(moduleLabel('finance:other', az)).toBe('Maliyyə');
    expect(searchKeys('Məsrəf').qModule).toEqual(['finance:expense']);
  });

  test('T9 a field kind from the catalogue decides the value: money, int, enum word, an enum value without a word as sent', () => {
    const fields = [
      { module: 'finance', field: 'priceQepik', kind: 'money' },
      { module: 'finance', field: 'qty', kind: 'int' },
      { module: 'finance', field: 'status', kind: 'enum', values: ['ACTIVE', 'WEIRD'] },
    ];
    const row = entry({
      sourceModule: 'finance:expense',
      diff: [
        { field: 'priceQepik', old: 150_000, new: 160_000 },
        { field: 'qty', old: 12_000, new: 13_000 },
        { field: 'status', old: 'WEIRD', new: 'ACTIVE' },
      ],
    });
    expect(changeLine(row, az, FARMS, fields)).toBe(
      `priceQepik: ${formatMoney(150_000)} → ${formatMoney(160_000)} · qty: ${formatNumber(12_000)} → ${formatNumber(13_000)} · ${az('audit.fields.status')}: WEIRD → Aktiv`,
    );
    expect(detailParts(row, az, FARMS, fields).map((part) => part.value)).toEqual([
      `${formatMoney(150_000)} → ${formatMoney(160_000)}`,
      `${formatNumber(12_000)} → ${formatNumber(13_000)}`,
      'WEIRD → Aktiv',
    ]);
    // Without the catalogue: as today, the raw values.
    expect(changeLine(row, az, FARMS)).toBe(
      `priceQepik: 150000 → 160000 · qty: 12000 → 13000 · ${az('audit.fields.status')}: WEIRD → ACTIVE`,
    );
  });

  test('T10 the screen reads the catalogue once; a refused read keeps the raw text', async () => {
    const row = entry({ diff: [{ field: 'priceQepik', old: null, new: 150_000 }] });
    serve([row]);
    const reads = recordRequests('GET', '/v1/audit/fields');
    server.use(
      http.get(`${v1}/audit/fields`, () =>
        HttpResponse.json({ data: [{ module: 'finance', field: 'priceQepik', kind: 'money' }] }),
      ),
    );
    open();
    const table = await screen.findByRole('table');
    await waitFor(() =>
      expect(plain(table.textContent)).toContain(plain(`priceQepik: ${formatMoney(150_000)}`)),
    );
    expect(reads).toHaveLength(1);
  });

  test('T10b a 404 catalogue (the real backend today) leaves the value as sent', async () => {
    const row = entry({ diff: [{ field: 'priceQepik', old: null, new: 150_000 }] });
    serve([row]);
    server.use(
      http.get(`${v1}/audit/fields`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 }),
      ),
    );
    const reads = recordRequests('GET', '/v1/audit/fields');
    open();
    const table = await screen.findByRole('table');
    await waitFor(() => expect(plain(table.textContent)).toContain('priceQepik: 150000'));
    // A refused read is not asked again when the table mounts anew (live real backend: two 404s per visit).
    fireEvent.change(searchBox(), { target: { value: 'zzqq' } });
    await waitFor(() =>
      expect(plain(screen.getByRole('table').textContent)).toContain('priceQepik: 150000'),
    );
    await new Promise((resolve) => setTimeout(resolve, 500));
    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'Ətraflı bax' }));
    await screen.findByRole('dialog');
    expect(reads).toHaveLength(1);
  });

  test('T11 the mock leaves out money parts and lines[].amount for a reader without money on the row farm', async () => {
    const sahib = user(SAHIB);
    logAudit(sahib, {
      sourceModule: 'finance',
      operation: 'fin_event_recorded',
      farmId: 'f1',
      sourceEntityId: 'lgf-ev-1',
      diff: [
        { field: 'kind', old: null, new: 'EXPENSE' },
        { field: 'amount', old: null, new: 1_400_000 },
        { field: 'lines', old: null, new: [{ parcelId: 'p-1', amount: 1_400_000 }] },
      ],
    });
    const before = (await journal('muhasib@shoomla.az')).find(
      (row) => row.sourceEntityId === 'lgf-ev-1',
    )!;
    expect(before.diff.map((part) => part.field)).toEqual(['kind', 'amount', 'lines']);
    const stamp = async () =>
      (
        (await call(SAHIB, 'GET', '/roles?farmId=f1')).body.data as unknown as {
          role: string;
          updatedAt: string;
        }[]
      ).find((item) => item.role === 'ACCOUNTANT')!.updatedAt;
    // Owner rule Q611 (OA4): the money goes off only with Maliyyə at «Görmür».
    const down = await call(SAHIB, 'PUT', '/roles/ACCOUNTANT/modules/finance', {
      farmId: 'f1',
      level: 'NONE',
      updatedAt: await stamp(),
    });
    expect(down.status).toBe(200);
    const off = await call(SAHIB, 'PUT', '/roles/ACCOUNTANT/modules/finance/toggles/SEE_MONEY', {
      farmId: 'f1',
      on: false,
      updatedAt: await stamp(),
    });
    expect(off.status).toBe(200);
    // Q611: money off means Maliyyə «Görmür», so the finance row is not read at all (no amount reaches it).
    expect(
      (await journal('muhasib@shoomla.az')).find((row) => row.sourceEntityId === 'lgf-ev-1'),
    ).toBeUndefined();
    // The Sahib still sees money: unchanged.
    expect(
      (await journal(SAHIB)).find((row) => row.sourceEntityId === 'lgf-ev-1')!.diff,
    ).toHaveLength(3);
  });

  /** A finance row on f1 with a money part, then the Mühasib's money read turned off on f1 (gate R2-1, R2-2). */
  async function hiddenAmountRow() {
    logAudit(user(SAHIB), {
      sourceModule: 'finance',
      operation: 'fin_event_recorded',
      farmId: 'f1',
      sourceEntityId: 'lgf-ev-9',
      diff: [
        { field: 'kind', old: null, new: 'EXPENSE' },
        { field: 'amount', old: null, new: 9_876_543 },
        { field: 'lines', old: null, new: [{ parcelId: 'p-1', amount: 9_876_543 }] },
      ],
    });
    const stamp = async () =>
      (
        (await call(SAHIB, 'GET', '/roles?farmId=f1')).body.data as unknown as {
          role: string;
          updatedAt: string;
        }[]
      ).find((item) => item.role === 'ACCOUNTANT')!.updatedAt;
    // Owner rule Q611 (OA4): the money goes off only with Maliyyə at «Görmür».
    const down = await call(SAHIB, 'PUT', '/roles/ACCOUNTANT/modules/finance', {
      farmId: 'f1',
      level: 'NONE',
      updatedAt: await stamp(),
    });
    expect(down.status).toBe(200);
    const off = await call(SAHIB, 'PUT', '/roles/ACCOUNTANT/modules/finance/toggles/SEE_MONEY', {
      farmId: 'f1',
      on: false,
      updatedAt: await stamp(),
    });
    expect(off.status).toBe(200);
  }
  const found = async (email: string, extra: string) =>
    (await wholeJournal(email, extra)).some((row) => row.sourceEntityId === 'lgf-ev-9');

  test('T11b R2-1: the mock search matches the row as the reader gets it, so a hidden amount is not found', async () => {
    await hiddenAmountRow();
    const MUHASIB = 'muhasib@shoomla.az';
    // The Sahib sees the amount: found by the typed number and by the field code.
    expect(await found(SAHIB, '&q=9876543')).toBe(true);
    expect(await found(SAHIB, '&q=zzqq&qField=amount')).toBe(true);
    // The Mühasib does not see it on f1: neither the number nor the field code finds the row.
    expect(await found(MUHASIB, '&q=9876543')).toBe(false);
    expect(await found(MUHASIB, '&q=zzqq&qField=amount')).toBe(false);
    // Q611 (OA4): with money off its Maliyyə is «Görmür», so the finance row is not read by any part either.
    expect(await found(MUHASIB, '&q=zzqq&qField=kind')).toBe(false);
    expect(await found(MUHASIB, '&q=zzqq&qValue=EXPENSE')).toBe(false);
  });

  test('T11c R2-2: the audit file and its preview agree with the list: no amount of a farm without money read', async () => {
    await hiddenAmountRow();
    const MUHASIB = 'muhasib@shoomla.az';
    const query = `type=audit&from=${encodeURIComponent(FROM)}&to=${encodeURIComponent(new Date(Date.now() + 60_000).toISOString())}`;
    const file = async (email: string, extra = '') => {
      const response = await fetch(`${v1}/exports?${query}${extra}`, {
        headers: { Authorization: `Bearer ${issueSession(user(email).id).accessToken}` },
      });
      expect(response.status).toBe(200);
      return plain(await response.text());
    };
    const amount = plain(formatMoney(9_876_543));
    expect(await file(SAHIB)).toContain(amount);
    expect(await file(MUHASIB)).not.toContain(amount);
    // The preview count is the list count, both with the typed hidden number.
    const preview = async (email: string, extra: string) =>
      (await call(email, 'GET', `/exports/preview?${query}${extra}`)).body.data as unknown as {
        rowCount: number;
      };
    const list = async (email: string, extra: string) =>
      (await call(email, 'GET', `/audit?from=${encodeURIComponent(FROM)}&limit=1${extra}`)).body
        .meta.total;
    expect((await preview(MUHASIB, '&q=9876543')).rowCount).toBe(await list(MUHASIB, '&q=9876543'));
    expect((await preview(SAHIB, '&q=9876543')).rowCount).toBe(await list(SAHIB, '&q=9876543'));
    expect((await preview(MUHASIB, '&q=9876543')).rowCount).toBeLessThan(
      (await preview(SAHIB, '&q=9876543')).rowCount,
    );
  });
});

describe('LGF3 capped counts and the file cap (BR-119, BR-124)', () => {
  test('T12 the count reads totalAll, with «+» when capped', async () => {
    serve([entry({})], { total: 1, totalAll: 300 });
    open();
    expect(plain((await countChip()).textContent)).toBe('1 / 300 qeyd');
  });

  test('T12b a capped totalAll reads «10 000+»', async () => {
    serve([entry({})], { total: 1, totalAll: 10_000, totalAllCapped: true });
    open();
    expect(plain((await countChip()).textContent)).toBe('1 / 10 000+ qeyd');
  });

  test('T13 the mock sends the reader journal total with no filter, capped at 10 000', async () => {
    const filtered = await call(SAHIB, 'GET', `/audit?from=${encodeURIComponent(FROM)}&q=zzqq`);
    const whole = await call(SAHIB, 'GET', `/audit?from=${encodeURIComponent(FROM)}`);
    expect(filtered.body.meta.total).toBe(0);
    expect(filtered.body.meta.totalAll).toBe(whole.body.meta.total);
    expect(filtered.body.meta.totalAllCapped).toBe(false);
    const sahib = user(SAHIB);
    for (let index = 0; index < 10_001; index += 1)
      logAudit(sahib, { sourceModule: 'auth', operation: 'login', diff: [] });
    const capped = await call(SAHIB, 'GET', `/audit?q=zzqq`);
    expect(capped.body.meta).toMatchObject({ totalAll: 10_000, totalAllCapped: true });
  });

  test('T14 a capped preview reads «10 000+ sətir»; the file over the cap toasts its own message and keeps the drawer', async () => {
    serve([entry({})]);
    server.use(
      http.get(`${v1}/exports/preview`, () =>
        HttpResponse.json({ data: { rowCount: 10_000, rowCountCapped: true } }),
      ),
      http.get(`${v1}/exports`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'over',
              rule: '3.15.3-export-cap',
              details: { cap: 10_000 },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { user: actor } = open();
    await screen.findByRole('table');
    await actor.click(await screen.findByRole('button', { name: az('audit.export') }));
    const dialog = await screen.findByRole('dialog', { name: az('exports.title') });
    const drawer = within(dialog);
    await actor.selectOptions(drawer.getByRole('combobox'), 'audit');
    expect(plain((await drawer.findByText(/10\s000\+ sətir/)).textContent)).toBe(
      // The header orchard narrows the file (owner Q678 b, OA1).
      'Audit jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · 10 000+ sətir.',
    );
    await actor.click(drawer.getByRole('button', { name: az('exports.download') }));
    await waitFor(() =>
      expect(plain(document.body.textContent)).toContain(
        plain(az('exports.capped', { cap: formatNumber(10_000) })),
      ),
    );
    expect(screen.queryByText(az('exports.failed'))).toBeNull();
    expect(screen.getByRole('dialog', { name: az('exports.title') })).toBeInTheDocument();
    expect(drawer.getByRole('button', { name: az('exports.download') })).toBeEnabled();
  });

  test('T15 the mock caps the preview and refuses a file over 10 000 rows', async () => {
    const sahib = user(SAHIB);
    for (let index = 0; index < 10_001; index += 1)
      logAudit(sahib, { sourceModule: 'auth', operation: 'login', diff: [] });
    const query = `type=audit&from=${encodeURIComponent(FROM)}&to=${encodeURIComponent(new Date(Date.now() + 60_000).toISOString())}`;
    const preview = await call(SAHIB, 'GET', `/exports/preview?${query}`);
    expect(preview.body.data).toEqual({ rowCount: 10_000, rowCountCapped: true });
    const file = await call(SAHIB, 'GET', `/exports?${query}`);
    expect(file.status).toBe(422);
    expect(file.body.error.details).toEqual({ cap: 10_000 });
  });
});

describe('LGF4 gate round 2 nits', () => {
  test('T16 R2-1: the seed never approves a day later than now', () => {
    vi.useFakeTimers({ now: new Date(`${todayIso()}T05:00:00Z`), toFake: ['Date'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const days = seedAttendanceDays();
    expect(days.some((day) => day.day === todayIso() && day.approvedAt !== null)).toBe(true);
    for (const day of days)
      if (day.approvedAt !== null)
        expect(Date.parse(day.approvedAt)).toBeLessThanOrEqual(Date.now());
  });

  test('T17 R2-2: settings:farm rows reach every reader of the farm, report rows the Menecer', async () => {
    const sahib = user(SAHIB);
    logAudit(sahib, {
      sourceModule: 'settings:farm',
      operation: 'period_locked',
      farmId: 'f1',
      sourceEntityId: 'lgf-lock',
      diff: [],
    });
    logAudit(sahib, {
      sourceModule: 'report',
      operation: 'audit_exported',
      sourceEntityId: 'lgf-report',
      diff: [],
    });
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az'])
      expect((await journal(email)).map((row) => row.sourceEntityId)).toContain('lgf-lock');
    expect((await journal('menecer@shoomla.az')).map((row) => row.sourceEntityId)).toContain(
      'lgf-report',
    );
  });

  test('T18 R2-3: a deleted party keeps its create row and its delete row carries the old values', async () => {
    const created = await call(SAHIB, 'POST', '/parties', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      type: 'SUPPLIER',
      name: 'LGF silinən',
    });
    expect(created.status).toBe(201);
    const party = created.body.data as { id: string };
    const removed = await call(SAHIB, 'DELETE', `/parties/${party.id}?farmId=f1`);
    expect(removed.status).toBe(200);
    const rows = (await journal(SAHIB)).filter((row) => row.sourceEntityId === party.id);
    expect(rows.map((row) => row.operation).sort()).toEqual(['party_created', 'party_deleted']);
    const deleted = rows.find((row) => row.operation === 'party_deleted')!;
    expect(deleted.diff).toContainEqual({ field: 'name', old: 'LGF silinən', new: null });
    expect(deleted.diff).toContainEqual({ field: 'type', old: 'SUPPLIER', new: null });
    expect(deleted.diff.map((part) => part.field)).toEqual([
      'name',
      'type',
      'legalForm',
      'category',
      'phone',
      'address',
      'taxId',
      'note',
      'active',
    ]);
  });

  test('T19 R2-4: the line leaves out a part whose old and new are both empty, as the detail does', () => {
    const row = entry({
      sourceModule: 'field-work',
      operation: 'work_entry_planned',
      diff: [
        { field: 'parcelId', old: null, new: null },
        { field: 'note', old: null, new: 'Budama' },
        { field: 'rowRanges', old: null, new: null },
      ],
    });
    expect(changeLine(row, az, FARMS)).toBe(`— → ${az('audit.fields.note')}: Budama`);
    const update = entry({
      diff: [
        { field: 'note', old: null, new: null },
        { field: 'status', old: 'PENDING', new: 'CANCELLED' },
      ],
    });
    expect(changeLine(update, az, FARMS)).toBe(`${az('audit.fields.status')}: PENDING → CANCELLED`);
  });
});
