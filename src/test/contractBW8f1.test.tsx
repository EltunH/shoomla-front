// Group BW8f, sub-slice BW8f1 (docs/inventory/drafts/bw8f-plantings.md «BW8f1», rows F1-1 .. F1-17): the plantings
// list and the planting card move to the backend contract (api/openapi.json at 82533ed: `PlantingResponseDTO`,
// `PlantingDetailResponseDTO`, `PlantingLossResponseDTO`). The values the backend does not send yet (BR-22 the stored
// sort name, BR-39 the derived card figures, AN-293 the moved count) stay mock extras and show «—» or a neutral text
// without them (owner Q494 a, Q532 b); a system loss reason is labelled by `lossReasonId` (D-f1); the no-route reads
// (parcel summary, KPIs, season history) stay called (`pending`) and a 404 / 422 of them leaves «—», not an error box.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import type { z } from 'zod';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { plantingKeys } from '@/features/plantings/api/plantingsApi';
import type { plantingCardSchema, plantingSchema } from '@/features/plantings/schemas';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { withCounts } from '@/mocks/plantings';
import { apiError, page } from '@/mocks/respond';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type PlantingDto = ApiSchemas['PlantingResponseDTO'];
type DetailDto = ApiSchemas['PlantingDetailResponseDTO'];
type LossDto = ApiSchemas['PlantingLossResponseDTO'];

// The parsed rows carry every key the backend sends.
expectTypeOf<z.output<typeof plantingSchema>>().toExtend<PlantingDto>();
expectTypeOf<z.output<typeof plantingCardSchema>>().toExtend<DetailDto>();

/** A seed planting exactly as `PlantingResponseDTO`: no mock extra. */
function dtoOf(id: string): PlantingDto {
  const record = db.plantings.find((item) => item.id === id)!;
  const parcel = db.parcels.find((item) => item.id === record.parcelId)!;
  const full = withCounts(record, parcel, db.losses);
  return {
    id: record.id,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    farmId: parcel.farmId,
    parcelId: record.parcelId,
    varietyId: record.varietyId,
    productId: parcel.productId,
    sectionIndex: record.sectionIndex,
    rowRanges: record.rowRanges.map((range) => ({
      fromRow: range.fromRow,
      toRow: range.toRow,
      treesPerRow: range.treesPerRow ?? null,
    })),
    plantDate: record.plantDate,
    treeAge: record.treeAge,
    mode: record.mode,
    lifespanYears: record.lifespanYears,
    lifespanDefault: record.lifespanDefault,
    replantOfLossId: null,
    treeCount: full.treeCount,
    lostCount: full.lostCount,
    liveCount: full.liveCount,
  };
}

/** Every plantings list read answers the orchard's plantings exactly as the backend. */
function serveDtoList(change: (row: PlantingDto) => PlantingDto = (row) => row) {
  server.use(
    http.get(`${v1}/plantings`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId');
      const rows = db.plantings
        .filter((record) => db.parcels.some((p) => p.id === record.parcelId && p.farmId === farmId))
        .map((record) => change(dtoOf(record.id)));
      return page(rows, { page: 1, limit: 100, total: rows.length });
    }),
  );
}

const loss = (patch: Partial<LossDto> & Pick<LossDto, 'id' | 'qty' | 'reason'>): LossDto => ({
  createdAt: '2026-07-22T09:00:00.000Z',
  updatedAt: '2026-07-22T09:00:00.000Z',
  plantingId: 'e2',
  lossReasonId: null,
  lossDate: '2026-07-22',
  fromRow: 60,
  toRow: 62,
  filledByPlantingId: null,
  filledOn: null,
  movedToPlantingId: null,
  ...patch,
});

/** The card read of `id` answers the planting with these losses; every other `/plantings/{x}` read falls through. */
function serveCard(id: string, losses: LossDto[]) {
  server.use(
    http.get(`${v1}/plantings/:id`, ({ params }) =>
      params.id === id
        ? HttpResponse.json({ data: { ...dtoOf(id), losses } satisfies DetailDto })
        : undefined,
    ),
  );
}

