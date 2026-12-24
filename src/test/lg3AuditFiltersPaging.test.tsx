import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso } from '@/features/field-work/format';
import { todayIso } from '@/features/plantings/format';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// Slice LG3 (docs/inventory/drafts/lg3-audit-filters-paging.md, behaviour table B3-1 .. B3-31): the search with the
// backend's `q` rule (owner Q676 a), the date range sent as local day edges, «Aralıq tərsdir», «× Təmizlə», and the
// paging «Daha {n} göstər ({rest} qalıb)» with the rows asked for kept across a date, sort and «× Təmizlə» change.

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const HINT = 'Axtarış üçün ən az 3 hərf və ya rəqəm yazın';
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One row in the backend's shape (`AuditEntryResponseDTO`), numbered. */
const entry = (index: number) => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  occurredAt: '2026-12-01T08:00:00.000Z',
  actorKind: 'USER',
  actorId: null,
  actorName: `Ad ${String(index)}`,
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
});

/**
 * A journal of `total` rows that honours `page` / `limit`; with `q` it holds `found` rows. `shift`: a row is written
 * between page 1 and page 2 (newest first), so page 2 starts one row earlier and the total grows by one.
 */
function serveMany(
  total: number,
  {
    found = total,
    shift = false,
    failPage,
  }: { found?: number; shift?: boolean; failPage?: number } = {},
) {
  let failed = false;
  server.use(
    http.get(`${v1}/audit`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = Number(params.get('page'));
      const limit = Number(params.get('limit'));
      if (page === failPage && !failed) {
        failed = true;
        return apiError(500, 'INTERNAL', 'boom');
      }
      const all = params.has('q') ? found : total;
      const moved = shift && page > 1 ? 1 : 0;
      const start = (page - 1) * limit - moved;
      const count = Math.max(0, Math.min(limit, all - start));
      return HttpResponse.json({
        data: Array.from({ length: count }, (_, index) => entry(start + index)),
        meta: {
          requestId: 'r',
          page,
          limit,
          total: Math.min(all + moved, 10_000),
          totalCapped: all + moved > 10_000,
        },
      });
    }),
  );
}

function open() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  return renderApp(MODULE_PATHS.audit);
}

const params = (url: string) => new URL(url).searchParams;
const searchBox = () => screen.getByRole('textbox', { name: t('audit.search') });
const fromInput = () => screen.getByLabelText('Başlanğıc tarix');
const toInput = () => screen.getByLabelText('Son tarix');
const countChip = () => screen.findByText(/^[\d\s]+\+? \/ \S+ qeyd/);
const moreButton = () => screen.findByRole('button', { name: /^Daha \d+ göstər/ });
const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);
const rowsShown = (n: number) =>
  waitFor(() => expect(bodyRows()).toHaveLength(n), { timeout: 3000 });
const typeSearch = (value: string) => fireEvent.change(searchBox(), { target: { value } });

afterEach(() => {
  vi.useRealTimers();
});

