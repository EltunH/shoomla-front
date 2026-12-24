import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice LG2 (docs/inventory/drafts/lg2-audit-table.md, behaviour table B2-1 .. B2-22): the journal table under the
// filter bar of `/audit`: six cells per row in the backend order, the labels of the backend codes, the change line,
// the row / «Bax» open, the four sortable heads (`sort` / `dir`, owner Q682 a) and the mock's sort.

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const UUID = '7f0c1e52-3a4b-4c5d-8e6f-112233445566';

type Row = Record<string, unknown>;

/** One row in the backend's shape (`AuditEntryResponseDTO`). */
const entry = (index: number, patch: Row): Row => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  occurredAt: '2026-12-01T08:00:00.000Z',
  actorKind: 'USER',
  actorId: null,
  actorName: 'Elçin Şəfa',
  actorRole: 'OWNER',
  farmId: null,
  sourceModule: 'auth',
  sourceEntityId: null,
  operation: 'login',
  diff: [],
  reason: null,
  docNo: null,
  errorCode: null,
  rule: null,
  names: {},
  namesApproximate: false,
  ...patch,
});

const ROWS: Row[] = [
  entry(1, {
    occurredAt: '2026-12-03T14:30:56.000Z',
    sourceModule: 'finance',
    operation: 'fin_event_voided',
    docNo: 'ÖD-066',
    diff: [{ field: 'status', old: 'CONFIRMED', new: 'VOID' }],
    reason: 'səhv yazılıb',
  }),
  entry(2, {
    actorName: 'resadd@agroshefa.az',
    sourceModule: 'land',
    operation: 'parcel_created',
    diff: [
      { field: 'rowSpacingCm', old: null, new: 400 },
      { field: 'productId', old: null, new: UUID },
    ],
  }),
  entry(3, {
    actorKind: 'SYSTEM',
    actorName: null,
    actorRole: null,
    sourceModule: 'finance',
    operation: 'cash_operation_recorded',
  }),
  entry(4, {
    actorKind: 'PLATFORM',
    actorName: null,
    actorRole: null,
    sourceModule: 'platform',
    operation: 'organization_status_changed',
  }),
  entry(5, {
    actorName: null,
    sourceModule: 'field-work',
    operation: 'attendance_day_approved',
  }),
  entry(6, {
    actorName: 'Tural Babayev',
    diff: [{ field: 'email', old: null, new: 'sahib@agroshefa.az' }],
  }),
  entry(7, {
    sourceModule: 'settings:period-lock',
    operation: 'forbidden_update',
    errorCode: 'FORBIDDEN_SCOPE',
    rule: '4.3',
    reason: 'You are not allowed to perform this action',
  }),
  entry(8, { sourceModule: 'registry:units', operation: 'unit_deleted' }),
  entry(9, { sourceModule: 'tenure', operation: 'lease_zapped' }),
  entry(10, { sourceModule: 'registry:users', operation: 'user_created' }),
];

function serve(rows: Row[] = ROWS) {
  server.use(
    http.get(`${v1}/audit`, () =>
      HttpResponse.json({
        data: rows,
        meta: { requestId: 'r', page: 1, limit: 50, total: rows.length, totalCapped: false },
      }),
    ),
  );
}

function open(email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(MODULE_PATHS.audit);
}

const table = () => screen.findByRole('table');
const bodyRows = async () =>
  within(await table())
    .getAllByRole('row')
    .slice(1);
const cellsOf = (row: HTMLElement) => within(row).getAllByRole('cell');
const DETAIL = 'Audit qeydinin təfsilatı';