/** Every GET whose path matches, from now to the end of the test. */
function reads(path: string | RegExp) {
  const seen: URL[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    const hit = typeof path === 'string' ? url.pathname.endsWith(path) : path.test(url.pathname);
    if (request.method === 'GET' && hit) seen.push(url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const keysOf = (url: URL) => [...new Set(url.searchParams.keys())].toSorted();

const notFound = () => apiError(404, 'NOT_FOUND', 'Cannot GET');

function openList(farm: string = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(MODULE_PATHS.plantings);
}
async function openPanel(parcelId: string, name: string | RegExp, tab = '', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs('sahib@shoomla.az');
  const app = renderApp(`${MODULE_PATHS.plantings}?parcel=${parcelId}${tab}`);
  const panel = await screen.findByRole('region', { name });
  return { ...app, panel };
}
const rowOf = (name: string) => screen.getAllByRole('button', { name })[0]!.closest('li')!;
const kpi = (label: string) => screen.findByRole('group', { name: label });

/** The f1k1 history tab in English: the loss lines are found on the screen (the region name is not needed). */
async function openHistoryInEnglish() {
  await i18n.changeLanguage('en');
  onTestFinished(async () => {
    await i18n.changeLanguage('az');
  });
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
}

async function inEnglish<T>(run: () => Promise<T>) {
  await i18n.changeLanguage('en');
  try {
    return await run();
  } finally {
    await i18n.changeLanguage('az');
  }
}

describe('F1-1 .. F1-6 the list and the card', () => {
  test('F1-1 one read per orchard, every page; rows exactly as PlantingResponseDTO parse and keep farmId / productId', async () => {
    const list = reads('/v1/plantings');
    serveDtoList();
    const { queryClient } = openList();
    expect(await screen.findByText('Golden · Fuji · Rozblov')).toBeInTheDocument();
    expect(list.length).toBeGreaterThan(0);
    for (const url of list) {
      expect(keysOf(url)).toEqual(['farmId', 'limit', 'page']);
      expect(url.searchParams.get('farmId')).toBe('f1');
      expect(url.searchParams.get('limit')).toBe('100');
    }
    const rows = queryClient.getQueryData<PlantingDto[]>(plantingKeys.list('f1'))!;
    expect(rows.find((row) => row.id === 'e2')).toMatchObject({
      farmId: 'f1',
      productId: db.parcels.find((parcel) => parcel.id === 'f1k1')!.productId,
      replantOfLossId: null,
    });
    const failed = queryClient
      .getQueryCache()
      .findAll()
      .map((query) => query.state.error as { code?: string } | null)
      .filter((error) => error?.code === 'CONTRACT');
    expect(failed).toEqual([]);
  });

  test('F1-2 a sort the list no longer has and no stored name: «—» in the list, the card and the land «Sortlar»', async () => {
    serveDtoList((row) => (row.id === 'e3' ? { ...row, varietyId: 'var-gone' } : row));
    openList();
    expect(await screen.findByText('Golden · Fuji · —')).toBeInTheDocument();
    cleanup();
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
    expect(await within(panel).findByRole('button', { name: /^—/ })).toBeInTheDocument();
    cleanup();
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.parcel('f1k1'));
    expect(await screen.findByText('Golden, Fuji, —')).toBeInTheDocument();
  });

  test('F1-3 with the mock’s BR-22 `varietyName` the stored name wins', async () => {
    serveDtoList((row) =>
      row.id === 'e3' ? ({ ...row, varietyName: 'Golden' } as PlantingDto) : row,
    );
    openList();
    expect(await screen.findByText('Golden · Fuji')).toBeInTheDocument();
  });

  test('F1-4 a card without the BR-39 figures: age and area «—», no life bar', async () => {
    serveDtoList();
    const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
    await user.click(await within(panel).findByRole('button', { name: /^Golden/ }));
    const age = within(panel).getByText(t('plantings.card.treeAge'), { selector: 'dt' });
    expect(age.nextElementSibling).toHaveTextContent(/^—$/);
    const area = within(panel).getByText(t('plantings.card.area'), { selector: 'dt' });
    expect(area.nextElementSibling).toHaveTextContent(/^—$/);
    expect(within(panel).queryByText(t('plantings.card.lifespan'))).not.toBeInTheDocument();
  });

  test('F1-5 without `rowsCount` the row map legend reads «—», not «0 cərgə»', async () => {
    serveDtoList();
    const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
    await user.click(within(panel).getByRole('button', { name: t('plantings.panel.tabs.rowMap') }));
    expect(
      await within(panel).findByText(t('plantings.rowMap.legendUnknown', { rows: '60–75' })),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByText(t('plantings.rowMap.legend', { count: 0, rows: '60–75' })),
    ).not.toBeInTheDocument();
  });

  test('F1-6 the standard lifespan reads «… · standart»; with neither lifespan the life row reads «—»', async () => {
    db.plantings = db.plantings.map((record) =>
      record.id === 'e2' ? { ...record, lifespanYears: null, lifespanDefault: null } : record,
    );
    const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
    await user.click(await within(panel).findByRole('button', { name: /^Golden/ }));
    const age = new Date().getFullYear() - 2018;
    expect(
      within(panel).getByText(t('plantings.card.lifeStandard', { age, life: 25, product: 'Alma' })),
    ).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: /^Golden/ }));
    await user.click(within(panel).getByRole('button', { name: /^Fuji/ }));
    const life = await within(panel).findByText(t('plantings.card.lifespan'));
    expect(life.parentElement).toHaveTextContent(/—$/);
  });
});

