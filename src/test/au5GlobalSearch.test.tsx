import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useStockViewStore } from '@/features/materials/store/useStockViewStore';
import { usePlantSearchStore } from '@/features/plantings/store/usePlantSearchStore';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice AU5 (docs/inventory/drafts/shell-global-search-au5.md, behaviour table B-1 .. B-20): the header search. The
// backend matches, ranks, cuts at 8 and drops what the caller may not read (AN-25 / BR-89, mocked); the app sends the
// trimmed text from 2 characters, after a pause, and words the rows (P:205-219, P:14323-14344).

const v1 = `${env.apiBaseUrl}/v1`;
const SEARCH = `${v1}/search`;
const SAHIB = 'sahib@shoomla.az';
const OPERATOR = 'operator@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const AQRONOM = 'aqronom@shoomla.az';
const plain = (text: string) => text.replace(/ /g, ' ');

type Hit = { kind: string; farmId: string; farmName?: string; amount?: number | null };
async function ask(email: string, query: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${SEARCH}?${query}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const json = (await response.json()) as { data?: Hit[]; error?: { code: string } };
  return { status: response.status, hits: json.data ?? [], error: json.error };
}

/** The Sahib edits a role's level or toggle in the role editor (RE1 / RE2 API). */
async function sahibPut(path: string, body: Record<string, unknown>) {
  const sahib = USERS.find((item) => item.email === SAHIB)!;
  const headers = { Authorization: `Bearer ${issueSession(sahib.id).accessToken}` };
  const roles = (await (await fetch(`${v1}/roles?farmId=f1`, { headers })).json()) as {
    data: { role: string; updatedAt: string }[];
  };
  const row = roles.data.find((item) => item.role === body.role)!;
  const response = await fetch(`${v1}${path}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ farmId: 'f1', updatedAt: row.updatedAt, ...body, role: undefined }),
  });
  expect(response.status).toBe(200);
}

function open(email = SAHIB, selection = 'f1', path: string = MODULE_PATHS.dashboard) {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(path);
}
const box = () => screen.findByRole('combobox', { name: /Axtarış/ });
const list = () => screen.findByRole('listbox', { name: 'Axtarış nəticələri' });
/** Each row as «label | sub». */
const rows = (root: HTMLElement) =>
  within(root)
    .queryAllByRole('option')
    .map((option) =>
      [...option.querySelectorAll('span')].map((part) => plain(part.textContent)).join(' | '),
    );
async function search(text: string, email = SAHIB, selection = 'f1') {
  const view = open(email, selection);
  const input = await box();
  await view.user.type(input, text);
  return { ...view, input };
}

beforeEach(() => {
  usePlantSearchStore.setState({ search: '' });
  useStockViewStore.getState().set({ stateFilter: null, search: '', category: null });
});

describe('mock GET /v1/search (BR-89)', () => {
  test('B-1: under 2 trimmed characters the backend answers no hit (vault 3.16-cross-cutting.md:77)', async () => {
    expect(await ask(SAHIB, 'q=G')).toEqual({ status: 200, hits: [], error: undefined });
    expect(await ask(SAHIB, 'q=%20g%20')).toEqual({ status: 200, hits: [], error: undefined });
  });

  test('B-5: at most 8 hits', async () => {
    const { hits } = await ask(SAHIB, 'q=S%C4%B0-0');
    expect(hits).toHaveLength(8);
    expect(hits.every((hit) => hit.kind === 'WORK')).toBe(true);
  });

  test('B-4: case and ə / ı fold (owner Q434 a): «BAKI» = «bakı», «aaf meyve» finds «Aaf Meyvə»', async () => {
    const lower = await ask(SAHIB, 'q=bak%C4%B1');
    const upper = await ask(SAHIB, 'q=BAKI');
    expect(lower.hits.length).toBeGreaterThan(0);
    expect(upper.hits).toEqual(lower.hits);
    expect((await ask(SAHIB, 'q=aaf%20meyve')).hits).toContainEqual(
      expect.objectContaining({ kind: 'PARTY', name: 'Aaf Meyvə MMC' }),
    );
  });

  test('B-9 / B-10 / B-11: a role gets hits of the modules it reads only (owner Q432 a)', async () => {
    expect((await ask(OPERATOR, 'q=bak%C4%B1')).hits).toEqual([]);
    const operator = await ask(OPERATOR, 'q=Bordo');
    expect(operator.hits.map((hit) => hit.kind)).toEqual(['MATERIAL']);
    // The Mühasib has no Sahə işləri or Əkmələr (DEFAULT_LEVELS); the prototype gave it work entries (au5 R).
    expect((await ask(MUHASIB, 'q=S%C4%B0-0')).hits).toEqual([]);
    expect((await ask(MUHASIB, 'q=Go')).hits.map((hit) => hit.kind)).not.toContain('PLANTING');
    const kinds = new Set((await ask(AQRONOM, 'q=1-ci')).hits.map((hit) => hit.kind));
    expect([...kinds].every((kind) => kind === 'PARCEL' || kind === 'WORK')).toBe(true);
  });

  test('B-12: every farm of the caller’s scope, each hit with its farm’s name (owner Q433 c)', async () => {
    const sahib = await ask(SAHIB, 'q=Topaz');
    expect(sahib.hits.map((hit) => hit.farmId)).toEqual(expect.arrayContaining(['f1', 'f2']));
    expect(sahib.hits.every((hit) => typeof hit.farmName === 'string' && hit.farmName)).toBe(true);
    const sezon = await ask('sezonbaxis@shoomla.az', 'q=Go');
    expect(sezon.hits.length).toBeGreaterThan(0);
    expect(sezon.hits.every((hit) => hit.farmId === 'f4' || hit.farmId === 'f5')).toBe(true);
  });

  test('B-15: finance amounts with Maliyyə «Baxır» (owner rule Q611: it brings the money read)', async () => {
    // Q611 (OA4): the money first, then Maliyyə; a role without money has no Maliyyə, so no finance hit.
    expect((await ask(OPERATOR, 'q=GS-0')).hits).toEqual([]);
    await sahibPut('/roles/OPERATOR/modules/finance/toggles/SEE_MONEY', {
      role: 'OPERATOR',
      on: true,
    });
    await sahibPut('/roles/OPERATOR/modules/finance', { role: 'OPERATOR', level: 'VIEW' });
    const { hits } = await ask(OPERATOR, 'q=GS-0');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit.kind === 'FINANCE' && typeof hit.amount === 'number')).toBe(
      true,
    );
    expect((await ask(SAHIB, 'q=GS-0')).hits.every((hit) => typeof hit.amount === 'number')).toBe(
      true,
    );
  });
});

describe('header search box', () => {
  test('B-0: the box is live, without the «Tezliklə» hint, with the farm’s term (G-1, G-19)', async () => {
    open();
    const input = await box();
    expect(input).toBeEnabled();
    expect(input.closest('[title]')).toBeNull();
    expect(input).toHaveAttribute('placeholder', expect.stringMatching(/^Axtarış: müştəri, /));
  });

  test('B-1: «G», « », « g » send nothing and show no list', async () => {
    const requests = recordRequests('GET', '/v1/search');
    const { user, input } = await search('G');
    await user.clear(input);
    await user.type(input, '  ');
    await user.clear(input);
    await user.type(input, ' g ');
    await act(() => delay(400));
    expect(requests).toEqual([]);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  test('B-3: «bakı» lists the backend hits worded as the prototype rows, each with its farm', async () => {
    await search('bakı');
    const root = await list();
    expect(rows(root)).toEqual([
      'GS-005 · Bakı Marketləri ASC | Quba Bağı · Gəlir · 400 ₼',
      'GS-001 · Bakı Marketləri ASC | Quba Bağı · Gəlir · 960 ₼',
      'GS-006 · Bakı Marketləri ASC | Quba Bağı · Gəlir · 180 ₼',
      'Bakı Marketləri ASC · Quba Bağı | Müştəri · Reyestr',
      'Bakı Marketləri ASC · Şamaxı Bağı | Müştəri · Reyestr',
    ]);
  });

  test('B-2 / B-6: plantings, kvartals, materials and work rows', async () => {
    const view = await search('Go');
    expect(rows(await list())).toContain('Golden — Alma | Quba Bağı · 1-ci kvartal · əkmə');
    await view.user.clear(view.input);
    await view.user.type(view.input, 'Parsinka');
    await waitFor(async () =>
      expect(rows(await list())).toEqual([
        'Parsinka (stolba) | Quba Bağı · Anbarda · 1 465 ədəd · Quba Bağı anbarı',
        'Parsinka (stolba) | Quba Bağı · Yararsız · 35 ədəd · Yolda qırıldı',
        'MA-004 · Parsinka (stolba) — anbar alışı | Quba Bağı · Sərmayə · 0 ₼',
      ]),
    );
    await view.user.clear(view.input);
    await view.user.type(view.input, 'Sİ-015');
    await waitFor(async () =>
      expect(rows(await list())).toEqual([
        'Sİ-015 · Budama | Quba Bağı · Alma bağı · 1-ci kvartal · 27.10.2026 · gözləyir',
      ]),
    );
  });

  test('B-2: kvartal rows under «Bütün bağlar» name the farm in its own term (Şamaxı: Parsel)', async () => {
    await search('1-ci', SAHIB, 'all');
    await waitFor(async () => {
      const found = rows(await list());
      expect(found).toContain('Alma bağı · 1-ci kvartal | Quba Bağı · kvartal');
      expect(found).toContain('Üzüm bağı · 1-ci parsel | Şamaxı Bağı · parsel');
    });
  });

  test('B-16: under «Bütün bağlar» a party row names its farm, as the Registry list (P:9799)', async () => {
    await search('bakı', SAHIB, 'all');
    await waitFor(async () =>
      expect(rows(await list())).toEqual(
        expect.arrayContaining([
          'Bakı Marketləri ASC · Quba Bağı | Müştəri · Reyestr',
          'Bakı Marketləri ASC · Şamaxı Bağı | Müştəri · Reyestr',
        ]),
      ),
    );
  });

  test('B-3b: a sale without a party reads its number alone, as `r.party||r.cat` (P:14340; G-8)', async () => {
    await search('GS-004');
    expect(rows(await list())).toEqual(['GS-004 | Quba Bağı · Gəlir · 210 ₼']);
  });

  test('B-13: no hit shows «Nəticə tapılmadı»', async () => {
    await search('zzzz');
    expect(await screen.findByText('Nəticə tapılmadı')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  test('B-20: one request after the pause, for the whole text', async () => {
    const requests = recordRequests('GET', '/v1/search');
    await search('bakı');
    await list();
    expect(requests.map((url) => new URL(url).searchParams.get('q'))).toEqual(['bakı']);
    // The scope is the caller's, not the header farm (owner Q433 c).
    expect(new URL(requests[0]!).searchParams.has('farmId')).toBe(false);
  });

  test('B-12: on one farm the hits of every held farm, each naming its farm (owner Q433 c)', async () => {
    await search('Topaz', SAHIB, 'f2');
    await waitFor(async () => {
      const found = rows(await list()).filter((row) => row.startsWith('Topaz 100 EC |'));
      expect(found).toEqual([
        expect.stringMatching(/^Topaz 100 EC \| Quba Bağı · Anbarda · /),
        expect.stringMatching(/^Topaz 100 EC \| Şamaxı Bağı · Anbarda · /),
      ]);
    });
  });

  test('B-20: the last text wins over a slower earlier answer', async () => {
    server.use(
      http.get(SEARCH, async ({ request }) => {
        if (new URL(request.url).searchParams.get('q') === 'Bordo') await delay(900);
      }),
    );
    const view = await search('Bordo');
    await act(() => delay(300));
    await view.user.clear(view.input);
    await view.user.type(view.input, 'bakı');
    await waitFor(async () =>
      expect(rows(await list())).toContain('Bakı Marketləri ASC · Quba Bağı | Müştəri · Reyestr'),
    );
    await act(() => delay(900));
    expect(rows(await list())).toContain('Bakı Marketləri ASC · Quba Bağı | Müştəri · Reyestr');
    expect(rows(await list()).join()).not.toMatch(/Bordo/);
  });

  test('B-22: while the next text waits, the previous rows are marked loading and do not open (G-3)', async () => {
    server.use(
      http.get(SEARCH, async ({ request }) => {
        if (new URL(request.url).searchParams.get('q') === 'bakıx') await delay(900);
      }),
    );
    const view = await search('bakı');
    const root = await list();
    await view.user.type(view.input, 'x');
    expect(root).toHaveAttribute('aria-busy', 'true');
    await view.user.click(within(root).getAllByRole('option')[0]!);
    expect(view.router.state.location.pathname).toBe(MODULE_PATHS.dashboard);
    expect(view.input).toHaveValue('bakıx');
    expect(await screen.findByText('Nəticə tapılmadı', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(await list()).not.toHaveAttribute('aria-busy');
  });

  test('B-14: a failed request shows «Axtarış alınmadı», no toast', async () => {
    server.use(http.get(SEARCH, () => apiError(500, 'INTERNAL', 'boom')));
    await search('bakı');
    expect(await screen.findByText('Axtarış alınmadı')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('B-15: an amount the API leaves out shows «—» (owner rule Q611: no mock role reaches it, the hit is stubbed)', async () => {
    const { hits } = await ask(SAHIB, 'q=GS-005');
    server.use(
      http.get(SEARCH, () =>
        HttpResponse.json({ data: hits.map(({ amount: _hidden, ...hit }) => hit) }),
      ),
    );
    await search('GS-005');
    expect(rows(await list())).toEqual(['GS-005 · Bakı Marketləri ASC | Quba Bağı · Gəlir · —']);
  });

  test('BS2-A4: a salary the backend sends without `partyName` (no salaries read) lists by its category, the other hits stay', async () => {
    const { hits } = await ask(SAHIB, 'q=GS-005');
    const { partyName: _hidden, ...salary } = {
      ...hits[0]!,
      id: 'mw-1',
      docNo: 'MW-009',
      partyName: 'Rəşad',
      categoryName: 'Əmək haqqı',
      entryKind: 'EXPENSE',
    };
    server.use(http.get(SEARCH, () => HttpResponse.json({ data: [salary, ...hits] })));
    await search('GS-005', 'menecer@shoomla.az');
    expect(rows(await list())).toEqual([
      'MW-009 · Əmək haqqı | Quba Bağı · Məsrəf · 400 ₼',
      'GS-005 · Bakı Marketləri ASC | Quba Bağı · Gəlir · 400 ₼',
    ]);
  });

  test('BS2-A4: the box takes 100 characters, as the backend does (over: 422)', async () => {
    open();
    expect(await box()).toHaveAttribute('maxlength', '100');
  });

  test('B-9: the Operator finds no party or sale', async () => {
    await search('bakı', OPERATOR);
    expect(await screen.findByText('Nəticə tapılmadı')).toBeInTheDocument();
  });

  test('B-7: arrows mark a row, Enter opens it; Escape and a blur close the list (OQ-18 / OQ-24)', async () => {
    const view = await search('bakı');
    const root = await list();
    await view.user.keyboard('{ArrowDown}');
    const first = within(root).getAllByRole('option')[0]!;
    expect(view.input).toHaveAttribute('aria-activedescendant', first.id);
    await view.user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(view.input).toHaveValue('bakı');
    await view.user.keyboard('{ArrowDown}');
    await list();
    await view.user.click(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await view.user.click(view.input);
    await list();
    // Five rows: the fifth arrow marks the last party, a sixth stays on it.
    await view.user.keyboard(
      '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}',
    );
    await waitFor(() =>
      expect(view.router.state.location.pathname).toBe(`${MODULE_PATHS.registry}/customers`),
    );
    expect(view.input).toHaveValue('');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('B-7b: ArrowUp with no row marked marks the last row (G-5)', async () => {
    const view = await search('bakı');
    const options = within(await list()).getAllByRole('option');
    await view.user.keyboard('{ArrowUp}');
    expect(view.input).toHaveAttribute('aria-activedescendant', options.at(-1)!.id);
  });

  test('B-7c: the pointer and the arrows share one mark, one tinted row (G-4)', async () => {
    const view = await search('bakı');
    const options = within(await list()).getAllByRole('option');
    await view.user.keyboard('{ArrowDown}');
    await view.user.hover(options[2]!);
    const selected = () =>
      options.flatMap((option, index) =>
        option.getAttribute('aria-selected') === 'true' ? [index] : [],
      );
    expect(selected()).toEqual([2]);
    expect(view.input).toHaveAttribute('aria-activedescendant', options[2]!.id);
    await view.user.keyboard('{ArrowDown}');
    expect(selected()).toEqual([3]);
    await view.user.unhover(options[2]!);
    expect(selected()).toEqual([3]);
    await view.user.hover(options[1]!);
    await view.user.unhover(options[1]!);
    expect(selected()).toEqual([]);
  });

  // AU5 gate G-12 (backlog row 51): a key that changes the text clears the mark; the row under a resting pointer stays
  // tinted as the prototype's CSS `:hover` (P:210), and only while no row is marked (one tinted row, G-4).
  test('B-7d: the row under the pointer keeps its tint while typing, only with no mark', async () => {
    const view = await search('bak');
    const hoverTint = () =>
      within(screen.getByRole('listbox', { name: 'Axtarış nəticələri' }))
        .getAllByRole('option')
        .map((option) => option.classList.contains('hover:bg-canvas'));
    await view.user.hover(within(await list()).getAllByRole('option')[1]!);
    await view.user.type(view.input, 'ı');
    await waitFor(() => expect(hoverTint().length).toBeGreaterThan(1));
    expect(hoverTint().every(Boolean)).toBe(true);
    await view.user.keyboard('{ArrowDown}');
    expect(hoverTint().some(Boolean)).toBe(false);
  });
});

describe('hit clicks (B-8)', () => {
  const pick = async (text: string, row: RegExp, selection = 'f1') => {
    const view = await search(text, SAHIB, selection);
    const option = within(await list())
      .getAllByRole('option')
      .find((item) => row.test(plain(item.textContent)))!;
    await view.user.click(option);
    return view;
  };

  test('a sale opens Maliyyə Gəlir and clears the box', async () => {
    const view = await pick('GS-005', /GS-005/);
    await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.finance));
    expect(view.router.state.location.search).toBe('?tab=income');
    expect(view.input).toHaveValue('');
  });

  test('a kassa record opens the Kassa tab', async () => {
    const view = await pick('KS-007', /KS-007/);
    await waitFor(() => expect(view.router.state.location.search).toBe('?tab=cash'));
  });

  test('a capex record opens the Sərmayə tab', async () => {
    const view = await pick('MA-004', /MA-004/);
    await waitFor(() => expect(view.router.state.location.search).toBe('?tab=capex'));
  });

  test('a supplier opens Reyestr Təchizatçılar', async () => {
    const view = await pick('AgroKimya', /Təchizatçı/);
    await waitFor(() =>
      expect(view.router.state.location.pathname).toBe(`${MODULE_PATHS.registry}/suppliers`),
    );
  });

  test('a kvartal under «Bütün bağlar» switches to its farm and opens it', async () => {
    const view = await pick('1-ci', /Üzüm bağı/, 'all');
    await waitFor(() => expect(view.router.state.location.pathname).toBe('/orchards/f2k1'));
    expect(useFarmScopeStore.getState().selection).toBe('f2');
  });

  test('a planting opens Əkmələr with the sort as the search', async () => {
    const view = await pick('Golden', /Golden — Alma/);
    await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.plantings));
    // The screen reads the navigation state in an effect after its first render.
    await waitFor(() => expect(usePlantSearchStore.getState().search).toBe('Golden'));
  });

  test('a material opens Anbar filtered to its state with its row open', async () => {
    const view = await pick('Bordo', /Bordo/);
    await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.materials));
    await waitFor(() => expect(useStockViewStore.getState().stateFilter).toBe('IN_STOCK'));
    expect(
      await screen.findByRole('button', { name: /Bordo qarışığı/, expanded: true }),
    ).toBeInTheDocument();
  });

  test('a hit of another farm switches the header farm to it (owner Q433 c)', async () => {
    const view = await pick('Sİ-013', /Sİ-013/);
    await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    expect(useFarmScopeStore.getState().selection).toBe('f2');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText(/Sİ-013/).length).toBeGreaterThan(0);
  });

  test('a work entry opens Sahə işləri with its detail', async () => {
    const view = await pick('Sİ-015', /Sİ-015/);
    await waitFor(() => expect(view.router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText(/Sİ-015/).length).toBeGreaterThan(0);
  });
});
