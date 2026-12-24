import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { onTestFinished } from 'vitest';
import {
  changeLine,
  fold,
  moduleLabel,
  operationBadge,
  searchKeys,
  type AuditField,
} from '@/features/audit';
import { searchQuery } from '@/features/audit/api/auditApi';
import { instantOf } from '@/features/audit/window';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { AUDIT_FIELDS } from '@/mocks/auditFields';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests } from './requests';

// The round 1 fixes of the LGF + MX group gate (docs/inventory/gates/lgf-mx-group.md): G-1 the field catalogue is read
// once per session, G-2 the mock audit file words values as the table, G-3 the search finds a row by its field and
// value words (BR-123 `qField` / `qValue`), G-4 the task norm toast from the `mutateAsync` promise, G-6 the
// date patterns anchored.

vi.setConfig({ testTimeout: 30_000 });

const az = i18n.getFixedT('az');
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const FROM = '2000-01-01T00:00:00Z';
const fields = AUDIT_FIELDS as readonly AuditField[];

const user = (email: string) => USERS.find((item) => item.email === email)!;
async function call(email: string, path: string) {
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user(email).id).accessToken}` },
  });
  return (await response.json()) as { data: never; meta: Record<string, unknown> };
}
type Row = Parameters<typeof changeLine>[0];
async function wholeJournal(email: string, extra = '') {
  const rows: Row[] = [];
  for (let page = 1; ; page += 1) {
    const read = await call(
      email,
      `/audit?from=${encodeURIComponent(FROM)}&limit=100&page=${String(page)}${extra}`,
    );
    rows.push(...(read.data as Row[]));
    if (page * 100 >= (read.meta.total as number)) return rows;
  }
}

function open() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  return renderApp(MODULE_PATHS.audit);
}

describe('G-1 the field catalogue is read once per session', () => {
  test('R1-1 drawer cancel, a file and a mutation success send no second /v1/audit/fields', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const anchor = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    onTestFinished(() => {
      anchor.mockRestore();
    });
    const catalogue = recordRequests('GET', '/v1/audit/fields');
    const lists = recordRequests('GET', /\/v1\/audit$/);
    const { user: actor, queryClient } = open();
    await screen.findByRole('table');
    await waitFor(() => expect(catalogue).toHaveLength(1));
    const settle = async () => {
      const before = lists.length;
      await waitFor(() => expect(lists.length).toBeGreaterThan(before));
      await new Promise((resolve) => setTimeout(resolve, 300));
    };

    // «Ləğv et»
    await actor.click(await screen.findByRole('button', { name: az('audit.export') }));
    let drawer = within(await screen.findByRole('dialog', { name: az('exports.title') }));
    let reread = settle();
    await actor.click(drawer.getByRole('button', { name: az('exports.cancel') }));
    await reread;
    expect(catalogue).toHaveLength(1);

    // After a file
    await actor.click(await screen.findByRole('button', { name: az('audit.export') }));
    drawer = within(await screen.findByRole('dialog', { name: az('exports.title') }));
    await actor.selectOptions(drawer.getByRole('combobox'), 'audit');
    reread = settle();
    await actor.click(drawer.getByRole('button', { name: az('exports.download') }));
    expect(await screen.findByText(az('exports.done'))).toBeInTheDocument();
    await reread;
    expect(catalogue).toHaveLength(1);

    // A mutation success (the global MutationCache invalidates the audit root)
    reread = settle();
    await queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => Promise.resolve(1) })
      .execute(undefined);
    await reread;
    expect(catalogue).toHaveLength(1);
  });
});

describe('G-2 the mock audit file words values as the table', () => {
  test('R1-2 every file cell «Dəyişiklik» equals the table line with the catalogue', async () => {
    const rows = await wholeJournal(SAHIB);
    const farms = user(SAHIB).farms;
    const pending = rows.find((row) => row.diff.some((part) => part.old === 'PENDING'))!;
    expect(pending).toBeDefined();
    const file = await call(SAHIB, `/exports?type=audit&from=${encodeURIComponent(FROM)}`);
    const content = (file.data as { content: string }).content;
    expect(content).toContain(changeLine(pending, az, farms, fields));
    expect(content).toContain('Status: Gözləyir');
    expect(content).not.toMatch(/Status: (PENDING|CONFIRMED|CANCELLED|VOID)\b/);
    expect(content).not.toMatch(/Növ: (INCOME|EXPENSE|CAPEX)\b/);
  });
});

describe('G-3 the search finds a row by its field and value words (BR-123 qField / qValue)', () => {
  test('R1-3 field words add qField, enum value words add qValue', () => {
    expect(searchKeys('Gözləyir')).toMatchObject({ qField: [], qValue: ['PENDING'] });
    expect(searchKeys('Məbləğ')).toMatchObject({
      qField: ['amount', 'systemAmount', 'countedAmount', 'unassignedAmount'],
      qValue: [],
    });
    expect(searchKeys('Sərmayə')).toMatchObject({
      qModule: ['finance:capex'],
      qValue: ['CAPEX'],
    });
    expect(searchKeys('təsdiqləndi')).toMatchObject({
      qOperation: ['approved'],
      qValue: ['CONFIRMED'],
    });
    expect(searchKeys('ləğv edildi').qValue).toEqual(['CANCELLED', 'VOID']);
    expect(searchKeys('sahib')).toMatchObject({
      qField: ['ownerSet', 'ownerPartyId'],
      qValue: ['OWNER_WITHDRAWAL', 'LANDOWNER'],
    });
    // BS2 A4: sent as they are; the backend has the keys (BR-123).
    expect(searchQuery('Gözləyir')).toEqual({
      q: 'Gözləyir',
      qModule: [],
      qOperation: [],
      qField: [],
      qValue: ['PENDING'],
    });
  });

  test('R1-4 the mock ORs qField / qValue; without q they are refused', async () => {
    const all = await wholeJournal(SAHIB);
    const byValue = await wholeJournal(SAHIB, '&q=zzqq&qValue=PENDING');
    expect(byValue.length).toBeGreaterThan(0);
    expect(byValue.map((row) => row.id)).toEqual(
      all
        .filter((row) => row.diff.some((part) => part.old === 'PENDING' || part.new === 'PENDING'))
        .map((row) => row.id),
    );
    const byField = await wholeJournal(SAHIB, '&q=zzqq&qField=amount');
    expect(byField.length).toBeGreaterThan(0);
    expect(byField.map((row) => row.id)).toEqual(
      all.filter((row) => row.diff.some((part) => part.field === 'amount')).map((row) => row.id),
    );
    const alone = await fetch(`${v1}/audit?from=${encodeURIComponent(FROM)}&qValue=PENDING`, {
      headers: { Authorization: `Bearer ${issueSession(user(SAHIB).id).accessToken}` },
    });
    expect(alone.status).toBe(422);
  });

  test('R1-5 found = shown for «Gözləyir», «Məbləğ», «Sərmayə», «təsdiqləndi»', async () => {
    const all = await wholeJournal(SAHIB);
    const farms = user(SAHIB).farms;
    const shownLine = (row: Row) =>
      fold(
        [
          moduleLabel(row.sourceModule, az),
          operationBadge(row.operation, az).label,
          changeLine(row, az, farms, fields),
        ].join(' '),
      );
    for (const word of ['Gözləyir', 'Məbləğ', 'Sərmayə', 'təsdiqləndi']) {
      const shown = all.filter((row) => shownLine(row).includes(fold(word))).map((row) => row.id);
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(searchQuery(word)))
        for (const item of [value].flat()) query.append(key, item);
      const found = (await wholeJournal(SAHIB, `&${query.toString()}`)).map((row) => row.id);
      expect({ word, found: found.length }).toEqual({ word, found: shown.length });
      expect(found).toEqual(shown);
    }
  });
});

describe('G-4 the task norm toast follows the mutateAsync promise', () => {
  test('R1-6 the saved toast comes even when the input unmounts before the answer', async () => {
    const release = holdRequests('put', '/v1/task-types/:id/norm');
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user: actor, router } = renderApp(ROUTES.registryTab('tasks'));
    const input = await screen.findByRole('textbox', {
      name: az('registry.catalog.tasks.norm.label', { name: 'Kölgələmə toru' }),
    });
    await actor.clear(input);
    await actor.type(input, '450');
    fireEvent.blur(input);
    await router.navigate(MODULE_PATHS.audit);
    await waitFor(() => expect(screen.queryByRole('textbox', { name: /Kölgələmə/ })).toBeNull());
    release();
    expect(
      await screen.findByText(az('registry.catalog.saved'), {}, { timeout: 5_000 }),
    ).toBeInTheDocument();
  });
});

describe('G-6 the date patterns are anchored', () => {
  test('R1-7 «3.12.2026» that day, «12.2026» the month, «03.12.2026 14:05» the minute; «2026», «3.12» none', () => {
    expect(searchKeys('3.12.2026')).toMatchObject({
      qFrom: instantOf('2026-12-03', 'start'),
      qTo: instantOf('2026-12-03', 'end'),
    });
    expect(searchKeys('12.2026')).toMatchObject({
      qFrom: instantOf('2026-12-01', 'start'),
      qTo: instantOf('2026-12-31', 'end'),
    });
    const zone = instantOf('2026-12-03', 'start').slice(-6);
    expect(searchKeys('03.12.2026 14:05')).toMatchObject({
      qFrom: `2026-12-03T14:05:00${zone}`,
      qTo: `2026-12-03T14:05:59.999${zone}`,
    });
    expect(searchKeys('3.12.2026 9:05')).toMatchObject({
      qFrom: `2026-12-03T09:05:00${zone}`,
      qTo: `2026-12-03T09:05:59.999${zone}`,
    });
    for (const text of ['2026', '3.12', '123.12.2026', '12.2026x'])
      expect(searchKeys(text)).not.toHaveProperty('qFrom');
  });
});