describe('F1-7 .. F1-10 the history', () => {
  test('F1-7 the card read is `?farmId` only; PlantingDetailResponseDTO parses; losses in the order sent', async () => {
    const cards = reads(/\/v1\/plantings\/e2$/);
    serveCard('e2', [
      loss({ id: 'l-a', qty: 7, reason: 'Birinci', lossDate: '2026-03-01' }),
      loss({ id: 'l-b', qty: 9, reason: 'İkinci', lossDate: '2026-05-01' }),
    ]);
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
    const first = await within(panel).findByText(
      t('plantings.history.loss', { qty: '7', reason: 'Birinci' }),
    );
    const second = within(panel).getByText(
      t('plantings.history.loss', { qty: '9', reason: 'İkinci' }),
    );
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cards.length).toBeGreaterThan(0);
    for (const url of cards) expect(keysOf(url)).toEqual(['farmId']);
  });

  test('F1-8 a system reason by its label (az and en), a user reason by its name, no reason id by the stored text', async () => {
    db.lossReasons = [
      ...db.lossReasons,
      {
        id: 'lr-f1-flood',
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
        farmId: 'f1',
        systemKey: null,
        name: 'Su basması',
        active: true,
      },
    ];
    serveCard('e2', [
      loss({ id: 'l-a', qty: 7, reason: 'Dried out', lossReasonId: 'lr-f1-dried_out' }),
      loss({ id: 'l-b', qty: 8, reason: 'Su basması', lossReasonId: 'lr-f1-flood' }),
      loss({ id: 'l-c', qty: 9, reason: 'Köhnə səbəb', lossReasonId: null }),
    ]);
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
    expect(
      await within(panel).findByText(t('plantings.history.loss', { qty: '7', reason: 'Quruma' })),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(t('plantings.history.loss', { qty: '8', reason: 'Su basması' })),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(t('plantings.history.loss', { qty: '9', reason: 'Köhnə səbəb' })),
    ).toBeInTheDocument();
  });

  test('F1-8 in English a system reason stored in az shows the English label', async () => {
    serveCard('e2', [
      loss({ id: 'l-a', qty: 7, reason: 'Quruma', lossReasonId: 'lr-f1-dried_out' }),
    ]);
    await openHistoryInEnglish();
    expect(
      await screen.findByText(t('plantings.history.loss', { qty: '7', reason: 'Dried out' })),
    ).toBeInTheDocument();
  });

  test('F1-9 a moved loss: the app’s own move text, no replant, no trash', async () => {
    serveCard('e2', [
      loss({ id: 'l-m', qty: 20, reason: 'Köçürüldü', movedToPlantingId: 'e-moved' }),
    ]);
    await inEnglish(async () => {
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs('sahib@shoomla.az');
      renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
      expect(
        await screen.findByText(t('plantings.history.moved', { qty: '20' })),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Köçürüldü/)).not.toBeInTheDocument();
    });
    cleanup();
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
    const text = await within(panel).findByText(t('plantings.history.moved', { qty: '20' }));
    // The move line has no button; Rozblov's loss (mock) keeps its own two.
    expect(within(text.closest('li')!).queryAllByRole('button')).toHaveLength(0);
  });

  test('F1-10 Q532 b: a 20-tree move without the AN-293 extras is one neutral badge «− 20 ağac»', async () => {
    serveDtoList((row) =>
      row.id === 'e7' ? { ...row, lostCount: 20, liveCount: row.treeCount - 20 } : row,
    );
    const { panel } = await openPanel('f1k3', /3-cü kvartal/);
    expect(
      await within(panel).findByText(t('plantings.card.treesBadge', { count: '20' })),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByText(t('plantings.card.lossBadge', { count: '20' })),
    ).not.toBeInTheDocument();
  });

  test('F1-10 with the mock’s AN-293 extras the move shows «20 köçürülüb» only, as today', async () => {
    db.losses = [
      ...db.losses,
      {
        ...db.losses[0]!,
        id: 'ls-move',
        plantingId: 'e7',
        qty: 20,
        reason: 'Köçürüldü',
        fromRow: 30,
        toRow: 30,
        movedToParcelId: 'f1k2',
        movedToPlantingId: 'e4',
        lossReasonId: null,
      },
    ];
    const { panel } = await openPanel('f1k3', /3-cü kvartal/);
    // Exactly this text: no «itki» or «ağac» badge joined to it.
    expect(
      await within(panel).findByText(t('plantings.card.movedBadge', { count: '20' })),
    ).toBeInTheDocument();
  });
});

