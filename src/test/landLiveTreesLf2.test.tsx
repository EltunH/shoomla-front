// S3 group LF, slice LF2 (inventory docs/inventory/drafts/land-live-trees-lf2.md L-1 .. L-16, audit LND-11): the land
// tree figures are the planted live trees (plantings minus losses and moves, P:7979-7981), the capacity shows next to
// them only where a kvartal is not full (live < round(capacity × 0.98), P:10680). Built on the «Tövsiyəm» line of owner
// Q394 b: live everywhere; a grey «tutum ≈N» in the ledger row, the phone card and the detail «Ölçü» with the 98 %
// rule; the KPI and the summaries live only; the KPI «Tutum — …» hint removed. The backend sends the live count and the
// flag (AN-274, mocked); the app only formats. Seed (2026-11-19): f1k1 live 5 710 / capacity 5 880 (Fuji loss 150 on
// rows 60-62 open), f1k2 6 000 / 6 000, f1k3 2 816 / 2 816, f1k4 920 / 920; f2k3 1 350 / 1 800, f2k4 0 / 800.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { serveRequestedParcelKeys } from './requestedParcelKeys';

vi.setConfig({ testTimeout: 20_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

async function api(path: string, email = 'sahib@shoomla.az') {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: unknown }).data;
}
type Figures = {
  id?: string;
  productId?: string;
  liveTreeCount?: number;
  isBelowCapacity?: boolean;
};
const parcelsOf = async (farmId: string) =>
  ((await api(`/parcels?farmId=${farmId}&limit=100`)) as Figures[]).map(
    ({ id, liveTreeCount, isBelowCapacity }) => ({ id, liveTreeCount, isBelowCapacity }),
  );
const parcelRow = (id: string) => db.parcels.find((parcel) => parcel.id === id)!;

// The capacity flag is asked of the backend (request R-2 of slice B1); the screens show it when it comes.
beforeEach(serveRequestedParcelKeys);

describe('LF2 mock backend (AN-274)', () => {
  test('the farm rollup and the group totals carry the live count; the capacity stays', async () => {
    expect(await api('/farms/f1')).toMatchObject({ treeCount: 15_616, liveTreeCount: 15_446 });
    expect(await api('/farms/f2')).toMatchObject({ treeCount: 27_672, liveTreeCount: 26_422 });
    expect(await api('/parcels/groups?farmId=f1')).toEqual([
      expect.objectContaining({
        productId: 'prd-f1-alma',
        treeCount: 14_696,
        liveTreeCount: 14_526,
      }),
      expect.objectContaining({ productId: 'prd-f1-saftali', treeCount: 920, liveTreeCount: 920 }),
    ]);
  });

  test('every parcel read carries its live count and the 98 % flag', async () => {
    expect(await parcelsOf('f1')).toEqual([
      { id: 'f1k1', liveTreeCount: 5710, isBelowCapacity: true },
      { id: 'f1k2', liveTreeCount: 6000, isBelowCapacity: false },
      { id: 'f1k3', liveTreeCount: 2816, isBelowCapacity: false },
      { id: 'f1k4', liveTreeCount: 920, isBelowCapacity: false },
    ]);
    expect(await api('/parcels/f2k4?farmId=f2')).toMatchObject({
      liveTreeCount: 0,
      isBelowCapacity: true,
    });
  });

  test('B-3, B-4: the flag is live < round(capacity × 0.98): at the edge it is off, one tree under it is on', async () => {
    const f1k2 = parcelRow('f1k2');
    // round(6122 × 0.98) = 6000: 6 000 live is full.
    f1k2.treeCount = 6122;
    expect((await parcelsOf('f1'))[1]).toMatchObject({ isBelowCapacity: false });
    // round(6123 × 0.98) = 6001.
    f1k2.treeCount = 6123;
    expect((await parcelsOf('f1'))[1]).toMatchObject({ isBelowCapacity: true });
  });

  test('B-6: no capacity and no planting: 0 live, no capacity part', async () => {
    db.plantings = db.plantings.filter((record) => record.parcelId !== 'f1k4');
    parcelRow('f1k4').treeCount = 0;
    expect((await parcelsOf('f1'))[3]).toEqual({
      id: 'f1k4',
      liveTreeCount: 0,
      isBelowCapacity: false,
    });
  });

  test('B-10: a loss counts against the live trees; voided, the trees are back', async () => {
    db.losses = db.losses.filter((loss) => loss.id !== 'ls-e2-1');
    expect(await api('/farms/f1')).toMatchObject({ liveTreeCount: 15_596 });
    expect((await parcelsOf('f1'))[0]).toMatchObject({
      liveTreeCount: 5860,
      isBelowCapacity: false,
    });
  });

  test('L-13: an archived kvartal is out of every figure', async () => {
    parcelRow('f1k1').status = 'ARCHIVED';
    expect(await api('/farms/f1')).toMatchObject({ liveTreeCount: 9736 });
    expect(await api('/parcels/groups?farmId=f1')).toEqual([
      expect.objectContaining({ productId: 'prd-f1-alma', liveTreeCount: 8816 }),
      expect.objectContaining({ liveTreeCount: 920 }),
    ]);
  });

  test('B-12: every reading role gets the same figures', async () => {
    for (const email of ['muhasib@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az'])
      expect([email, await api('/farms/f1', email)]).toEqual([
        email,
        expect.objectContaining({ liveTreeCount: 15_446 }),
      ]);
  });
});