describe('LG3 search', () => {
  test('T1 B3-1: a search of three letters reads /audit with q at page 1 and shows the backend rows and count', async () => {
    serveMany(120, { found: 7 });
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await rowsShown(50);
    typeSearch('giriş');
    await waitFor(() => expect(reads.some((url) => params(url).get('q') === 'giriş')).toBe(true));
    const read = params(reads.find((url) => params(url).has('q'))!);
    expect([read.get('page'), read.get('limit')]).toEqual(['1', '50']);
    await rowsShown(7);
    expect(plain((await countChip()).textContent)).toBe('7 / — qeyd');
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });

  test('T2 B3-2, B3-3: fewer than three letters or digits in a row sends no q and shows the hint', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await rowsShown(50);
    for (const value of ['e', 'ab', '---', 'a-b-c']) {
      typeSearch(value);
      expect(await screen.findByText(HINT)).toBeInTheDocument();
    }
    await pause(400);
    expect(reads.some((url) => params(url).has('q'))).toBe(false);
    expect(bodyRows()).toHaveLength(50);
    typeSearch('ab1');
    await waitFor(() => expect(reads.some((url) => params(url).get('q') === 'ab1')).toBe(true));
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });

  test('T3 B3-4, B3-9, B3-10: blanks, Enter and Tab without typing send nothing new', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    const user = userEvent.setup();
    open();
    await rowsShown(50);
    const before = reads.length;
    typeSearch('   ');
    await pause(400);
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
    expect(reads).toHaveLength(before);
    typeSearch('');
    searchBox().focus();
    await user.keyboard('{Enter}');
    for (let step = 0; step < 4; step += 1) await user.tab();
    await pause(400);
    expect(reads).toHaveLength(before);
    expect(bodyRows()).toHaveLength(50);
  });

  test('T4 B3-5: the search input stops at 100 characters', async () => {
    serveMany(3);
    open();
    await rowsShown(3);
    expect(searchBox()).toHaveAttribute('maxLength', '100');
  });

  test('T5 B3-6 .. B3-8: a changed search restarts at 50 rows, the same trimmed value keeps them, an emptied one goes back to 50', async () => {
    serveMany(120, { found: 80 });
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    fireEvent.click(await moreButton());
    await rowsShown(100);
    typeSearch('giriş');
    await rowsShown(50);
    expect(plain((await countChip()).textContent)).toBe('80 / — qeyd · göstərilir 50');
    fireEvent.click(await moreButton());
    await rowsShown(80);
    const before = reads.length;
    typeSearch('giriş  ');
    await pause(400);
    expect(reads).toHaveLength(before);
    expect(bodyRows()).toHaveLength(80);
    typeSearch('');
    await rowsShown(50);
    expect(plain((await countChip()).textContent)).toBe('120 / — qeyd · göstərilir 50');
  });
});

describe('LG3 date range', () => {
  test('T6 B3-11: a date change keeps the rows asked for (the pages up to them are read again)', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    fireEvent.click(await moreButton());
    await rowsShown(100);
    const day = addDaysIso(todayIso(), -10);
    fireEvent.change(fromInput(), { target: { value: day } });
    await waitFor(() =>
      expect(
        reads
          .filter((url) => params(url).get('from')?.startsWith(day))
          .map((url) => params(url).get('page')),
      ).toEqual(['1', '2']),
    );
    await rowsShown(100);
    expect(plain((await countChip()).textContent)).toBe('120 / — qeyd · göstərilir 100');
    fireEvent.change(toInput(), { target: { value: addDaysIso(todayIso(), -1) } });
    await waitFor(() =>
      expect(
        reads.filter((url) => params(url).get('to')?.startsWith(addDaysIso(todayIso(), -1))),
      ).toHaveLength(2),
    );
    await rowsShown(100);
  });

  test('T7 B3-12: the picked days go out as the local day start and day end instants', async () => {
    serveMany(3);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await rowsShown(3);
    fireEvent.change(fromInput(), { target: { value: '2026-10-21' } });
    fireEvent.change(toInput(), { target: { value: '2026-10-21' } });
    await waitFor(() =>
      expect(reads.some((url) => params(url).get('to')?.startsWith('2026-10-21'))).toBe(true),
    );
    const last = params(reads.at(-1)!);
    expect(Date.parse(last.get('from')!)).toBe(new Date('2026-10-21T00:00:00').getTime());
    expect(Date.parse(last.get('to')!)).toBe(new Date('2026-10-21T23:59:59.999').getTime());
  });

  test('T8 B3-14, B3-15: a reversed range shows «Aralıq tərsdir», the empty block and «0 / — qeyd», and reads nothing, a search too', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await rowsShown(50);
    const before = reads.length;
    fireEvent.change(fromInput(), { target: { value: addDaysIso(todayIso(), 1) } });
    const badge = await screen.findByText('Aralıq tərsdir');
    expect(badge).toHaveClass('text-danger-strong', 'bg-danger-tint', 'border-danger-border');
    expect(screen.getByText('Seçilmiş aralıqda qeyd yoxdur')).toBeInTheDocument();
    expect(plain((await countChip()).textContent)).toBe('0 / — qeyd');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Daha/ })).not.toBeInTheDocument();
    typeSearch('giriş');
    await pause(400);
    expect(reads).toHaveLength(before);
    expect(screen.getByText('Aralıq tərsdir')).toBeInTheDocument();
  });

  test('T9 B3-16, B3-17: a cleared date field falls back to the default day and shows it', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-03T10:00:00'), toFake: ['Date'] });
    serveMany(3);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await rowsShown(3);
    fireEvent.change(fromInput(), { target: { value: '2026-11-20' } });
    await waitFor(() => expect(reads).toHaveLength(2));
    fireEvent.change(fromInput(), { target: { value: '' } });
    expect(fromInput()).toHaveValue('2026-11-03');
    fireEvent.change(toInput(), { target: { value: '' } });
    expect(toInput()).toHaveValue('2026-12-03');
    await pause(100);
    // Back on the default window: its rows are in the cache, nothing new is read.
    expect(reads).toHaveLength(2);
  });
});