describe('F1-11 .. F1-15 the reads the backend lacks (pending)', () => {
  test('F1-11 the parcel summary is still read `?farmId,page,limit`; drift #2, #3 are pending (BR-39)', async () => {
    const sums = reads('/v1/plantings/parcel-summary');
    openList();
    await waitFor(() => expect(rowOf('1-ci kvartal')).toHaveTextContent('5 710 ağac'));
    expect(sums.length).toBeGreaterThan(0);
    for (const url of sums) expect(keysOf(url)).toEqual(['farmId', 'limit', 'page']);
    for (const key of ['limit', 'page']) {
      const entry = contractDrift.find(
        (item) => item.op === 'GET /v1/plantings/{id}' && item.key === key,
      );
      expect(entry?.slice).toBe('pending');
      expect(entry?.note).toMatch(/BR-39/);
    }
  });

  test('F1-12 a summary 404 leaves trees, sort count, maturity and harvest «—»; no error box; list and panel work', async () => {
    server.use(http.get(`${v1}/plantings/parcel-summary`, notFound));
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
    await screen.findAllByRole('button', { name: '1-ci kvartal' });
    const row = rowOf('1-ci kvartal');
    expect(within(row).queryByText(/ağac$/)).not.toBeInTheDocument();
    expect(
      within(panel).getByText(t('plantings.panel.summaryUnknown', { area: '3,88 ha' })),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(t('plantings.panel.harvestLabel'), { exact: false }),
    ).toHaveTextContent(/—$/);
    expect(
      screen.queryByRole('button', { name: t('common.actions.retry') }),
    ).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /^Golden/ })).toBeInTheDocument();
  });

  test('F1-12 the real backend’s 422 on the id pipe reads the same', async () => {
    server.use(
      http.get(`${v1}/plantings/parcel-summary`, () =>
        apiError(422, 'VALIDATION', 'Validation failed (uuid is expected)'),
      ),
    );
    await openPanel('f1k1', 'Alma · 1-ci kvartal');
    await screen.findAllByRole('button', { name: '1-ci kvartal' });
    expect(
      screen.queryByRole('button', { name: t('common.actions.retry') }),
    ).not.toBeInTheDocument();
  });

  test('F1-13 KPIs read `?farmId=f1` and `?farmId=all`; a 404 leaves the three cards «—», no error box', async () => {
    const kpis = reads('/v1/plantings/kpis');
    server.use(http.get(`${v1}/plantings/kpis`, notFound));
    openList();
    for (const label of ['area', 'trees', 'harvest'] as const) {
      const card = await kpi(t(`plantings.kpi.${label}`));
      await waitFor(() => expect(within(card).getByText('—')).toBeInTheDocument());
    }
    expect(
      screen.queryByRole('button', { name: t('common.actions.retry') }),
    ).not.toBeInTheDocument();
    expect(kpis.map((url) => url.searchParams.get('farmId'))).toContain('f1');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    await waitFor(() => expect(kpis.map((url) => url.searchParams.get('farmId'))).toContain('all'));
  });

  test('F1-14 a season history 404: the loss lines and their buttons still render', async () => {
    server.use(http.get(`${v1}/plantings/:id/seasons`, notFound));
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
    expect(
      await within(panel).findByText(t('plantings.history.loss', { qty: '150', reason: 'Quruma' })),
    ).toBeInTheDocument();
    expect(
      within(panel).getAllByRole('button', { name: t('plantings.history.replant') }).length,
    ).toBe(2);
    expect(
      screen.queryByRole('button', { name: t('common.actions.retry') }),
    ).not.toBeInTheDocument();
    expect(contractDrift.find((item) => item.op === 'GET /v1/plantings/{id}/seasons')?.slice).toBe(
      'pending',
    );
  });

  test('F1-15 with the mock’s season history the season cards show as today', async () => {
    const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
    expect(
      (await within(panel).findAllByText(t('plantings.history.seasonStatus.DONE'))).length,
    ).toBeGreaterThan(0);
  });
});

