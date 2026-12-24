import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// Slice BF2a (docs/inventory/drafts/bf2a-alerts-screen.md, behaviour table B-1 .. B-20): the «Xəbərdarlıqlar» frame and
// the header bell. The backend derives every alert (`GET /v1/alerts`, `/summary`, mocked); the app words the rows, keeps
// the chips, the seen view (Q632 a, BR-90), the period chips (Q635 a, BR-92) and pages of 20 (Q636 a).

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const AQRONOM = 'aqronom@shoomla.az';
const OPERATOR = 'operator@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const YENI = 'yeni@shoomla.az';
const plain = (text: string | null) => (text ?? '').replace(/ /g, ' ');

type Row = { code: string; category: string; severity: string; farmId: string; seenKey: string };
type Summary = { total: number; byCategory: Record<string, number> };

type Answer = { data: unknown; meta?: { total: number; limit: number } };

async function api(email: string, path: string, init: RequestInit = {}) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  return { status: response.status, json: (await response.json()) as Answer };
}
async function list(email: string, query: string) {
  const { status, json } = await api(email, `/alerts?${query}`);
  return { status, json: { ...json, data: json.data as Row[] } };
}
const summary = async (email: string, query: string) =>
  (await api(email, `/alerts/summary?${query}`)).json.data as Summary;

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.alerts);
}
const listBox = () => screen.findByRole('list', { name: 'Siqnallar' });
const chip = (name: RegExp) => screen.findByRole('button', { name });
const bell = () =>
  within(screen.getByRole('banner')).queryByRole('link', { name: /^Xəbərdarlıqlar/ });

describe('mock GET /v1/alerts (BF2a)', () => {
  test('S-15: the Operator gets FORBIDDEN_SCOPE; the Agronomist reads (prototype P:7866, BR-14 against openapi:31661)', async () => {
    const operator = await list(OPERATOR, 'farmId=f1');
    expect(operator.status).toBe(403);
    expect((operator.json as unknown as { error: { code: string } }).error.code).toBe(
      'FORBIDDEN_SCOPE',
    );
    expect((await list(AQRONOM, 'farmId=f1')).status).toBe(200);
  });

  test('S-17 / B-15: without money read no FINANCE row and no FINANCE count (P:14656, BR-91)', async () => {
    const sahib = await summary(SAHIB, 'farmId=f1');
    expect(sahib.byCategory.finance).toBeGreaterThan(0);
    const aqronom = await summary(AQRONOM, 'farmId=f1');
    expect(aqronom.byCategory.finance).toBe(0);
    const rows = await list(AQRONOM, 'farmId=f1&limit=100');
    expect(rows.json.data.some((row) => row.category === 'FINANCE')).toBe(false);
    expect(aqronom.total).toBe(rows.json.meta?.total);
  });

  test('S-9: RED first, then the catalogue order; the summary total is the list total', async () => {
    const rows = await list(SAHIB, 'farmId=all&limit=100');
    const severities = rows.json.data.map((row) => row.severity);
    expect(severities.indexOf('AMBER')).toBeGreaterThan(0);
    expect(severities.slice(severities.indexOf('AMBER'))).not.toContain('RED');
    expect((await summary(SAHIB, 'farmId=all')).total).toBe(rows.json.meta?.total);
  });

  test('S-11 / Q636 a: pages of 20 by default', async () => {
    const rows = await list(SAHIB, 'farmId=all');
    expect(rows.json.meta?.limit).toBe(20);
    expect(rows.json.data).toHaveLength(20);
    expect(rows.json.meta?.total).toBeGreaterThan(20);
  });

  test('S-18 / Q632 a: «Görüldü» is per user, a seen row leaves the active list and joins `seen=true` (BR-90)', async () => {
    const before = await summary(SAHIB, 'farmId=f1');
    const menecer = await summary(MENECER, 'farmId=f1');
    const [first] = (await list(SAHIB, 'farmId=f1')).json.data;
    const put = await api(SAHIB, '/alerts/seen', {
      method: 'PUT',
      body: JSON.stringify({ farmId: 'f1', key: first!.seenKey, seen: true }),
    });
    expect(put.status).toBe(200);
    expect((await summary(SAHIB, 'farmId=f1')).total).toBe(before.total - 1);
    expect((await summary(SAHIB, 'farmId=f1&seen=true')).total).toBe(1);
    const seenRows = (await list(SAHIB, 'farmId=f1&seen=true')).json.data;
    expect(seenRows.map((row) => row.seenKey)).toEqual([first!.seenKey]);
    // Another user's list is not touched.
    expect((await summary(MENECER, 'farmId=f1')).total).toBe(menecer.total);
    await api(SAHIB, '/alerts/seen', {
      method: 'PUT',
      body: JSON.stringify({ farmId: 'f1', key: first!.seenKey, seen: false }),
    });
    expect((await summary(SAHIB, 'farmId=f1')).total).toBe(before.total);
  });
});

