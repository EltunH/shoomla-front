import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice AG1 (docs/inventory/drafts/ag1-agronomy-shell.md, behaviour table B1-1 .. B1-19): the «Aqronomluq» route, its
// roles and view guard, the read-only banner, the view head «Aqronom tövsiyələri» with «Açıq: N» and «N gecikmiş», the
// «+ Tövsiyə yaz» gate, the list read per orchard (all pages, «Bütün bağlar» one read per orchard, owner Q693 a), the
// loading / failed / empty states and the footer (owner Q694 a).

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TITLE = 'Aqronom tövsiyələri';
const ADD = '+ Tövsiyə yaz';
// LT AGT-1 / AGT-2 (owner 2026-12-20): the count without the usage hint; the footer is in the «i» of the title
// (src/test/ltAgronomyText.test.tsx), so these tests check its trigger.
const sub = (n: number | string) => `Açıq: ${String(n)}`;
const footerTip = () =>
  within(screen.getByRole('heading', { name: TITLE }).parentElement!).getByRole('button', {
    name: t('common.explain'),
  });

function open(email = SAHIB, selection: string | null = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.agronomy);
}

const heading = () => screen.findByRole('heading', { name: TITLE });
const reads = () => recordRequests('GET', /\/v1\/agro-tasks$/);

