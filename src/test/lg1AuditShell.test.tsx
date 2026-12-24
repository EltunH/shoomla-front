import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MOCK_PASSWORD, USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice LG1 (docs/inventory/drafts/lg1-audit-shell.md, behaviour table B1-1 .. B1-18): the «Audit jurnalı» route, its
// roles and view guard, the page head, the filter bar's static parts, the default window sent as zoned instants, the
// count, the empty / failed states; and the shared `/v1/audit` mock's rights and reader rule.

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const OPERATOR = 'operator@shoomla.az';
const AQRONOM = 'aqronom@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

afterEach(() => {
  vi.useRealTimers();
});

/** The browser's offset of a local day's midnight as `+04:00` (the zone the app sends). */
function offsetOf(day: string) {
  const minutes = -new Date(`${day}T00:00:00`).getTimezoneOffset();
  const pad = (value: number) => String(Math.floor(Math.abs(value))).padStart(2, '0');
  return `${minutes < 0 ? '-' : '+'}${pad(minutes / 60)}:${pad(minutes % 60)}`;
}

/** A local clock reading for the test (only `Date` is faked: the timers still run). */
const setToday = (local: string) => vi.useFakeTimers({ now: new Date(local), toFake: ['Date'] });

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.audit);
}

const heading = () => screen.findByRole('heading', { name: t('shell.nav.audit') });

/** One row in the backend's shape (`AuditEntryResponseDTO`). */
const entry = (index: number) => ({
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
});

function serveRows(count: number, meta: { total: number; totalCapped?: boolean }) {
  server.use(
    http.get(`${v1}/audit`, () =>
      HttpResponse.json({
        data: Array.from({ length: count }, (_, index) => entry(index)),
        meta: { requestId: 'r', page: 1, limit: 50, totalCapped: false, ...meta },
      }),
    ),
  );
}

/** What the mock backend answers this user (status and rows). */
async function mockRead(email: string, query = '') {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}/audit?limit=100${query}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const body = (await response.json()) as {
    data?: { sourceModule: string }[];
    error?: { code: string };
  };
  return { status: response.status, body };
}

const countChip = () => screen.findByText(/^[\d\s]+\+? \/ \S+ qeyd/);

