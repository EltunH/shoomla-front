import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { env } from '@/shared/config/env';
import { formatDateTime } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// Slice AG2 (docs/inventory/drafts/ag2-agronomy-cards.md, behaviour table B2-1 .. B2-16): one recommendation card
// (number, chips, meta, structured lines, late line, text, linked work, fact, result, evaluation block, execution
// buttons, closed line) and the list order. Rows are served as the mock backend answers them (with the mock-only keys of
// BR-127 .. BR-133).

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TITLE = 'Aqronom tövsiyələri';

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
  authorName: 'Zaur Əliyev',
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

/** Every orchard's read answers its own rows of `rows`. */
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
          openCount: 0,
          lateCount: 0,
        },
      });
    }),
  );
}

function open(rows: Served[], email = SAHIB, selection: string | null = 'f1') {
  serve(rows);
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.agronomy);
}

const list = async () => screen.findByRole('list', { name: TITLE });
/** The card that carries this number. */
async function card(docNo: string) {
  const items = within(await list()).getAllByRole('listitem');
  const found = items.find((item) => within(item).queryByText(docNo, { exact: true }));
  if (!found) throw new Error(`no card ${docNo}`);
  return found;
}
const buttons = (element: HTMLElement) =>
  within(element)
    .queryAllByRole('button')
    .map((button) => button.textContent);
const order = async () =>
  within(await list())
    .getAllByRole('listitem')
    .map((item) => item.querySelector('[data-docno]')?.textContent);