describe('LG3 «× Təmizlə»', () => {
  test('T10 B3-18, B3-19: «× Təmizlə» reads nothing on the default state; after a range, a search and a sort it restores the default window and an empty search once, keeps the sort and the rows asked for', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await rowsShown(50);
    const defaultFrom = (fromInput() as HTMLInputElement).value;
    const clear = screen.getByRole('button', { name: '× Təmizlə' });
    let before = reads.length;
    fireEvent.click(clear);
    await pause(100);
    expect(reads).toHaveLength(before);
    // The rows asked for stay through «× Təmizlə» (P:17145).
    fireEvent.click(await moreButton());
    await rowsShown(100);
    fireEvent.change(fromInput(), { target: { value: addDaysIso(todayIso(), -5) } });
    await rowsShown(100);
    fireEvent.click(clear);
    expect(fromInput()).toHaveValue(defaultFrom);
    await rowsShown(100);
    // Range, search and sort, then a double click.
    fireEvent.change(fromInput(), { target: { value: addDaysIso(todayIso(), -5) } });
    typeSearch('giriş');
    await waitFor(() => expect(reads.some((url) => params(url).get('q') === 'giriş')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Kim' }));
    await waitFor(() =>
      expect(reads.some((url) => params(url).get('sort') === 'actorName')).toBe(true),
    );
    before = reads.length;
    fireEvent.click(clear);
    fireEvent.click(clear);
    expect(searchBox()).toHaveValue('');
    expect(fromInput()).toHaveValue(defaultFrom);
    expect(toInput()).toHaveValue(todayIso());
    await waitFor(() => expect(reads.length).toBe(before + 1));
    await pause(400);
    expect(reads).toHaveLength(before + 1);
    const reset = params(reads.at(-1)!);
    expect(reset.has('q')).toBe(false);
    expect([reset.get('sort'), reset.get('dir'), reset.get('page')]).toEqual([
      'actorName',
      'asc',
      '1',
    ]);
    expect(screen.getByRole('columnheader', { name: /Kim/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });
});

describe('LG3 paging', () => {
  test('T11 B3-20, B3-23: «Daha {n} göstər ({rest} qalıb)» reads the next 50; the last page hides it and the «göstərilir» part', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    const more = await moreButton();
    expect(more).toHaveTextContent('Daha 50 göstər (70 qalıb)');
    expect(more).toHaveClass('min-h-11', 'rounded-control', 'border-border', 'text-ink-2');
    expect(plain((await countChip()).textContent)).toBe('120 / — qeyd · göstərilir 50');
    fireEvent.click(more);
    await rowsShown(100);
    expect(params(reads.at(-1)!).get('page')).toBe('2');
    expect(params(reads.at(-1)!).get('limit')).toBe('50');
    expect(await moreButton()).toHaveTextContent('Daha 20 göstər (20 qalıb)');
    expect(plain((await countChip()).textContent)).toBe('120 / — qeyd · göstərilir 100');
  });

  test('T11b B3-23: 58 rows: «Daha 8 göstər (8 qalıb)», then all 58 and no button', async () => {
    serveMany(58);
    open();
    const more = await moreButton();
    expect(more).toHaveTextContent('Daha 8 göstər (8 qalıb)');
    fireEvent.click(more);
    await rowsShown(58);
    expect(screen.queryByRole('button', { name: /^Daha/ })).not.toBeInTheDocument();
    expect(plain((await countChip()).textContent)).toBe('58 / — qeyd');
  });

  test('T12 B3-21, B3-22: a double click reads one page, busy while it loads; Enter and Space work', async () => {
    serveMany(300);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    const user = userEvent.setup();
    open();
    const more = await moreButton();
    const release = holdRequests('get', '/v1/audit');
    await slowDoubleClick(more);
    await waitFor(() => expect(more).toHaveAttribute('aria-busy', 'true'));
    expect(more).toBeDisabled();
    expect(reads.filter((url) => params(url).get('page') === '2')).toHaveLength(1);
    release();
    await rowsShown(100);
    expect(reads.filter((url) => params(url).get('page') === '3')).toHaveLength(0);
    (await moreButton()).focus();
    await user.keyboard('{Enter}');
    await rowsShown(150);
    await waitFor(() => expect(screen.getByRole('button', { name: /^Daha/ })).toBeEnabled());
    screen.getByRole('button', { name: /^Daha/ }).focus();
    await user.keyboard(' ');
    await rowsShown(200);
  });

  test('T12b B3-21: a double click on rows already read (no request) still adds 50 once', async () => {
    serveMany(120);
    open();
    fireEvent.click(await moreButton());
    await rowsShown(100);
    typeSearch('giriş');
    await rowsShown(50);
    typeSearch('');
    await rowsShown(50);
    // A real double click: the page renders between the two clicks (the second one has `detail` 2).
    await userEvent.setup().dblClick(await moreButton());
    await rowsShown(100);
    await pause(100);
    expect(bodyRows()).toHaveLength(100);
  });

  test('T13 B3-25: a failed next page keeps the rows and offers a retry in the button place', async () => {
    serveMany(120, { failPage: 2 });
    open();
    fireEvent.click(await moreButton());
    const alert = await screen.findByRole('alert');
    expect(bodyRows()).toHaveLength(50);
    expect(screen.queryByRole('button', { name: /^Daha/ })).not.toBeInTheDocument();
    fireEvent.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
    await rowsShown(100);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('T14 B3-26: a capped total reads «10 000+» and «({rest}+ qalıb)»', async () => {
    serveMany(20_000);
    open();
    expect(await moreButton()).toHaveTextContent('Daha 50 göstər (9950+ qalıb)');
    expect(plain((await countChip()).textContent)).toBe('10 000+ / — qeyd · göstərilir 50');
  });

  test('T15 B3-27: a row that comes in two pages shows once', async () => {
    serveMany(60, { shift: true });
    open();
    fireEvent.click(await moreButton());
    await rowsShown(60);
    const names = bodyRows().map((row) => within(row).getAllByRole('cell')[0]!.textContent);
    expect(new Set(names).size).toBe(60);
  });

  test('T16 B3-28: a header orchard change reads that orchard and starts at 50 rows again (owner Q678 b, OA1)', async () => {
    serveMany(120);
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    fireEvent.click(await moreButton());
    await rowsShown(100);
    useFarmScopeStore.setState({ selection: 'f2' });
    await waitFor(() => expect(params(reads.at(-1)!).get('farmId')).toBe('f2'));
    await rowsShown(50);
  });
});