describe('LG2 rows and cells', () => {
  test('T1 B2-1, B2-22: rows render in the backend order with six cells and the six heads, the same for Viewer', async () => {
    for (const email of [SAHIB, BAXIS]) {
      serve();
      const { router } = open(email);
      const rows = await bodyRows();
      expect(rows).toHaveLength(ROWS.length);
      const heads = within(await table())
        .getAllByRole('columnheader')
        .map((head) => head.textContent.trim());
      expect(heads).toEqual(['Kim', 'Nə vaxt', 'Modul', 'Əməliyyat', 'Köhnə → Yeni', 'Bax']);
      for (const row of rows) expect(cellsOf(row)).toHaveLength(6);
      expect(cellsOf(rows[0]!)[0]).toHaveTextContent('Elçin Şəfa');
      expect(cellsOf(rows[1]!)[0]).toHaveTextContent('resadd@agroshefa.az');
      router.dispose();
      cleanup();
    }
  });

  test('T2 B2-2 .. B2-4: Kim shows the initials of the first two words, case kept, and «Sistem», «Shoomla dəstək», «—»', async () => {
    serve();
    open();
    const rows = await bodyRows();
    const kim = (index: number) => cellsOf(rows[index]!)[0]!;
    expect(kim(0)).toHaveTextContent(/^EŞElçin Şəfa$/);
    expect(within(kim(0)).getByTitle('Elçin Şəfa')).toBeInTheDocument();
    expect(kim(1)).toHaveTextContent(/^rresadd@agroshefa\.az$/);
    expect(kim(2)).toHaveTextContent(/^SSistem$/);
    expect(kim(3)).toHaveTextContent(/^SdShoomla dəstək$/);
    expect(kim(4)).toHaveTextContent(/^—$/);
    expect(kim(5)).toHaveTextContent(/^TBTural Babayev$/);
  });

  test('T3 B2-5: Nə vaxt is the local DD.MM.YYYY HH:MM of occurredAt', async () => {
    serve();
    open();
    const rows = await bodyRows();
    const when = cellsOf(rows[0]!)[1]!;
    expect(when).toHaveTextContent(formatDateTime('2026-12-03T14:30:56.000Z'));
    expect(when.textContent).toMatch(/^\d{2}\.\d{2}\.2026 \d{2}:\d{2}$/);
  });

  test('T4 B2-6, B2-7: the module label and the badge label and colour come from the codes; an unknown code shows as sent, grey', async () => {
    serve();
    open();
    const rows = await bodyRows();
    const pair = (index: number) => {
      const cells = cellsOf(rows[index]!);
      return [cells[2]!.textContent, cells[3]!.textContent];
    };
    expect(pair(0)).toEqual(['Maliyyə', 'ləğv edildi']);
    expect(pair(1)).toEqual(['Bağlar & Torpaq', 'yaradıldı']);
    expect(pair(3)).toEqual(['Shoomla dəstək', 'dəyişdi']);
    expect(pair(4)).toEqual(['Sahə işləri', 'təsdiqləndi']);
    expect(pair(5)).toEqual(['Giriş', 'giriş etdi']);
    expect(pair(6)).toEqual(['Tənzimləmələr', 'rədd edildi']);
    expect(pair(7)).toEqual(['Reyestr', 'silindi']);
    // Owner Q716 b: `tenure` reads «Mülkiyyət / İcarə».
    expect(pair(8)).toEqual(['Mülkiyyət / İcarə', 'lease_zapped']);
    expect(pair(9)).toEqual(['İstifadəçilər', 'yaradıldı']);
    expect(cellsOf(rows[1]!)[2]).toHaveAttribute('title', 'Bağlar & Torpaq');
    const badge = (index: number) => within(cellsOf(rows[index]!)[3]!).getByText(/./);
    expect(badge(0)).toHaveClass('bg-danger-soft', 'text-danger-strong');
    expect(badge(7)).toHaveClass('bg-danger-soft', 'text-danger-strong');
    expect(badge(4)).toHaveClass('bg-brand-100', 'text-brand-700');
    for (const grey of [1, 5, 6, 8]) expect(badge(grey)).toHaveClass('bg-divider', 'text-ink-3');
  });

  test('T5 B2-8 .. B2-10: the change line puts docNo first, a change as «Field: old → new», a create as «— → …», named as the detail names (gate LG G-1), the raw id (Q681 a), «—» when empty; the title is the line', async () => {
    serve();
    open();
    const rows = await bodyRows();
    const change = (index: number) => cellsOf(rows[index]!)[4]!;
    // The mock's field catalogue words the finance status (LGF2-2, BR-125); without it the codes, as sent (LGF T10b).
    await waitFor(() =>
      expect(change(0)).toHaveTextContent(
        'ÖD-066 · Status: Təsdiqləndi → Ləğv edildi · səhv yazılıb',
      ),
    );
    expect(change(0)).toHaveAttribute(
      'title',
      'ÖD-066 · Status: Təsdiqləndi → Ləğv edildi · səhv yazılıb',
    );
    expect(change(1)).toHaveTextContent(`— → Cərgə arası: 4 m · Məhsul: ${UUID}`);
    expect(change(2)).toHaveTextContent(/^—$/);
    expect(change(5)).toHaveTextContent('— → E-poçt: sahib@agroshefa.az');
    // A refusal's English reason is not shown (its Azerbaijani text per errorCode is LG4-24).
    expect(change(6)).toHaveTextContent(/^—$/);
  });
});

