import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice AG3 (docs/inventory/drafts/ag3-agronomy-search-feed.md, behaviour table B3-1 .. B3-21): the search box over the
// recommendation list (what it matches, İ / I / ı folding, ×, the URL `?q=`, owner Q692 a, Q696 a) and the «Müşahidə
// lenti» card (completed / partial observation lines of the orchards on screen, newest day first, cap 8, owner Q695 a).

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TITLE = 'Aqronom tövsiyələri';
const PLACEHOLDER = 'Tövsiyə axtar: AQ-№, hədəf, preparat, kvartal, status…';
const CLEAR = 'Axtarışı təmizlə';
const NONE = 'Uyğun tövsiyə tapılmadı.';
const FEED = 'Müşahidə lenti';

type Served = Record<string, unknown> & { farmId: string };

/** A recommendation as the mock answers it; `extra` sets the slice's keys. */
const rec = (docNo: string, extra: Record<string, unknown> = {}): Served => ({
  id: `id-${docNo}`,
  createdAt: '2026-11-20T08:00:00.000Z',
  updatedAt: '2026-11-20T08:00:00.000Z',
  farmId: 'f1',
  parcelId: null,
  text: `Mətn ${docNo}`,
  priority: 'NORMAL',
  status: 'OPEN',
  taskDate: '2026-11-20',
  authorName: 'Rauf Məmmədov',
  doneByName: null,
  doneAt: null,
  doneNote: null,
  docNo,
  dueDate: null,
  state: 'OPEN',
  isLate: false,
  lateDays: null,
  target: null,
  targetKey: null,
  materials: [],
  method: null,
  varieties: [],
  links: [],
  fact: [],
  evaluation: null,
  evaluationDueDays: 0,
  ...extra,
});

function serve(rows: Served[]) {
  server.use(
    http.get(`${v1}/agro-tasks`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId');
      const data = rows.filter((row) => row.farmId === farmId);
      return HttpResponse.json({
        data,
        meta: {
          page: 1,
          limit: 100,
          total: data.length,
          totalCapped: false,
          openCount: 7,
          lateCount: 0,
        },
      });
    }),
  );
}

function open(rows: Served[] | null, email = SAHIB, selection: string | null = 'f1', search = '') {
  if (rows) serve(rows);
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(`${MODULE_PATHS.agronomy}${search}`);
}

const box = () => screen.findByRole('textbox', { name: PLACEHOLDER });
const list = () => screen.getByRole('list', { name: TITLE });
const shown = () =>
  within(list())
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('[data-docno]')?.textContent);
async function search(text: string) {
  fireEvent.change(await box(), { target: { value: text } });
}
/** The cards a query leaves (waits for the filter to settle). */
async function hits(text: string, expected: string[]) {
  await search(text);
  await waitFor(() => {
    expect(shown()).toEqual(expected);
  });
}