/** What the mock backend answers this user for one orchard (its counts). */
async function mockMeta(email: string, farmId: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}/agro-tasks?farmId=${farmId}&limit=1`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const body = (await response.json()) as {
    meta: { total: number; openCount: number; lateCount: number };
  };
  return body.meta;
}

/** One row in the backend's shape (`AgroTaskResponseDTO`). */
const row = (index: number) => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  farmId: 'f1',
  parcelId: null,
  text: `Tövsiyə ${String(index)}`,
  priority: 'NORMAL',
  status: 'OPEN',
  taskDate: '2026-12-01',
  authorName: 'Zaur Əliyev',
  doneByName: null,
  doneAt: null,
  doneNote: null,
  docNo: `AQ-${String(index)}`,
  target: null,
  targetKey: null,
  materials: [],
  method: null,
  varieties: [],
  dueDate: null,
  state: 'OPEN',
  isLate: false,
  lateDays: null,
  links: [],
  fact: [],
  evaluation: null,
  evaluationDueDays: 0,
});

/** `count` rows, paged; `meta` counts the open ones. */
function serveBackend(count: number, openCount: number) {
  server.use(
    http.get(`${v1}/agro-tasks`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = Number(params.get('page') ?? 1);
      const limit = Number(params.get('limit') ?? 20);
      const total = count;
      const rows = Array.from({ length: total }, (_, index) => row(index)).slice(
        (page - 1) * limit,
        page * limit,
      );
      return HttpResponse.json({
        data: rows,
        meta: { requestId: 'r', page, limit, total, totalCapped: false, openCount, lateCount: 0 },
      });
    }),
  );
}

describe('AG1 route, head and list read', () => {
  test('T1 B1-1, B1-15: the Sahib opens /agronomy: title, «Açıq: N» from the read, the button, the footer, one read with limit=100, no banner, no page header', async () => {
    const meta = await mockMeta(SAHIB, 'f1');
    const seen = reads();
    open();
    expect(await heading()).toBeInTheDocument();
    expect(await screen.findByText(sub(meta.openCount))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ADD })).toBeInTheDocument();
    expect(footerTip()).toBeInTheDocument();
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
    expect(screen.queryByRole('heading', { name: t('shell.nav.agronomy') })).toBeNull();
    const list = await screen.findByRole('list', { name: TITLE });
    expect(within(list).getAllByRole('listitem')).toHaveLength(meta.total);
    expect(seen).toHaveLength(1);
    const asked = new URL(seen[0]!).searchParams;
    expect(Object.fromEntries(asked)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
  });

  test('T2 B1-2, B1-17: the late pill «{N} gecikmiş» only with a late recommendation; the counts come with the list', async () => {
    const meta = await mockMeta(SAHIB, 'f1');
    expect(meta.lateCount).toBeGreaterThan(0);
    const first = open();
    expect(await screen.findByText(`${String(meta.lateCount)} gecikmiş`)).toBeInTheDocument();
    first.router.dispose();
    cleanup();

    serveBackend(3, 2);
    const seen = reads();
    open();
    expect(await screen.findByText(sub(2))).toBeInTheDocument();
    expect(screen.queryByText(/gecikmiş/)).toBeNull();
    expect(seen.map((url) => new URL(url).searchParams.get('status'))).toEqual([null]);
  });

  test('T3 B1-3: «Bütün bağlar» reads each covered orchard and sums the counts; view only: no button, the notice (OQ-2 c, gate G-1)', async () => {
    const email = 'teskilat@shoomla.az';
    const [f4, f5] = [await mockMeta(email, 'f4'), await mockMeta(email, 'f5')];
    const seen = reads();
    open(email, ALL_FARMS);
    expect(await screen.findByText(sub(f4.openCount + f5.openCount))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: ADD })).toBeNull();
    expect(screen.getByText(t('agronomy.allFarmsNotice'))).toBeInTheDocument();
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
    const list = await screen.findByRole('list', { name: TITLE });
    expect(within(list).getAllByRole('listitem')).toHaveLength(f4.total + f5.total);
    expect(new Set(seen.map((url) => new URL(url).searchParams.get('farmId')))).toEqual(
      new Set(['f4', 'f5']),
    );
  });

  test('T4 B1-4, B1-5: an empty orchard shows the leaf block with both texts, «Açıq: 0», no pill, the footer', async () => {
    for (const [email, selection] of [
      ['yeni@shoomla.az', 'f3'],
      ['bos@shoomla.az', ALL_FARMS],
    ] as const) {
      const { router } = open(email, selection);
      expect(await screen.findByText('Hələ tövsiyə yoxdur')).toBeInTheDocument();
      expect(
        screen.getByText(
          'Aqronom sahəni gəzib nə edilməli olduğunu yazır — bağ rəhbəri buradan icra edir.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText(sub(0))).toBeInTheDocument();
      expect(screen.queryByText(/gecikmiş/)).toBeNull();
      expect(screen.queryByRole('list', { name: TITLE })).toBeNull();
      expect(screen.queryByRole('searchbox')).toBeNull();
      expect(footerTip()).toBeInTheDocument();
      // «Bütün bağlar» is view only (OQ-2 c, gate G-1): the button only on a picked orchard.
      expect(screen.queryByRole('button', { name: ADD }) !== null).toBe(selection !== ALL_FARMS);
      router.dispose();
      cleanup();
    }
  });

  test('T8 B1-14: 150 recommendations are read in two pages and all shown', async () => {
    serveBackend(150, 150);
    const seen = reads();
    open();
    const list = await screen.findByRole('list', { name: TITLE });
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(150));
    const pages = seen
      .map((url) => new URL(url).searchParams)
      .filter((params) => params.get('status') === null)
      .map((params) => [params.get('page'), params.get('limit')]);
    expect(pages).toEqual([
      ['1', '100'],
      ['2', '100'],
    ]);
  });

  test('T9 AG1-40, B1-19: the button comes before the list in the DOM (Tab order)', async () => {
    open();
    const list = await screen.findByRole('list', { name: TITLE });
    const button = screen.getByRole('button', { name: ADD });
    expect(button.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('AG1 roles', () => {
  test('T5 B1-6 .. B1-8: Viewer gets the banner and no button; Aqronom the button and no banner; Menecer neither', async () => {
    for (const [email, banner, button] of [
      ['baxis@shoomla.az', true, false],
      ['sezonbaxis@shoomla.az', true, false],
      ['aqronom@shoomla.az', false, true],
      ['menecer@shoomla.az', false, false],
    ] as const) {
      const { router } = open(email, email === 'sezonbaxis@shoomla.az' ? 'f4' : 'f1');
      expect(await heading()).toBeInTheDocument();
      await screen.findByText(/^Açıq: \d+/);
      expect(screen.queryByText(t('common.readOnlyRole')) !== null).toBe(banner);
      expect(screen.queryByRole('button', { name: ADD }) !== null).toBe(button);
      router.dispose();
      cleanup();
    }
  });

  test('T6 B1-9, B1-10: Mühasib and Operator have no item and are sent on with the toast and no read; «Baxır» gives the item and the banner', async () => {
    const seen = reads();
    for (const email of ['muhasib@shoomla.az', 'operator@shoomla.az']) {
      const { router } = open(email);
      await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.agronomy));
      expect(await screen.findByText(t('shell.moduleDenied'))).toBeInTheDocument();
      const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
      expect(within(nav).queryByRole('link', { name: t('shell.nav.agronomy') })).toBeNull();
      router.dispose();
      cleanup();
    }
    expect(seen).toHaveLength(0);

    // The Sahib sets the Mühasib's «Aqronomluq» to «Baxır» on Quba Bağı (the role editor's per-farm level, RE1).
    const owner = USERS.find((item) => item.email === SAHIB)!;
    const headers = { Authorization: `Bearer ${issueSession(owner.id).accessToken}` };
    const roles = (await (await fetch(`${v1}/roles?farmId=f1`, { headers })).json()) as {
      data: { role: string; updatedAt: string }[];
    };
    const updatedAt = roles.data.find((item) => item.role === 'ACCOUNTANT')!.updatedAt;
    const put = await fetch(`${v1}/roles/ACCOUNTANT/modules/agronomy`, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmId: 'f1', level: 'VIEW', updatedAt }),
    });
    expect(put.status).toBe(200);
    open('muhasib@shoomla.az');
    expect(await heading()).toBeInTheDocument();
    const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
    expect(within(nav).getByRole('link', { name: t('shell.nav.agronomy') })).toBeInTheDocument();
    expect(await screen.findByText(t('common.readOnlyRole'))).toBeInTheDocument();
    await screen.findByText(/^Açıq: \d+/);
    expect(screen.queryByRole('button', { name: ADD })).toBeNull();
  });
});

describe('AG1 failed read', () => {
  test('T7 B1-12, B1-13: a 500 or 403 shows the error with a retry; the head stays with «Açıq: —»', async () => {
    for (const failure of [
      () => apiError(500, 'INTERNAL', 'boom'),
      () => apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed on this farm'),
    ]) {
      server.use(http.get(`${v1}/agro-tasks`, failure));
      const seen = reads();
      const { router } = open();
      const alert = await screen.findByRole('alert');
      expect(await heading()).toBeInTheDocument();
      expect(screen.getByText(sub('—'))).toBeInTheDocument();
      expect(screen.getByRole('button', { name: ADD })).toBeInTheDocument();
      const before = seen.length;
      fireEvent.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
      await waitFor(() => expect(seen.length).toBe(before + 1));
      router.dispose();
      cleanup();
    }
  });
});