describe('Xəbərdarlıqlar screen (BF2a)', () => {
  test('B-1: head, chips and bell come from the summary; «Suvarma» replaces «Göllər», no «Aqronom» chip (Q633 a, Q634 a)', async () => {
    const counts = await summary(SAHIB, 'farmId=f1');
    open();
    expect(await screen.findByRole('heading', { name: 'Xəbərdarlıqlar' })).toBeInTheDocument();
    // LT ALT-1: no page subtitle any more.
    expect(screen.queryByText(/^Bütün modullardan aktiv siqnallar/)).toBeNull();
    expect(await screen.findByText(`${counts.total} aktiv siqnal`)).toBeInTheDocument();
    expect(await chip(new RegExp(`^Hamısı · ${counts.total}$`))).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: `Maliyyə · ${counts.byCategory.finance}` }));
    expect(screen.getByRole('button', { name: `Suvarma · ${counts.byCategory.irrigation}` }));
    expect(screen.queryByRole('button', { name: /^Göllər/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Aqronom/ })).toBeNull();
    expect(within(await listBox()).getAllByRole('listitem')).toHaveLength(
      Math.min(20, counts.total),
    );
    await waitFor(() => expect(plain(bell()?.textContent ?? '')).toBe(String(counts.total)));
  });

  test('BS2-A4: a row whose page the role cannot open is text, not a link; «Görüldü» stays', async () => {
    // The Mühasib sees no Əkmələr / Sahə işləri page at the default levels but opens Maliyyə.
    const { data } = (await list(SAHIB, 'farmId=f1&limit=100')).json;
    const field = data.find((row) => row.code === 'norma_below' || row.category === 'FIELD')!;
    const finance = data.find(
      (row) => row.category === 'FINANCE' && row.code !== 'salary_pending',
    )!;
    server.use(
      http.get(`${v1}/alerts`, () =>
        HttpResponse.json({
          data: [field, finance],
          meta: { requestId: 'r', page: 1, limit: 20, total: 2, totalCapped: false },
        }),
      ),
    );
    const { user, router } = open(MUHASIB);
    const [text, link] = within(await listBox()).getAllByRole('listitem');
    const names = (item: HTMLElement) =>
      within(item)
        .queryAllByRole('button')
        .map((button) => button.textContent);
    expect(names(text!)).toEqual(['Görüldü']);
    expect(names(link!)).toHaveLength(2);
    await user.click(within(link!).getAllByRole('button')[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.finance));
  });

  test('B-2: an orchard with no alert shows the green card and the bell no badge', async () => {
    open(YENI, 'f3');
    expect(
      await screen.findByText('Aktiv xəbərdarlıq yoxdur — hər şey qaydasındadır'),
    ).toBeInTheDocument();
    // The empty card replaces the list card (P:2332-2338).
    expect(screen.queryByText(/aktiv siqnal$/)).toBeNull();
    expect(bell()?.textContent).toBe('');
  });

  test('B-3 / B-4: a chip filters by category, a second click clears it; an empty category has its own text', async () => {
    const reads = recordRequests('GET', '/v1/alerts');
    const { user } = open(SAHIB, 'f2');
    await user.click(await chip(/^Maliyyə · \d+$/));
    await waitFor(() => expect(reads.some((url) => url.includes('category=FINANCE'))).toBe(true));
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Siqnallar' }))
          .getAllByRole('listitem')
          .every((item) => within(item).queryByText('Maliyyə') !== null),
      ).toBe(true),
    );
    await user.click(await chip(/^Maliyyə · \d+$/));
    expect(await chip(/^Hamısı · \d+$/)).toHaveAttribute('aria-pressed', 'true');
    await user.click(await chip(/^Texnika · 0$/));
    expect(await screen.findByText('Bu kateqoriyada aktiv siqnal yoxdur')).toBeInTheDocument();
  });

  test('B-5 / B-6 (Q635 a): «Sahə» shows the period row; the Sahib’s pick saves the farm’s window and the list follows it', async () => {
    FARM_SETTINGS.f1!.belowNormWindowDays = 7;
    const reads = recordRequests('GET', '/v1/alerts');
    const { user } = open();
    expect(screen.queryByText(/Norma-altı siqnalların dövrü/)).toBeNull();
    await user.click(await chip(/^Sahə · \d+$/));
    expect(await screen.findByText(/Norma-altı siqnalların dövrü/)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Son 7 gün' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Bu gün' }));
    expect(await screen.findByText('Norma-altı dövrü: Bu gün')).toBeInTheDocument();
    await waitFor(() => expect(FARM_SETTINGS.f1?.belowNormWindowDays).toBe(1));
    await waitFor(() => expect(reads.some((url) => url.includes('belowNormDays=1'))).toBe(true));
    expect(await screen.findByRole('button', { name: 'Bu gün' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('B-7 (Q635 a): a role that does not write the settings sees the period chips read only', async () => {
    const { user } = open(BAXIS);
    await user.click(await chip(/^Sahə · \d+$/));
    expect(await screen.findByRole('button', { name: 'Son 7 gün' })).toBeDisabled();
  });

  test('B-8 / B-9 / B-12 (Q632 a): «Görüldü» hides the row and lowers the counts; the seen view brings it back', async () => {
    const counts = await summary(SAHIB, 'farmId=f1');
    const { user, router } = open();
    const rows = within(await listBox()).getAllByRole('listitem');
    await user.click(within(rows[0]!).getByRole('button', { name: 'Görüldü' }));
    expect(await screen.findByText(`${counts.total - 1} aktiv siqnal`)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(MODULE_PATHS.alerts);
    await waitFor(() => expect(plain(bell()?.textContent ?? '')).toBe(String(counts.total - 1)));
    await user.click(await screen.findByRole('button', { name: '«Görüldü» olanlar: 1 — göstər' }));
    expect(await screen.findByText('1 «görüldü» siqnal')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Geri qaytar' }));
    expect(await screen.findByText('Bu kateqoriyada aktiv siqnal yoxdur')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '← Aktiv siqnallara qayıt' }));
    expect(await screen.findByText(`${counts.total} aktiv siqnal`)).toBeInTheDocument();
  });

  test('«Görüldü» sends one request per double click (useInFlight)', async () => {
    const writes = recordRequests('PUT', '/v1/alerts/seen');
    open();
    const rows = within(await listBox()).getAllByRole('listitem');
    await slowDoubleClick(within(rows[0]!).getByRole('button', { name: 'Görüldü' }));
    await waitFor(() => expect(writes).toHaveLength(1));
  });

  test('B-13: «Bütün bağlar» reads `farmId=all` and names each row’s farm', async () => {
    const reads = recordRequests('GET', '/v1/alerts');
    open(SAHIB, 'all');
    const rows = within(await listBox()).getAllByRole('listitem');
    expect(reads.some((url) => url.includes('farmId=all'))).toBe(true);
    // The kinds that do not name their farm in their own text get it first on the sub line (S-12).
    const land = rows.filter((row) => within(row).queryByText('Torpaq') !== null);
    expect(land.length).toBeGreaterThan(0);
    expect(land.every((row) => /(Quba|Şamaxı|Sezon) Bağı · /.test(plain(row.textContent)))).toBe(
      true,
    );
  });

  test('B-14: the Operator has no bell, no nav item, and /alerts sends it to its landing module', async () => {
    const { router } = open(OPERATOR);
    await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.alerts));
    expect(bell()).toBeNull();
  });

  test('B-15: the Agronomist reads the screen without «Maliyyə» rows; no bell (TopBar, shell precedent)', async () => {
    open(AQRONOM);
    expect(await chip(/^Maliyyə · 0$/)).toBeInTheDocument();
    const rows = within(await listBox()).getAllByRole('listitem');
    expect(rows.some((row) => within(row).queryByText('Maliyyə') !== null)).toBe(false);
    expect(bell()).toBeNull();
  });

  test('B-16: the Accountant has the bell with its count', async () => {
    const counts = await summary(MUHASIB, 'farmId=f1');
    open(MUHASIB);
    await waitFor(() => expect(plain(bell()?.textContent ?? '')).toBe(String(counts.total)));
  });

  test('B-17: a failed read shows the error state with retry', async () => {
    server.use(
      http.get(`${v1}/alerts`, () => apiError(500, 'INTERNAL', 'boom')),
      http.get(`${v1}/alerts/summary`, () => apiError(500, 'INTERNAL', 'boom')),
    );
    open();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yenidən cəhd et' })).toBeInTheDocument();
    expect(bell()?.textContent).toBe('');
  });

  test('B-18 (Q636 a): more than 20 rows: «Daha çox göstər» reads the next page', async () => {
    const total = (await summary(SAHIB, 'farmId=all')).total;
    const { user } = open(SAHIB, 'all');
    expect(within(await listBox()).getAllByRole('listitem')).toHaveLength(20);
    await user.click(screen.getByRole('button', { name: 'Daha çox göstər' }));
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Siqnallar' })).getAllByRole('listitem'),
      ).toHaveLength(Math.min(40, total)),
    );
  });

  test('S-10: a row opens its screen (the first «Torpaq» row, the expired lease → its kvartal page)', async () => {
    const { user, router } = open();
    await user.click(await chip(/^Torpaq · \d+$/));
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Siqnallar' }))
          .getAllByRole('listitem')
          .every((item) => within(item).queryByText('Torpaq') !== null),
      ).toBe(true),
    );
    const [first] = within(screen.getByRole('list', { name: 'Siqnallar' })).getAllByRole(
      'listitem',
    );
    await user.click(within(first!).getAllByRole('button')[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe('/orchards/f1k3'));
  });
});