const open = (
  login = 'sahib@shoomla.az',
  selection = 'f1',
  path: string = MODULE_PATHS.orchards,
) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(path);
};
const kpi = async (label: string) => {
  const card = (await screen.findByText(label, { selector: 'p, span' })).closest(
    'div',
  )?.parentElement;
  if (!card) throw new Error(`no KPI card ${label}`);
  return card;
};
/** The first row of that name: the Alma group comes first («1-ci kvartal» is also Şaftalı's f1k4). */
const ledgerRow = (table: HTMLElement, name: string) => {
  const row = within(table).getAllByRole('link', { name })[0]?.closest('[role="row"]');
  if (!(row instanceof HTMLElement)) throw new Error(`no row ${name}`);
  return row;
};
const card = (name: string) => {
  const link = screen
    .getAllByRole('link', { name: new RegExp(`^${name}`) })
    .find((item) => item.closest('li'));
  if (!link) throw new Error(`no card ${name}`);
  return link;
};

describe('LF2 land list (L-1 .. L-8, Q394 b)', () => {
  test('L-1, L-2, L-3: the KPI «Ümumi ağac» is the live count, no capacity hint', async () => {
    open();
    const trees = await kpi('Ümumi ağac');
    await waitFor(() => expect(within(trees).getByText('15 446')).toBeInTheDocument());
    expect(screen.queryByText('Ağac (tutum)')).not.toBeInTheDocument();
    expect(document.querySelector('[title^="Tutum —"]')).toBeNull();
  });

  test('L-4, L-5: header «Ağac»; the row shows the live count, a grey «tutum ≈N» only below 98 %', async () => {
    open();
    const table = await screen.findByRole('table');
    await within(table).findAllByRole('link', { name: '1-ci kvartal' });
    const header = within(table)
      .getAllByRole('columnheader')
      .find((cell) => cell.textContent === 'Ağac');
    expect(header).toBeDefined();
    expect(header).not.toHaveAttribute('title');
    await waitFor(() =>
      expect(plain(ledgerRow(table, '1-ci kvartal').textContent)).toContain('5 710tutum ≈5 880'),
    );
    expect(plain(ledgerRow(table, '2-ci kvartal').textContent)).toContain('6 000');
    expect(ledgerRow(table, '2-ci kvartal')).not.toHaveTextContent('tutum');
  });

  test('L-6, L-7: the orchard and fruit-group summaries count the live trees', async () => {
    open();
    const table = await screen.findByRole('table');
    expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
    expect(within(table).getByText('3 kvartal · 9,7 ha · 14 526 ağac')).toBeInTheDocument();
    expect(within(table).getByText('1 kvartal · 1,4 ha · 920 ağac')).toBeInTheDocument();
  });

  test('L-8: the phone card chip «{live} ağac», a grey «tutum ≈N» only below 98 %', async () => {
    open();
    await screen.findByRole('table');
    await waitFor(() => expect(card('1-ci kvartal')).toHaveTextContent('5 710 ağac'));
    expect(within(card('1-ci kvartal')).getByText('tutum ≈5 880')).toBeInTheDocument();
    expect(card('2-ci kvartal')).toHaveTextContent('6 000 ağac');
    expect(card('2-ci kvartal')).not.toHaveTextContent('tutum');
  });

  test('L-14: «Bütün bağlar» gives the live trees per orchard, no sum of its own', async () => {
    open('sahib@shoomla.az', 'all');
    const trees = await kpi('Ümumi ağac');
    await waitFor(() => expect(within(trees).getByText('—')).toBeInTheDocument());
    const table = await screen.findByRole('table');
    expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
    expect(within(table).getByText('4 parsel · 9,6 ha · 26 422 ağac')).toBeInTheDocument();
  });

  test('B-7: the empty orchard reads 0 trees', async () => {
    open('yeni@shoomla.az', 'f3');
    const trees = await kpi('Ümumi ağac');
    await waitFor(() => expect(within(trees).getByText('0')).toBeInTheDocument());
  });

  test('B-12: Aqronom reads the same live figures', async () => {
    open('aqronom@shoomla.az');
    const trees = await kpi('Ümumi ağac');
    await waitFor(() => expect(within(trees).getByText('15 446')).toBeInTheDocument());
  });
});