describe('LG2 open the detail', () => {
  const dialogs = () => screen.queryAllByRole('dialog', { name: DETAIL });

  test('T6 B2-11 .. B2-14: a row click, a «Bax» click, a double click and Enter / Space on «Bax» each open one detail', async () => {
    serve();
    open();
    const user = userEvent.setup();
    const row = async (index: number) => (await bodyRows())[index]!;
    const viewOf = async (index: number) =>
      within(await row(index)).getByRole('button', { name: 'Ətraflı bax' });
    const close = async () => {
      fireEvent.click(
        within(dialogs()[0]!).getByRole('button', { name: t('common.actions.close') }),
      );
      await waitFor(() => expect(dialogs()).toHaveLength(0));
    };
    fireEvent.click(cellsOf(await row(2))[2]!);
    expect(await screen.findByRole('dialog', { name: DETAIL })).toBeInTheDocument();
    expect(dialogs()).toHaveLength(1);
    await close();
    const view = await viewOf(0);
    expect(view).toHaveAttribute('title', 'Ətraflı bax');
    fireEvent.click(view);
    await screen.findByRole('dialog', { name: DETAIL });
    expect(dialogs()).toHaveLength(1);
    await close();
    const cell = cellsOf(await row(1))[1]!;
    fireEvent.click(cell);
    fireEvent.click(cell);
    await screen.findByRole('dialog', { name: DETAIL });
    expect(dialogs()).toHaveLength(1);
    await close();
    for (const key of ['{Enter}', ' ']) {
      (await viewOf(3)).focus();
      await user.keyboard(key);
      await screen.findByRole('dialog', { name: DETAIL });
      expect(dialogs()).toHaveLength(1);
      await close();
    }
    // Escape closes it (owner Q679 b, OA1).
    fireEvent.click(await viewOf(0));
    await screen.findByRole('dialog', { name: DETAIL });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialogs()).toHaveLength(0));
  });
});

