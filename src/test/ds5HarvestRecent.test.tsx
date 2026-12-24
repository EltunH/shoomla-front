import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { PRODUCTS, USERS } from '@/mocks/fixtures';
import { apiError, ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice DS5 (docs/inventory/drafts/ds5-harvest-recent.md, behaviour table): «Bu mövsüm yığım — fakt» from
// `GET /v1/dashboard/season-yield` and «Son əməliyyatlar» from `GET /v1/dashboard/recent-operations`. Owner defaults:
// Q661 a (empty table: the head row only), Q662 b («8 035 kq»), Q663 a (no row click), Q668 a (403: no card).

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const YENI = 'yeni@shoomla.az';
const SEZON = 'sezon@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');

type YieldItem = {
  farmId: string;
  productId: string;
  seasonId: string;
  varietyId: string;
  harvestGram: number;
  sharePct?: number;
  varietyName?: string;
};
type Yield = { items: YieldItem[]; totalGram?: number };
type Recent = {
  items: {
    workEntryId: string;
    farmId: string;
    docNo: string;
    businessDate: string;
    taskTypeId: string;
    taskName: string;
    parcelId: string;
    parcelNo: number | null;
    productId: string | null;
    productName: string | null;
    status: 'PENDING' | 'COMPLETED' | 'PARTIAL' | 'CANCELLED';
  }[];
};

const item = (varietyId: string, harvestGram: number, extra: Partial<YieldItem> = {}) => ({
  farmId: 'f1',
  productId: 'prd-f1-alma',
  seasonId: 'season-f1-alma',
  varietyId,
  harvestGram,
  sharePct: 0,
  varietyName: '',
  ...extra,
});
const serveYield = (answer: Yield) =>
  server.use(http.get(`${v1}/dashboard/season-yield`, () => ok({ totalGram: 0, ...answer })));
const serveRecent = (answer: Recent) =>
  server.use(http.get(`${v1}/dashboard/recent-operations`, () => ok(answer)));
let entryNo = 0;
const op = (
  farmId: string,
  taskTypeId: string,
  parcelId: string,
  status: Recent['items'][number]['status'] = 'COMPLETED',
  businessDate = '2026-10-19',
) => {
  entryNo += 1;
  return {
    workEntryId: `we-ds5-${String(entryNo)}`,
    farmId,
    docNo: `Sİ-${String(entryNo)}`,
    businessDate,
    taskTypeId,
    taskName: 'Köhnə iş',
    parcelId,
    parcelNo: null,
    productId: null,
    productName: null,
    status,
  };
};
/** The parcel at position 1 of the orchard's product (seed data, not app code). */
const firstParcel = (farmId: string) => {
  const parcel = db.parcels.find(
    (row) => row.farmId === farmId && row.position === 1 && row.status === 'ACTIVE',
  )!;
  const product = PRODUCTS.find((row) => row.id === parcel.productId)!.name;
  return { id: parcel.id, product };
};