describe('F1-16 .. F1-17 scope and rights', () => {
  test('F1-16 «Bütün bağlar»: one list read per orchard; `farmId=all` only on the KPI read', async () => {
    const lists = reads('/v1/plantings');
    const kpis = reads('/v1/plantings/kpis');
    openList(ALL_FARMS);
    await screen.findByRole('heading', { name: 'Quba Bağı · Alma' });
    const farms = lists.map((url) => url.searchParams.get('farmId'));
    expect(farms).toContain('f1');
    expect(farms).toContain('f2');
    expect(farms).not.toContain('all');
    await waitFor(() => expect(kpis.length).toBeGreaterThan(0));
    for (const url of kpis) expect(url.searchParams.get('farmId')).toBe('all');
  });

  test('F1-17 the Viewer reads the panel without write controls', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('baxis@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
    await user.click(await within(panel).findByRole('button', { name: /^Golden/ }));
    expect(within(panel).queryByRole('button', { name: t('plantings.card.edit') })).toBeNull();
    expect(within(panel).queryByRole('button', { name: t('plantings.card.loss') })).toBeNull();
  });

  test('F1-17 the Manager gets the write controls', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('menecer@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
    await user.click(await within(panel).findByRole('button', { name: /^Golden/ }));
    expect(
      within(panel).getByRole('button', { name: t('plantings.card.edit') }),
    ).toBeInTheDocument();
  });

  test('F1-17 the Mühasib has no Əkmələr in the menu (Q19 a)', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('muhasib@shoomla.az');
    renderApp(MODULE_PATHS.dashboard);
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    await within(nav).findAllByRole('link');
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label') ?? link.textContent.trim()),
    ).not.toContain(t('shell.nav.plantings'));
  });
});