/** An observation line of the mock journal: a copy of the seed's Sİ-032 (`we-27`, Scouting, f1k2). */
function observation(docNo: string, extra: Partial<(typeof db.workEntries)[number]> = {}) {
  const seed = db.workEntries.find((item) => item.id === 'we-27')!;
  const row = { ...seed, id: `we-${docNo}`, docNo, ...extra };
  db.workEntries.push(row);
  return row;
}
const feed = () => screen.findByRole('region', { name: FEED });
const feedLines = async () =>
  within(await feed())
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('AG3 search', () => {
  test('T1 B3-1 .. B3-3: no × with an empty or blank query; a query without a hit shows the no-hit line; the head count stays', async () => {
    open([rec('AQ-001'), rec('AQ-002')]);
    await box();
    await waitFor(() => {
      expect(shown()).toEqual(['AQ-002', 'AQ-001']);
    });
    expect(screen.queryByRole('button', { name: CLEAR })).not.toBeInTheDocument();
    await search('   ');
    expect(screen.queryByRole('button', { name: CLEAR })).not.toBeInTheDocument();
    expect(shown()).toHaveLength(2);
    expect(screen.queryByText(NONE)).not.toBeInTheDocument();
    await hits('zzz', []);
    expect(await screen.findByText(NONE)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: CLEAR })).toBeInTheDocument();
    expect(screen.getByText(/^Açıq: 7$/)).toBeInTheDocument();
  });

  test('T2 B3-4 .. B3-6, B3-10: number, preparation, dose, sort and date match; ISO date and linked work do not', async () => {
    open([
      rec('AQ-008', {
        parcelId: 'f1k2',
        target: 'Unlu şeh',
        materials: [
          {
            materialId: 'm1',
            name: 'QA-S Fungisid Kaptan',
            doseMilli: 250_000,
            doseUnit: 'G_PER_100L',
          },
        ],
        method: 'SPRAY',
        varieties: [{ id: 'v1', name: 'QA-S Regina' }],
        taskDate: '2026-10-21',
        dueDate: '2026-10-28',
        state: 'EXECUTED',
        links: [
          { workEntryId: 'we-x', docNo: 'Sİ-073', workDate: '2026-10-17', status: 'COMPLETED' },
        ],
      }),
      rec('AQ-001'),
    ]);
    await box();
    await hits('AQ-008', ['AQ-008']);
    await hits('aq-008', ['AQ-008']);
    await hits('250', ['AQ-008']);
    await hits('q/100L', ['AQ-008']);
    await hits('QA-S Regina', ['AQ-008']);
    await hits('unlu', ['AQ-008']);
    await hits('çiləmə', ['AQ-008']);
    await hits('icra olunub', ['AQ-008']);
    await hits('28.10.2026', ['AQ-008']);
    await hits('20.11.2026', ['AQ-001']);
    await hits('Quba', ['AQ-001', 'AQ-008']);
    await hits('2026-10-28', []);
    await hits('Sİ-073', []);
    await hits('tamamlandı', []);
  });

  test('T3 B3-7 .. B3-9: İ / I / ı fold to i on both sides; author, closer and close note match', async () => {
    open([
      rec('AQ-006', { text: 'Monilioz əleyhinə', authorName: 'Zaur Əliyev', state: 'EXECUTED' }),
      rec('AQ-001', {
        status: 'DONE',
        state: 'DONE',
        doneByName: 'Elçin Şəfa',
        doneAt: '2026-11-21T12:00:00.000Z',
        doneNote: 'Hell oldu',
      }),
      rec('AQ-003'),
    ]);
    await box();
    await hits('MONILIOZ', ['AQ-006']);
    await hits('İCRA', ['AQ-006']);
    await hits('AÇIQ', ['AQ-003']);
    await hits('Zaur', ['AQ-006']);
    await hits('Elçin', ['AQ-001']);
    await hits('hell oldu', ['AQ-001']);
    await hits('ƏLEYHİNƏ', ['AQ-006']);
  });

  test('T4 B3-11 .. B3-13, B3-15: × clears and focuses the input; Escape keeps the query; Tab goes input → ×', async () => {
    open([rec('AQ-001'), rec('AQ-002')]);
    const user = userEvent.setup();
    const input = await box();
    await user.type(input, 'AQ-00');
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('AQ-00');
    await user.tab();
    const clear = screen.getByRole('button', { name: CLEAR });
    expect(clear).toHaveFocus();
    await user.dblClick(clear);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button', { name: CLEAR })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(shown()).toHaveLength(2);
    });
  });

  test('T5 B3-14: the query lives in the URL and stays across an orchard switch', async () => {
    const { router } = open(
      [rec('AQ-001'), rec('AQ-002'), rec('AQ-005', { farmId: 'f2', text: 'Şamaxı işi' })],
      SAHIB,
      'f1',
      '?q=AQ-002',
    );
    expect(await box()).toHaveValue('AQ-002');
    await waitFor(() => {
      expect(shown()).toEqual(['AQ-002']);
    });
    await search('AQ-005');
    await waitFor(() => {
      expect(router.state.location.search).toBe('?q=AQ-005');
    });
    expect(await screen.findByText(NONE)).toBeInTheDocument();
    act(() => {
      useFarmScopeStore.setState({ selection: 'f2' });
    });
    await waitFor(() => {
      expect(shown()).toEqual(['AQ-005']);
    });
    expect(await box()).toHaveValue('AQ-005');
    expect(screen.queryByText(NONE)).not.toBeInTheDocument();
    await search('');
    await waitFor(() => {
      expect(router.state.location.search).toBe('');
    });
  });

  test('T5c gate G-7: blanks only write no `?q=`; the URL holds the trimmed text', async () => {
    const { router } = open([rec('AQ-001'), rec('AQ-002')], SAHIB, 'f1', '?q=AQ-002');
    expect(await box()).toHaveValue('AQ-002');
    await search('   ');
    await waitFor(() => {
      expect(shown()).toHaveLength(2);
    });
    expect(router.state.location.search).toBe('');
    expect(await box()).toHaveValue('   ');
    await search('  AQ-001 ');
    await waitFor(() => {
      expect(router.state.location.search).toBe('?q=AQ-001');
    });
  });

  test('T5b AG3-1: no search box when the orchard has no recommendation', async () => {
    open([]);
    expect(await screen.findByText('Hələ tövsiyə yoxdur')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: PLACEHOLDER })).not.toBeInTheDocument();
  });
});