function mockFetch(email: string, path: string) {
  const user = USERS.find((row) => row.email === email)!;
  return fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
}
async function mockRead<T>(email: string, path: string) {
  const response = await mockFetch(email, path);
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.dashboard);
}
const yieldCard = () => screen.findByRole('region', { name: t('dashboard.yield.title') });
const recentCard = () => screen.findByRole('region', { name: t('dashboard.recent.title') });
const all = (root: HTMLElement, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
const texts = (root: HTMLElement, selector: string) =>
  all(root, selector).map((el) => plain(el.textContent));

describe('DS5 «Bu mövsüm yığım — fakt»', () => {
  test('DS5-9 .. DS5-12: names from the variety catalogue, «{kq} kq · {share}%», bar widths on the first row', async () => {
    serveYield({
      totalGram: 19_610_000,
      items: [
        item('var-f1-golden', 8_035_000, { sharePct: 41 }),
        item('var-f1-fuji', 5_605_000, { sharePct: 29 }),
        item('var-f1-golden', 55_000, { sharePct: 0, seasonId: 'other' }),
        item('var-f1-fuji', 2_500, { sharePct: 0, seasonId: 'other' }),
        item('var-f1-fuji', 1_260, { sharePct: 0, seasonId: 'third' }),
      ],
    });
    open();
    const card = await yieldCard();
    await waitFor(() => expect(texts(card, '[data-name]')[0]).toBe('Golden'));
    expect(texts(card, '[data-name]')).toEqual(['Golden', 'Fuji', 'Golden', 'Fuji', 'Fuji']);
    expect(texts(card, '[data-figure]')).toEqual([
      '8 035 kq · 41%',
      '5 605 kq · 29%',
      '55 kq · 0%',
      '2,5 kq · 0%',
      '1,3 kq · 0%',
    ]);
    expect(all(card, '[data-fill]').map((bar) => bar.style.width)).toEqual([
      '100%',
      '70%',
      '2%',
      '2%',
      '2%',
    ]);
  });

  test('DS5-3: the head total is the backend’s («19,61 t», «120 kq»)', async () => {
    const answers: [Yield, string][] = [
      [{ totalGram: 19_610_000, items: [item('var-f1-golden', 19_610_000)] }, '19,61 t'],
      [{ totalGram: 120_000, items: [item('var-f1-golden', 120_000)] }, '120 kq'],
    ];
    for (const [answer, shown] of answers) {
      serveYield(answer);
      open();
      const card = await yieldCard();
      await waitFor(() => expect(texts(card, '[data-total]')).toEqual([shown]));
      cleanup();
    }
  });

  test('DS5-9b (gate G-6): a sort deleted since the harvest is named from the row’s `varietyName` (AN-345)', async () => {
    serveYield({
      items: [
        item('var-f1-gone', 3_000_000, { varietyName: 'Köhnə sort' }),
        item('var-f1-golden', 2_000_000, { varietyName: 'GOLDEN_DELICIOUS' }),
      ],
    });
    open();
    const card = await yieldCard();
    await waitFor(() => expect(texts(card, '[data-name]')).toEqual(['Köhnə sort', 'Golden']));
  });

  test('DS5-7, DS5-8: at most 7 rows, in the backend’s order', async () => {
    const grams = [9, 8, 7, 6, 5, 4, 3, 2, 1].map((kg) => kg * 1000);
    serveYield({
      items: grams.map((gram, index) =>
        item('var-f1-golden', gram, { seasonId: `s${String(index)}` }),
      ),
    });
    open();
    const card = await yieldCard();
    await waitFor(() => expect(all(card, '[data-yield-row]')).toHaveLength(7));
    expect(texts(card, '[data-figure]').map((text) => text.split(' · ')[0])).toEqual([
      '9 kq',
      '8 kq',
      '7 kq',
      '6 kq',
      '5 kq',
      '4 kq',
      '3 kq',
    ]);
  });

  test('DS5-14: no harvest this season: the two empty lines, no total, no rows', async () => {
    open(YENI, 'f3');
    const card = await yieldCard();
    await waitFor(() =>
      expect(texts(card, '[data-empty]')).toEqual([
        `${t('dashboard.yield.emptyTitle')}${t('dashboard.yield.emptyText')}`,
      ]),
    );
    expect(all(card, '[data-empty] br')).toHaveLength(1);
    expect(all(card, '[data-total]')).toHaveLength(0);
    expect(all(card, '[data-yield-row]')).toHaveLength(0);
  });

  test('DS5-5: the mock answers the current season’s completed and partial harvest by farm × variety, most grams first', async () => {
    const today = todayIso();
    const data = await mockRead<Yield>(SAHIB, '/dashboard/season-yield?farmId=f1');
    // The seed's own figures summed here (test data): the harvest lines of f1 in a season of today.
    const seasons = db.seasons.filter(
      (season) =>
        season.farmId === 'f1' &&
        season.startOn <= today &&
        (season.endOn === null || season.endOn >= today),
    );
    const expected = new Map<string, number>();
    for (const entry of db.workEntries) {
      if (entry.farmId !== 'f1' || !['COMPLETED', 'PARTIAL'].includes(entry.status)) continue;
      const parcel = db.parcels.find((row) => row.id === entry.parcelId);
      const season = seasons.find(
        (row) =>
          row.productId === parcel?.productId &&
          row.startOn <= entry.businessDate &&
          (row.endOn === null || entry.businessDate <= row.endOn),
      );
      if (!season) continue;
      for (const line of entry.harvest) {
        const key = `${season.id}|${line.varietyId}`;
        expected.set(key, (expected.get(key) ?? 0) + line.quantityGram);
      }
    }
    expect(data.items.length).toBeGreaterThan(0);
    expect(
      new Map(data.items.map((row) => [`${row.seasonId}|${row.varietyId}`, row.harvestGram])),
    ).toEqual(expected);
    const grams = data.items.map((row) => row.harvestGram);
    expect(grams).toEqual(grams.toSorted((a, b) => b - a));
    expect(Object.keys(data)).toEqual(['totalGram', 'items']);
    expect(data).toMatchObject({ totalGram: grams.reduce((sum, gram) => sum + gram, 0) });
  });
});

describe('DS5 «Son əməliyyatlar»', () => {
  test('DS5-17 .. DS5-24: the rows: date, task name, «{product} bağı · {label}», header in the farm’s term', async () => {
    const parcel = firstParcel('f1');
    serveRecent({
      items: [
        op('f1', 'tt-f1-prune', parcel.id, 'COMPLETED', '2026-10-19'),
        op('f1', 'tt-f1-u-look', parcel.id, 'COMPLETED', '2026-10-17'),
      ],
    });
    open();
    const card = await recentCard();
    await waitFor(() => expect(all(card, '[data-recent-row]')).toHaveLength(2));
    expect(texts(card, 'th')).toEqual(['Tarix', 'Tip', 'Kvartal', 'Status']);
    expect(all(card, '[data-recent-row]').map((row) => texts(row, 'td'))).toEqual([
      ['19.10.2026', 'Budama', `${parcel.product} bağı · 1-ci kvartal`, 'tamamlandı'],
      ['17.10.2026', 'Baxış işi', `${parcel.product} bağı · 1-ci kvartal`, 'tamamlandı'],
    ]);
  });

  test('DS5-18: the header follows the orchard’s own term («Parsel»)', async () => {
    serveRecent({ items: [] });
    open(SEZON, 'f5');
    const card = await recentCard();
    await waitFor(() => expect(texts(card, 'th')).toEqual(['Tarix', 'Tip', 'Parsel', 'Status']));
  });

  test('DS5-19: the read asks the backend for 5 rows of the header farm', async () => {
    const reads = recordRequests('GET', '/dashboard/recent-operations');
    serveRecent({ items: [] });
    open();
    await recentCard();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    const query = new URL(reads[0]!).searchParams;
    expect([query.get('farmId'), query.get('limit')]).toEqual(['f1', '5']);
  });

  test('DS5-23, DS5-24: a task type no longer listed is named by the row’s `taskName` (BR-43); a parcel shows «—»', async () => {
    serveRecent({ items: [op('f1', 'tt-gone', 'parcel-gone')] });
    open();
    const card = await recentCard();
    await waitFor(() => expect(all(card, '[data-recent-row]')).toHaveLength(1));
    await waitFor(() =>
      expect(texts(all(card, '[data-recent-row]')[0]!, 'td')).toEqual([
        '19.10.2026',
        'Köhnə iş',
        '—',
        'tamamlandı',
      ]),
    );
  });

  test('BS2-A4: a parcel that is not listed is named by the row’s own product and number', async () => {
    serveRecent({
      items: [
        { ...op('f1', 'tt-f1-prune', 'parcel-gone'), parcelNo: 7, productName: 'Alma' },
        { ...op('f1', 'tt-f1-prune', 'parcel-gone'), parcelNo: null, productName: 'Alma' },
      ],
    });
    open();
    expect(await screen.findByText('Alma bağı · 7-ci kvartal')).toBeInTheDocument();
    expect(screen.getByText(/^Alma bağı · kvartal$/i)).toBeInTheDocument();
  });

  test('DS5-24 (gate G-7): an archived kvartal is named from the archived list, as the «Kvartallar» list reads it', async () => {
    const archived = db.parcels.find((row) => row.farmId === 'f5' && row.status === 'ARCHIVED')!;
    const product = PRODUCTS.find((row) => row.id === archived.productId)!.name;
    serveRecent({ items: [op('f5', 'tt-f5-harvest', archived.id)] });
    open(SEZON, 'f5');
    const card = await recentCard();
    await waitFor(() =>
      expect(texts(all(card, '[data-recent-row]')[0]!, 'td').slice(1, 3)).toEqual([
        'Məhsul yığımı',
        `${product} bağı · ${String(archived.position)}-cü parsel`,
      ]),
    );
  });

  test('DS5-21, DS5-26 (gate G-8): the seed reaches «yarımçıq» and «ləğv» among «Sezon Bağı»’s first five rows', async () => {
    const data = await mockRead<Recent>(SEZON, '/dashboard/recent-operations?farmId=f4');
    expect(data.items.map((row) => row.status)).toEqual(
      expect.arrayContaining(['PARTIAL', 'CANCELLED']),
    );
    open(SEZON, 'f4');
    const card = await recentCard();
    await waitFor(() =>
      expect(texts(card, '[data-recent-row] td:last-child')).toEqual(
        expect.arrayContaining(['yarımçıq', 'ləğv']),
      ),
    );
  });

  test('DS5-25, DS5-26: pills: COMPLETED green, CANCELLED red, PENDING and PARTIAL neutral grey (not the journal’s orange)', async () => {
    const parcel = firstParcel('f1');
    serveRecent({
      items: (['COMPLETED', 'CANCELLED', 'PENDING', 'PARTIAL'] as const).map((status) =>
        op('f1', 'tt-f1-prune', parcel.id, status),
      ),
    });
    open();
    const card = await recentCard();
    await waitFor(() => expect(all(card, '[data-recent-row]')).toHaveLength(4));
    const pills = all(card, '[data-recent-row] td:last-child span');
    expect(pills.map((pill) => plain(pill.textContent))).toEqual([
      'tamamlandı',
      'ləğv',
      'gözləyir',
      'yarımçıq',
    ]);
    expect(pills.map((pill) => pill.className.match(/bg-[a-z0-9-]+/)?.[0])).toEqual([
      'bg-brand-100',
      'bg-danger-soft',
      'bg-divider',
      'bg-divider',
    ]);
    expect(
      pills.map((pill) => pill.className.match(/text-(ink-3|brand-700|danger-strong)/)?.[0]),
    ).toEqual(['text-brand-700', 'text-danger-strong', 'text-ink-3', 'text-ink-3']);
  });

  test('DS5-28 (Q661 a): no rows: the head row only, no text', async () => {
    serveRecent({ items: [] });
    open();
    const card = await recentCard();
    await waitFor(() => expect(texts(card, 'th')).toHaveLength(4));
    expect(all(card, 'tbody tr')).toHaveLength(0);
    expect(plain(card.textContent)).toBe('Son əməliyyatlarTarixTipKvartalStatus');
  });

  test('DS5-32: «Bütün bağlar» reads farmId=all; each row is named from its own farm', async () => {
    const reads = recordRequests('GET', '/dashboard/recent-operations');
    const four = firstParcel('f4');
    const five = firstParcel('f5');
    serveRecent({
      items: [op('f5', 'tt-f5-harvest', five.id), op('f4', 'tt-f4-prune', four.id)],
    });
    open(TESKILAT, ALL_FARMS);
    const card = await recentCard();
    await waitFor(() =>
      expect(all(card, '[data-recent-row]').map((row) => texts(row, 'td').slice(1, 3))).toEqual([
        ['Məhsul yığımı', `${five.product} bağı · 1-ci parsel`],
        ['Budama', `${four.product} bağı · 1-ci kvartal`],
      ]),
    );
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('all');
  });

  test('DS5-31 (Q668 a): a 403 (no field-work read) shows no card and no error; the yield card stays', async () => {
    server.use(
      http.get(`${v1}/dashboard/recent-operations`, () =>
        apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed'),
      ),
    );
    serveYield({ items: [] });
    open();
    await yieldCard();
    await waitFor(() => expect(screen.queryByTestId('dashboard-recent')).toBeNull());
    // Long enough for the read to answer: the card never appears, no retry button anywhere in its place.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('region', { name: t('dashboard.recent.title') })).toBeNull();
  });

  test('DS5-20, DS5-21: the mock serves the journal order with cancelled rows, limit 5 by default, 422 outside 1 .. 20', async () => {
    const data = await mockRead<Recent>(SAHIB, '/dashboard/recent-operations?farmId=f1');
    expect(data.items).toHaveLength(5);
    expect(Object.keys(data.items[0]!)).toEqual([
      'workEntryId',
      'farmId',
      'docNo',
      'businessDate',
      'taskTypeId',
      'taskName',
      'parcelId',
      'parcelNo',
      'productId',
      'productName',
      'status',
    ]);
    const days = data.items.map((row) => row.businessDate);
    expect(days).toEqual(days.toSorted().reverse());
    const journal = await mockRead<{ id: string }[]>(SAHIB, '/work-entries?farmId=f1&limit=5');
    expect(data.items.map((row) => row.workEntryId)).toEqual(journal.map((row) => row.id));
    // A cancelled row stays (R-18): cancel the newest row, it is still first.
    const newest = data.items[0]!;
    db.workEntries.find((entry) => entry.id === newest.workEntryId)!.status = 'CANCELLED';
    const after = await mockRead<Recent>(SAHIB, '/dashboard/recent-operations?farmId=f1&limit=20');
    expect(after.items[0]).toMatchObject({
      workEntryId: newest.workEntryId,
      status: 'CANCELLED',
    });
    expect(after.items).toHaveLength(
      Math.min(20, db.workEntries.filter((entry) => entry.farmId === 'f1').length),
    );
    for (const limit of ['0', '21']) {
      const refused = await mockFetch(
        SAHIB,
        `/dashboard/recent-operations?farmId=f1&limit=${limit}`,
      );
      expect(refused.status).toBe(422);
    }
  });
});

describe('DS5 both cards', () => {
  test('DS5-15, DS5-30 (Q663 a), LT2-15: nothing in either card is interactive but the harvest card’s one «i» beside its title', async () => {
    const parcel = firstParcel('f1');
    serveYield({ items: [item('var-f1-golden', 120_000)] });
    serveRecent({ items: [op('f1', 'tt-f1-prune', parcel.id)] });
    open();
    const yieldBox = await yieldCard();
    const recent = await recentCard();
    await waitFor(() => expect(all(recent, '[data-recent-row]')).toHaveLength(1));
    const focusable =
      'a, button, input, select, textarea, [tabindex], [role="button"], [role="link"]';
    // LT2: the harvest card's sub moved into an «i» beside its title, its only control.
    const controls = all(yieldBox, focusable);
    expect(controls).toHaveLength(1);
    expect(controls[0]).toBe(within(yieldBox).getByRole('button', { name: t('common.explain') }));
    expect(all(recent, focusable)).toHaveLength(0);
  });

  test('DS5-33: the Mühasib, Menecer and Baxış read the same two answers as the Owner', async () => {
    const owner = await mockRead<Yield>(SAHIB, '/dashboard/season-yield?farmId=f1');
    const ownerRecent = await mockRead<Recent>(SAHIB, '/dashboard/recent-operations?farmId=f1');
    for (const email of [MUHASIB, MENECER, BAXIS]) {
      expect(await mockRead<Yield>(email, '/dashboard/season-yield?farmId=f1')).toEqual(owner);
      expect(await mockRead<Recent>(email, '/dashboard/recent-operations?farmId=f1')).toEqual(
        ownerRecent,
      );
    }
    open(BAXIS);
    const card = await recentCard();
    await waitFor(() => expect(all(card, '[data-recent-row]')).toHaveLength(5));
  });

  test('DS5-34: a failed yield read shows the error with retry in that card only; the recent table stays', async () => {
    let fail = true;
    server.use(
      http.get(`${v1}/dashboard/season-yield`, () =>
        fail
          ? apiError(500, 'INTERNAL', 'boom')
          : ok({
              totalGram: 120_000,
              items: [item('var-f1-golden', 120_000, { sharePct: 100 })],
            }),
      ),
    );
    const { user } = open();
    const box = await screen.findByTestId('dashboard-yield');
    const retry = await within(box).findByRole('button', { name: t('common.actions.retry') });
    const recent = await recentCard();
    await waitFor(() => expect(all(recent, '[data-recent-row]').length).toBeGreaterThan(0));
    fail = false;
    await user.click(retry);
    const card = await yieldCard();
    await waitFor(() => expect(texts(card, '[data-figure]')).toEqual(['120 kq · 100%']));
  });
});