describe('LF2 kvartal detail «Ölçü» (L-9 .. L-11)', () => {
  const size = async () =>
    plain((await screen.findByText(t('land.detail.size'))).nextElementSibling?.textContent ?? '');

  test('B-3: a full kvartal has no capacity part', async () => {
    open('sahib@shoomla.az', 'f1', ROUTES.parcel('f1k2'));
    await waitFor(async () => expect(await size()).toBe('4,0 ha · 6 000 ağac · 60 cərgə'));
  });

  test('B-4: a partly planted kvartal shows «tutum ≈N»', async () => {
    open('sahib@shoomla.az', 'f1', ROUTES.parcel('f1k1'));
    await waitFor(async () =>
      expect(await size()).toBe('3,9 ha · 5 710 ağac · tutum ≈5 880 · 84 cərgə'),
    );
  });

  test('B-5, L-11: an unplanted kvartal shows «0 ağac» and the capacity', async () => {
    open('sahib@shoomla.az', 'f2', ROUTES.parcel('f2k4'));
    await waitFor(async () =>
      expect(await size()).toMatch(/ ha · 0 ağac · tutum ≈800 · 20 cərgə$/),
    );
  });
});

describe('LF2 a planting write refreshes the land figures (B-10)', () => {
  test('a voided loss on the kvartal detail raises the KPI, the summary and the row on the list', async () => {
    const { user, router } = open();
    const trees = await kpi('Ümumi ağac');
    await waitFor(() => expect(within(trees).getByText('15 446')).toBeInTheDocument());
    await router.navigate(`${ROUTES.parcel('f1k1')}?row=61`);
    const scope = await screen.findByTestId('row-card');
    await user.click(
      await within(scope).findByRole('button', { name: t('plantings.lossVoid.trash') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('plantings.lossVoid.title') });
    await user.type(within(dialog).getByRole('textbox'), 'say səhv yazılıb');
    await user.click(within(dialog).getByRole('button', { name: t('plantings.lossVoid.submit') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await router.navigate(MODULE_PATHS.orchards);
    const after = await kpi('Ümumi ağac');
    await waitFor(() => expect(within(after).getByText('15 596')).toBeInTheDocument());
    const table = await screen.findByRole('table');
    expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 596 ağac')).toBeInTheDocument();
    expect(ledgerRow(table, '1-ci kvartal')).not.toHaveTextContent('tutum');
  });
});