describe('LG2 sort', () => {
  const head = async (name: RegExp) => within(await table()).getByRole('columnheader', { name });

  test('T7 B2-15 .. B2-17, B2-19: the four heads cycle asc / desc with the arrow and send sort / dir; the other two heads do nothing', async () => {
    serve();
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    const kim = await head(/^Kim/);
    expect(kim).toHaveAttribute('aria-sort', 'none');
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0]!).searchParams.has('sort')).toBe(false);
    const sent = () => {
      const params = new URL(reads.at(-1)!).searchParams;
      return `${params.get('sort') ?? ''} ${params.get('dir') ?? ''}`;
    };
    // A sort already read comes from the query cache: only a new one is a request.
    const click = async (name: RegExp, expected: string, fresh = true) => {
      const before = reads.length;
      fireEvent.click(within(await head(name)).getByRole('button'));
      if (fresh) {
        await waitFor(() => expect(reads.length).toBe(before + 1));
        expect(sent()).toBe(expected);
      }
      await bodyRows();
    };
    await click(/^Kim/, 'actorName asc');
    expect(await head(/^Kim/)).toHaveTextContent('Kim ↑');
    expect(await head(/^Kim/)).toHaveAttribute('aria-sort', 'ascending');
    await click(/^Kim/, 'actorName desc');
    expect(await head(/^Kim/)).toHaveTextContent('Kim ↓');
    expect(await head(/^Kim/)).toHaveAttribute('aria-sort', 'descending');
    await click(/^Kim/, 'actorName asc', false);
    expect(await head(/^Kim/)).toHaveTextContent('Kim ↑');
    await click(/^Nə vaxt/, 'occurredAt asc');
    expect(await head(/^Nə vaxt/)).toHaveTextContent('Nə vaxt ↑');
    expect(await head(/^Kim/)).toHaveTextContent(/^Kim$/);
    await click(/^Modul/, 'sourceModule asc');
    await click(/^Əməliyyat/, 'operation asc');
    const before = reads.length;
    for (const name of [/^Köhnə → Yeni/, /^Bax/]) {
      const plain = await head(name);
      expect(within(plain).queryByRole('button')).toBeNull();
      fireEvent.click(plain);
    }
    expect(reads.length).toBe(before);
    // Keyboard: a head is a button (stated deviation LG2-7).
    const user = userEvent.setup();
    within(await head(/^Modul/))
      .getByRole('button')
      .focus();
    await user.keyboard('{Enter}');
    await waitFor(async () => expect(await head(/^Modul/)).toHaveTextContent('Modul ↑'));
    expect(await head(/^Əməliyyat/)).toHaveTextContent(/^Əməliyyat$/);
  });

  test('T8 B2-18: a range change and «× Təmizlə» keep the sort', async () => {
    serve();
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    fireEvent.click(within(await head(/^Nə vaxt/)).getByRole('button'));
    await waitFor(() => expect(reads).toHaveLength(2));
    fireEvent.change(screen.getByLabelText('Başlanğıc tarix'), { target: { value: '2026-01-01' } });
    await waitFor(() => expect(reads).toHaveLength(3));
    expect(new URL(reads[2]!).searchParams.get('sort')).toBe('occurredAt');
    fireEvent.click(screen.getByRole('button', { name: '× Təmizlə' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Başlanğıc tarix')).not.toHaveValue('2026-01-01'),
    );
    expect(await head(/^Nə vaxt/)).toHaveTextContent('Nə vaxt ↑');
    // Every list read after the click carries the sort (the cleared window may come from the cache).
    for (const url of reads.slice(1)) {
      const params = new URL(url).searchParams;
      expect(`${params.get('sort') ?? ''} ${params.get('dir') ?? ''}`).toBe('occurredAt asc');
    }
  });

  test('T9 the mock sorts the whole reader journal by sort / dir before the page cut; a bad key is a 422', async () => {
    const user = USERS.find((item) => item.email === SAHIB)!;
    const read = async (query: string) => {
      const response = await fetch(`${v1}/audit?from=2020-01-01T00:00:00Z${query}`, {
        headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
      });
      return {
        status: response.status,
        body: (await response.json()) as {
          data: { occurredAt: string; operation: string; sourceEntityId: string }[];
          meta: { total: number };
        },
      };
    };
    const all = await read('&limit=100&sort=occurredAt&dir=asc');
    expect(all.status).toBe(200);
    const times = all.body.data.map((row) => Date.parse(row.occurredAt));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(all.body.meta.total).toBeGreaterThan(1);
    // The oldest row of the whole journal is the last page's last row in the default order.
    const lastPage = Math.ceil(all.body.meta.total / 100);
    const tail = (await read(`&limit=100&page=${String(lastPage)}`)).body.data;
    const firstAsc = await read('&limit=1&sort=occurredAt&dir=asc');
    expect(firstAsc.body.data[0]!.occurredAt).toBe(tail.at(-1)!.occurredAt);
    const ops = (await read('&limit=100&sort=operation&dir=desc')).body.data.map(
      (row) => row.operation,
    );
    expect(ops).toEqual([...ops].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)));
    // The green badge's row comes from an approved attendance day of the mock (not a fixed demo row).
    const approved = (await read('&limit=100&operation=attendance_day_approved')).body.data.map(
      (row) => row.sourceEntityId,
    );
    expect(approved.length).toBeGreaterThan(0);
    for (const id of approved)
      expect(db.attendanceDays.find((day) => day.id === id)?.status).toBe('CONFIRMED');
    expect((await read('&sort=who')).status).toBe(422);
    expect((await read('&sort=occurredAt&dir=up')).status).toBe(422);
  });
});