describe('AG3 observation feed', () => {
  test('T6 B3-16, B3-17: only completed / partial observation lines, «—» without a note; one read', async () => {
    const reads = recordRequests('GET', /\/v1\/work-entries$/);
    const day = addDaysIso(todayIso(), -2);
    observation('Sİ-901', { status: 'PENDING', businessDate: day });
    observation('Sİ-902', { status: 'CANCELLED', businessDate: day });
    observation('Sİ-903', { status: 'PARTIAL', note: null, businessDate: day });
    observation('Sİ-904', {
      taskTypeId: 'tt-f1-u-look',
      note: 'Baxış: yarpaqlar sağlam',
      businessDate: day,
    });
    open(null);
    // The block names come with the orchard's parcels read.
    await waitFor(async () => {
      expect(await feedLines()).not.toContainEqual(expect.stringContaining(' · —'));
    });
    const lines = await feedLines();
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(new RegExp(`^${formatDate(day)} · Sİ-90[34] · `));
    const partial = lines.find((line) => line.includes('Sİ-903'));
    expect(partial).toMatch(/ bağı · .+—$/);
    expect(lines.find((line) => line.includes('Sİ-904'))).toMatch(/Baxış: yarpaqlar sağlam$/);
    expect(lines[2]).toMatch(
      /^23\.10\.2026 · Sİ-032 · .+ bağı · .+Tələlərdə 3 kəpənək, hədd altı$/,
    );
    // The caption «skautinq işlərinin son nəticələri» is in the «i» of the title (LT AGT-3, ltAgronomyText).
    // One read (work-entry-list-query.dto.ts `observation`, a repeated `status`).
    expect(reads.map((url) => new URL(url).search)).toEqual([
      '?farmId=f1&observation=true&status=COMPLETED&status=PARTIAL&page=1&limit=8',
    ]);
  });

  test('T6b B3-16: no observation line, no feed card', async () => {
    db.workEntries.splice(
      db.workEntries.findIndex((item) => item.id === 'we-27'),
      1,
    );
    open([rec('AQ-001')]);
    await screen.findByText('AQ-001');
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: FEED })).not.toBeInTheDocument();
    });
  });

  test('T7 B3-18, B3-19: cap 8, newest day first, both orchards under «Bütün bağlar»', async () => {
    for (let index = 1; index <= 9; index += 1) {
      observation(`Sİ-${String(910 + index)}`, {
        businessDate: addDaysIso(todayIso(), -10 - index),
        status: index % 2 ? 'COMPLETED' : 'PARTIAL',
      });
    }
    // Same day as Sİ-911: the higher number first.
    observation('Sİ-925', { businessDate: addDaysIso(todayIso(), -11) });
    const f2 = observation('Sİ-930', {
      farmId: 'f2',
      parcelId: 'f2k1',
      taskTypeId: 'tt-f2-scout',
      businessDate: addDaysIso(todayIso(), -1),
    });
    open(null, SAHIB, ALL_FARMS);
    const lines = await feedLines();
    expect(lines.map((line) => /Sİ-\d+/.exec(line)?.[0])).toEqual([
      'Sİ-930',
      'Sİ-925',
      'Sİ-911',
      'Sİ-912',
      'Sİ-913',
      'Sİ-914',
      'Sİ-915',
      'Sİ-916',
    ]);
    expect(lines[0]).toMatch(new RegExp(`^${formatDate(f2.businessDate)} · Sİ-930`));
  });

  test('T8 B3-20: a failed feed read hides the card only', async () => {
    server.use(http.get(`${v1}/work-entries`, () => apiError(500, 'INTERNAL', 'boom')));
    open([rec('AQ-001')]);
    await screen.findByText('AQ-001');
    await box();
    expect(screen.queryByRole('region', { name: FEED })).not.toBeInTheDocument();
  });

  test('BS5: a role that does not see «Sahə işləri» asks for no observation line', async () => {
    server.use(
      http.get(`${v1}/auth/me`, async ({ request }) => {
        if (request.headers.has('x-inner')) return undefined;
        const headers = new Headers(request.headers);
        headers.set('x-inner', '1');
        const json = (await (await fetch(request.url, { headers })).json()) as {
          data: { permissions: { modules: Record<string, string> }[] };
        };
        for (const { modules } of json.data.permissions) modules.fieldWork = 'NONE';
        return HttpResponse.json(json);
      }),
    );
    const reads = recordRequests('GET', '/work-entries');
    open([rec('AQ-001')], 'baxis@shoomla.az');
    await screen.findByText('AQ-001');
    await hits('AQ-001', ['AQ-001']);
    expect(reads).toEqual([]);
  });

  test.each(['aqronom@shoomla.az', 'baxis@shoomla.az'])(
    'T8 B3-21: %s sees the feed and searches',
    async (email) => {
      open([rec('AQ-001'), rec('AQ-002')], email);
      expect(await feedLines()).toEqual([
        expect.stringMatching(/^23\.10\.2026 · Sİ-032 · .+Tələlərdə 3 kəpənək, hədd altı$/),
      ]);
      await hits('AQ-001', ['AQ-001']);
    },
  );
});