describe('AG2 recommendation cards', () => {
  test('T1 B2-1: an open card shows number, chips, meta and both execution buttons for the Sahib; a backend row shows «—» and its status', async () => {
    // A row without a number and without the field-work keys (`links`, `fact`: a reader without that right).
    const { links: _links, fact: _fact, ...bare } = rec('');
    const backendRow = {
      ...bare,
      docNo: null,
      id: 'id-backend',
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
      farmId: 'f1',
      parcelId: null,
      priority: 'NORMAL',
      status: 'OPEN',
      authorName: 'Zaur Əliyev',
      doneByName: null,
      doneAt: null,
      doneNote: null,
    };
    open([
      rec('AQ-003', {
        parcelId: 'f1k2',
        varieties: [{ id: 'var-f1-golden', name: 'Golden' }],
        priority: 'URGENT',
      }),
      { ...backendRow, taskDate: '2026-11-01', text: 'Backend mətni' },
    ]);
    const item = await card('AQ-003');
    expect(within(item).getByText('təcili')).toBeInTheDocument();
    expect(within(item).getByText('açıq')).toBeInTheDocument();
    expect(
      await within(item).findByText(
        '20.11.2026 · Quba Bağı · Alma bağı · 2-ci kvartal · Golden · yazdı: Zaur Əliyev',
      ),
    ).toBeInTheDocument();
    expect(buttons(item)).toEqual(['İş qeydinə çevir', 'Görülüb']);
    const backend = within(await list())
      .getAllByRole('listitem')
      .find((li) => li.textContent.includes('Backend mətni'))!;
    expect(backend.querySelector('[data-docno]')?.textContent).toBe('—');
    expect(within(backend).getByText('açıq')).toBeInTheDocument();
    expect(within(backend).getByText('adi')).toBeInTheDocument();
  });

  test('T2 B2-2, B2-3: a pending link makes «iş qeydində» with the linked line and only «Görülüb»; no link, no line', async () => {
    open([
      rec('AQ-004', {
        state: 'IN_WORK',
        links: [
          { workEntryId: 'we-26', docNo: 'Sİ-031', workDate: '2026-10-26', status: 'PENDING' },
        ],
      }),
      rec('AQ-005'),
    ]);
    const item = await card('AQ-004');
    expect(within(item).getByText('iş qeydində')).toBeInTheDocument();
    expect(
      within(item).getByText('İş qeydində: Sİ-031 · 26.10.2026 · gözləyir'),
    ).toBeInTheDocument();
    expect(buttons(item)).toEqual(['Görülüb']);
    const other = await card('AQ-005');
    expect(other.textContent).not.toMatch(/İş qeydində/);
    expect(buttons(other)).toEqual(['İş qeydinə çevir', 'Görülüb']);
  });

  test('T3 B2-4, B2-5, B2-9: an executed card is dimmed, has no «Görülüb», no late line, evaluation buttons, the due line only from the backend days', async () => {
    const links = [
      { workEntryId: 'w2', docNo: 'Sİ-904', workDate: '2026-10-20', status: 'PARTIAL' },
      { workEntryId: 'w1', docNo: 'Sİ-073', workDate: '2026-10-17', status: 'COMPLETED' },
    ];
    open([
      rec('AQ-006', {
        state: 'EXECUTED',
        dueDate: '2026-10-01',
        links,
        fact: [
          {
            workEntryId: 'w2',
            docNo: 'Sİ-904',
            materials: [
              {
                materialId: 'mat-f1-topaz',
                name: 'Topaz 100 EC',
                usedMilli: 1_000,
                unit: 'L',
                unitKey: 'LITRE',
                actualDoseMilli: 400_000,
                doseUnit: 'ML_PER_100L',
                deviationPct: 900,
              },
            ],
            diffReason: 'Bordo yox idi',
            doseReason: 'Güclü sirayət',
          },
          { workEntryId: 'w1', docNo: 'Sİ-073', materials: [], diffReason: null, doseReason: null },
        ],
        evaluationDueDays: 44,
      }),
      rec('AQ-007', { state: 'EXECUTED', links: [links[1]] }),
    ]);
    const item = await card('AQ-006');
    expect(item).toHaveClass('opacity-70');
    expect(item.textContent).not.toMatch(/Gecikib/);
    expect(within(item).getByText('icra olunub')).toBeInTheDocument();
    expect(
      within(item).getByText(
        '✓ icra olunub — Sİ-904 · 20.10.2026 · yarımçıq · Sİ-073 · 17.10.2026 · tamamlandı',
      ),
    ).toBeInTheDocument();
    expect(
      within(item).getByText(
        'Fakt: Sİ-904: Topaz 100 EC 1 L → 400 ml/100L (+900%) · fərq səbəbi: Bordo yox idi · doza səbəbi: Güclü sirayət · Sİ-073: material sərfi yazılmayıb',
      ),
    ).toBeInTheDocument();
    expect(
      within(item).getByText('İcradan 44 gün keçib — nəticəni qiymətləndirin'),
    ).toBeInTheDocument();
    expect(buttons(item)).toEqual(['Təsirli oldu', 'Təkrar lazımdır']);
    const fresh = await card('AQ-007');
    expect(fresh.textContent).not.toMatch(/İcradan/);
    expect(buttons(fresh)).toEqual(['Təsirli oldu', 'Təkrar lazımdır']);
  });

  test('T4 B2-6, B2-7: the result line in green / amber with the repeat number, no buttons', async () => {
    const at = '2026-10-22T09:00:00.000Z';
    open([
      rec('AQ-008', {
        state: 'EXECUTED',
        evaluation: { result: 'REPEAT', byName: 'Zaur Əliyev', at, repeatDocNo: 'AQ-099' },
      }),
      rec('AQ-009', {
        state: 'EXECUTED',
        evaluation: { result: 'EFFECTIVE', byName: 'Elçin Şəfa', at, repeatDocNo: null },
      }),
    ]);
    const repeat = within(await card('AQ-008')).getByText(
      `Nəticə: təkrar lazımdır → AQ-099 — Zaur Əliyev · ${formatDateTime(at)}`,
    );
    expect(repeat).toHaveClass('text-warning');
    const effective = within(await card('AQ-009')).getByText(
      `Nəticə: təsirli oldu — Elçin Şəfa · ${formatDateTime(at)}`,
    );
    expect(effective).toHaveClass('text-brand-700');
    expect(buttons(await card('AQ-008'))).toEqual([]);
    expect(buttons(await card('AQ-009'))).toEqual([]);
  });

  test('T5 B2-10: the closed line with and without the note', async () => {
    const doneAt = '2026-07-07T12:08:00.000Z';
    const done = { state: 'DONE', status: 'DONE', doneByName: 'Elçin Şəfa', doneAt };
    open([rec('AQ-001', { ...done, doneNote: 'Hell oldu' }), rec('AQ-002', done)]);
    const noted = await card('AQ-001');
    expect(
      within(noted).getByText(`✓ görülüb — Elçin Şəfa · ${formatDateTime(doneAt)} · Hell oldu`),
    ).toBeInTheDocument();
    expect(noted).toHaveClass('opacity-70');
    expect(within(noted).getByText('görülüb')).toBeInTheDocument();
    expect(buttons(noted)).toEqual([]);
    expect(
      within(await card('AQ-002')).getByText(`✓ görülüb — Elçin Şəfa · ${formatDateTime(doneAt)}`),
    ).toBeInTheDocument();
  });

  test('T6 B2-11 .. B2-13: structured lines with «—», a name-only dose, « + » join; a text-only main line; «yazdı: —»', async () => {
    open([
      rec('AQ-010', {
        parcelId: 'f1k2',
        method: 'SPRAY',
        dueDate: '2026-11-28',
        text: '',
        materials: [
          { materialId: 'm1', name: 'Topaz 100 EC', doseMilli: 40_000, doseUnit: 'ML_PER_100L' },
          { materialId: 'm2', name: 'Mis kuporosu', doseMilli: null, doseUnit: 'KG_PER_HA' },
        ],
      }),
      rec('AQ-011', {
        target: 'Monilioz',
        method: 'FERTIGATION',
        text: 'Küləksiz səhər',
        materials: [
          { materialId: 'm1', name: 'Bordo qarışığı', doseMilli: 2_500, doseUnit: 'KG_PER_HA' },
        ],
      }),
      rec('AQ-012', { authorName: null, text: 'Bütün bağa baxış' }),
    ]);
    const structured = await card('AQ-010');
    expect(within(structured).getByText('—', { selector: '[data-target]' })).toHaveClass(
      'text-sm',
      'font-bold',
    );
    expect(structured.textContent).toContain('Preparat: Topaz 100 EC 40 ml/100L + Mis kuporosu');
    expect(structured.textContent).toContain('Üsul: çiləmə');
    expect(structured.textContent).toContain('Son tarix: 28.11.2026');
    expect(structured.querySelector('[data-text]')).toBeNull();
    const withText = await card('AQ-011');
    expect(withText.textContent).toContain('Preparat: Bordo qarışığı 2,5 kq/ha');
    expect(withText.textContent).toContain('Üsul: fertiqasiya');
    expect(withText.textContent).toContain('Son tarix: —');
    expect(within(withText).getByText('Küləksiz səhər')).toHaveClass('text-compact', 'text-ink-3');
    const textOnly = await card('AQ-012');
    expect(within(textOnly).getByText('Bütün bağa baxış')).toHaveClass(
      'text-control',
      'font-medium',
    );
    expect(textOnly.textContent).not.toMatch(/Preparat:/);
    // A whole-orchard record says «bütün bağ» (owner Q688 b, OA3; the prototype names the orchard only, P:11834).
    expect(
      within(textOnly).getByText('20.11.2026 · Quba Bağı · bütün bağ · yazdı: —'),
    ).toBeInTheDocument();
  });

  test.each([
    ['aqronom@shoomla.az', ['Təsirli oldu', 'Təkrar lazımdır']],
    ['baxis@shoomla.az', []],
    ['menecer@shoomla.az', ['İş qeydinə çevir', 'Görülüb']],
  ])('T7 B2-14: %s sees only its buttons', async (email, expected) => {
    open([rec('AQ-001'), rec('AQ-002', { state: 'EXECUTED', taskDate: '2026-11-01' })], email);
    const items = within(await list()).getAllByRole('listitem');
    expect(items.flatMap(buttons)).toEqual(expected);
  });

  test('T8 B2-15, B2-16: late first, then open / in work, then executed / closed, the newest day, tie the newest written; merged over orchards', async () => {
    open(
      [
        rec('AQ-001', { farmId: 'f4', taskDate: '2026-11-25' }),
        rec('AQ-002', { farmId: 'f4', taskDate: '2026-11-28', state: 'EXECUTED' }),
        rec('AQ-003', { farmId: 'f4', taskDate: '2026-11-10', state: 'IN_WORK' }),
        rec('AQ-026', {
          farmId: 'f5',
          taskDate: '2026-11-01',
          isLate: true,
          lateDays: 3,
          dueDate: '2026-12-01',
        }),
        rec('AQ-027', {
          farmId: 'f5',
          taskDate: '2026-11-25',
          createdAt: '2026-11-25T10:00:00.000Z',
        }),
        rec('AQ-028', { farmId: 'f5', taskDate: '2026-11-30', status: 'DONE', state: 'DONE' }),
      ],
      'teskilat@shoomla.az',
      ALL_FARMS,
    );
    await card('AQ-028');
    expect(await order()).toEqual(['AQ-026', 'AQ-027', 'AQ-001', 'AQ-003', 'AQ-028', 'AQ-002']);
  });

  test('T9: the late line and the late border', async () => {
    open([rec('AQ-004', { isLate: true, lateDays: 6, dueDate: '2026-11-28' }), rec('AQ-005')]);
    const late = await card('AQ-004');
    expect(within(late).getByText('Gecikib 6 gün — son tarix 28.11.2026 idi')).toBeInTheDocument();
    expect(late).toHaveClass('border-warning-border');
    expect(await card('AQ-005')).toHaveClass('border-border');
  });
});