describe('LG1 route, head and roles', () => {
  test('T1 B1-1, B1-5, B1-16: the Sahib opens /audit: head, sub, «İxrac», default window today − 1 month … today sent as zoned instants, one list request', async () => {
    setToday('2026-12-03T10:00:00');
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    expect(await heading()).toBeInTheDocument();
    // LT AUD-1: the page subtitle is gone, the card head keeps the immutable line.
    expect(screen.queryByText('Dəyişməz əməliyyat izi')).toBeNull();
    expect(screen.getByRole('button', { name: 'İxrac' })).toBeInTheDocument();
    expect(screen.getByLabelText('Başlanğıc tarix')).toHaveValue('2026-11-03');
    expect(screen.getByLabelText('Son tarix')).toHaveValue('2026-12-03');
    await countChip();
    expect(reads).toHaveLength(1);
    const params = new URL(reads[0]!).searchParams;
    expect(params.get('from')).toBe(`2026-11-03T00:00:00${offsetOf('2026-11-03')}`);
    expect(params.get('to')).toBe(`2026-12-03T23:59:59.999${offsetOf('2026-12-03')}`);
    expect(params.get('page')).toBe('1');
    expect(params.get('limit')).toBe('50');
    // The header orchard narrows the journal (owner Q678 b, OA1).
    expect(params.get('farmId')).toBe('f1');
  });

  test('T2 B1-2: Mühasib, Menecer and Viewer read the page without a read-only banner; the mock gives them no auth rows', async () => {
    // A sign-in writes an `auth` row (lg0-backend :2): the Sahib reads it, the other readers never do.
    await fetch(`${v1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: SAHIB, password: MOCK_PASSWORD }),
    });
    const owner = await mockRead(SAHIB);
    expect(owner.body.data?.some((row) => row.sourceModule === 'auth')).toBe(true);
    for (const email of [MUHASIB, MENECER, BAXIS]) {
      const read = await mockRead(email);
      expect(read.status).toBe(200);
      expect(read.body.data?.some((row) => row.sourceModule === 'auth')).toBe(false);
      const { router } = open(email);
      expect(await heading()).toBeInTheDocument();
      await countChip();
      expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
      router.dispose();
      cleanup();
    }
  });

  test('T3 B1-3: Aqronom and Operator have no nav item; /audit sends them on with the toast and no list call; the mock answers 403', async () => {
    const reads = recordRequests('GET', /\/v1\/audit$/);
    for (const [email, landing] of [
      [OPERATOR, MODULE_PATHS.fieldWork],
      [AQRONOM, MODULE_PATHS.orchards],
    ] as const) {
      const { router } = open(email);
      await waitFor(() => expect(router.state.location.pathname).toBe(landing));
      expect(await screen.findByText('Bu modul rolunuza açıq deyil.')).toBeInTheDocument();
      const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
      expect(within(nav).queryByRole('link', { name: t('shell.nav.audit') })).toBeNull();
      router.dispose();
      cleanup();
    }
    expect(reads).toHaveLength(0);
    for (const email of [OPERATOR, AQRONOM]) {
      const read = await mockRead(email);
      expect(read.status).toBe(403);
      expect(read.body.error?.code).toBe('FORBIDDEN_SCOPE');
    }
  });

  test('T4 B1-6: on the 31st the default from rolls over like setMonth (2026-03-31 → 2026-03-03)', async () => {
    setToday('2026-03-31T10:00:00');
    open();
    expect(await screen.findByLabelText('Başlanğıc tarix')).toHaveValue('2026-03-03');
    expect(screen.getByLabelText('Son tarix')).toHaveValue('2026-03-31');
  });
});

describe('LG1 count, empty and failed read', () => {
  test('T5 B1-7: an empty answer shows «Seçilmiş aralıqda qeyd yoxdur» and «0 / — qeyd»', async () => {
    serveRows(0, { total: 0 });
    open();
    expect(await screen.findByText('Seçilmiş aralıqda qeyd yoxdur')).toBeInTheDocument();
    expect(plain((await countChip()).textContent)).toBe('0 / — qeyd');
  });

  test('T6 B1-8, B1-9: a 500 or 403 shows the error with a retry; head and bar stay', async () => {
    for (const failure of [
      () => apiError(500, 'INTERNAL', 'boom'),
      () => apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed on this farm'),
    ]) {
      server.use(http.get(`${v1}/audit`, failure));
      const reads = recordRequests('GET', /\/v1\/audit$/);
      const { router } = open();
      const alert = await screen.findByRole('alert');
      expect(await heading()).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: t('audit.search') })).toBeInTheDocument();
      const before = reads.length;
      fireEvent.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
      await waitFor(() => expect(reads.length).toBe(before + 1));
      router.dispose();
      cleanup();
    }
  });

  test('T7 B1-10, B1-11: the count reads total, «10 000+» when capped, « · göstərilir n» only while rows remain', async () => {
    for (const [count, meta, text] of [
      [50, { total: 120 }, '120 / — qeyd · göstərilir 50'],
      [50, { total: 10_000, totalCapped: true }, '10 000+ / — qeyd · göstərilir 50'],
      [3, { total: 3 }, '3 / — qeyd'],
    ] as const) {
      serveRows(count, meta);
      const { router } = open();
      await waitFor(async () => expect(plain((await countChip()).textContent)).toBe(text));
      router.dispose();
      cleanup();
    }
  });

  test('T8 B1-12, B1-13: «Bütün bağlar» sends no farmId; switching the header orchard reads that orchard (owner Q678 b, OA1)', async () => {
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open(TESKILAT, ALL_FARMS);
    await countChip();
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0]!).searchParams.has('farmId')).toBe(false);
    const farm = USERS.find((item) => item.email === TESKILAT)!.farms[0]!;
    useFarmScopeStore.setState({ selection: farm.id });
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(new URL(reads[1]!).searchParams.get('farmId')).toBe(farm.id);
  });
});

describe('LG1 filter bar', () => {
  test('T9 LG1-15 .. LG1-21, LG1-26, B1-14: the bar parts in order with their texts and labels; «× Təmizlə» on the default window', async () => {
    open();
    await countChip();
    expect(
      screen.getByText('Dəyişməz jurnal — qeydlər silinmir, yalnız əlavə olunur'),
    ).toBeInTheDocument();
    expect(screen.getByText('Tarix:')).toBeInTheDocument();
    const search = screen.getByRole('textbox', { name: t('audit.search') });
    expect(search).toHaveAttribute('placeholder', 'jurnalda axtar — kim / modul / dəyişiklik…');
    const order = [
      screen.getByRole('button', { name: 'İxrac' }),
      search,
      screen.getByLabelText('Başlanğıc tarix'),
      screen.getByLabelText('Son tarix'),
      screen.getByRole('button', { name: '× Təmizlə' }),
    ];
    for (let index = 1; index < order.length; index += 1) {
      expect(
        order[index - 1]!.compareDocumentPosition(order[index]!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });
});
