import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice OA1 (docs/inventory/drafts/oa1-audit.md, B1-1 .. B1-26): the owner's 2026-12-06 answers on «Audit jurnalı» -
// the header orchard narrows the journal and its file (Q678 b), the detail closes on Escape / outside click (Q679 b), and
// the backend's module, operation and «Rədd» filters in the bar (Q677 b).

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const mutableEnv = env as { isApiMocking: boolean };
afterEach(() => {
  mutableEnv.isApiMocking = false;
});

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.audit);
}

const params = (url: string) => new URL(url).searchParams;
const countChip = () => screen.findByText(/^[\d\s]+\+? \/ \S+ qeyd/);
const moduleBox = () => screen.getByRole('combobox', { name: 'Modul' });
const operationBox = () => screen.getByRole('combobox', { name: 'Əməliyyat' });
const refusedChip = () => screen.getByRole('button', { name: 'Yalnız rədd' });
const optionTexts = (box: HTMLElement) =>
  within(box)
    .getAllByRole('option')
    .map((option) => option.textContent);
const choose = (box: HTMLElement, label: string) => {
  const option = within(box).getByRole<HTMLOptionElement>('option', { name: label });
  fireEvent.change(box, { target: { value: option.value } });
};

/** What the mock backend answers the Sahib for a query (every row since 2020). */
async function mockRows(query: string) {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const response = await fetch(`${v1}/audit?limit=100&from=2020-01-01T00:00:00Z${query}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return {
    status: response.status,
    body: (await response.json()) as {
      data?: {
        farmId: string | null;
        sourceModule: string;
        operation: string;
        errorCode: string | null;
      }[];
      meta?: { total: number; totalAll: number };
    },
  };
}

/** One row in the backend's shape. */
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

/** A journal of 300 rows that honours `page` / `limit`. */
function serveMany() {
  server.use(
    http.get(`${v1}/audit`, ({ request }) => {
      const page = Number(params(request.url).get('page'));
      const limit = Number(params(request.url).get('limit'));
      const start = (page - 1) * limit;
      return HttpResponse.json({
        data: Array.from({ length: limit }, (_, index) => entry(start + index)),
        meta: { requestId: 'r', page, limit, total: 300, totalCapped: false },
      });
    }),
  );
}

describe('OA1 header orchard (Q678 b)', () => {
  test('T1 B1-1 .. B1-3: the list sends the header orchard, none under «Bütün bağlar»; a switch reads again', async () => {
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open(TESKILAT, ALL_FARMS);
    await countChip();
    expect(reads).toHaveLength(1);
    expect(params(reads[0]!).has('farmId')).toBe(false);
    const farm = USERS.find((item) => item.email === TESKILAT)!.farms[0]!;
    useFarmScopeStore.setState({ selection: farm.id });
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(params(reads[1]!).get('farmId')).toBe(farm.id);
  });

  test('T1b mock: `farmId` takes the mock farm ids and lists that orchard only', async () => {
    const read = await mockRows('&farmId=f1');
    expect(read.status).toBe(200);
    expect(read.body.data!.length).toBeGreaterThan(0);
    expect(read.body.data!.every((row) => row.farmId === 'f1')).toBe(true);
  });

  test('T1c mock (gate G-1): `totalAll` follows `farmId`, not the other filters (BR-119)', async () => {
    const every = (await mockRows('')).body.meta!;
    const orchard = (await mockRows('&farmId=f1')).body.meta!;
    const filtered = (await mockRows('&farmId=f1&module=finance&rejected=true')).body.meta!;
    // The orchard's own rows: fewer than every orchard's, at least the windowed list.
    expect(orchard.totalAll).toBeLessThan(every.totalAll);
    expect(orchard.totalAll).toBeGreaterThanOrEqual(orchard.total);
    expect(filtered.totalAll).toBe(orchard.totalAll);
  });
});

describe('OA1 detail close (Q679 b)', () => {
  test('T3 B1-7, B1-8: Escape and an outside click close it; focus returns to the row’s «Bax»', async () => {
    const { user } = open(SAHIB, ALL_FARMS);
    const view = (await screen.findAllByRole('button', { name: 'Ətraflı bax' }))[0]!;
    await user.click(view);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(view);
    await user.click(view);
    // A press on the overlay around the card.
    await user.click((await screen.findByRole('dialog')).parentElement!);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(view);
  });
});

describe('OA1 filters (Q677 b)', () => {
  test('T4 B1-10 .. B1-13: «Modul» offers one choice per module word and sends every code of it', async () => {
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await countChip();
    const box = moduleBox();
    const texts = optionTexts(box);
    expect(texts[0]).toBe('Modul — hamısı');
    expect(texts).toContain('Bağlar & Torpaq');
    expect(texts).toContain('Reyestr');
    expect(texts).toContain('İstifadəçilər');
    expect(new Set(texts).size).toBe(texts.length);
    expect(params(reads.at(-1)!).has('module')).toBe(false);
    choose(box, 'Bağlar & Torpaq');
    await waitFor(() => expect(params(reads.at(-1)!).getAll('module')).toEqual(['land']));
    // Owner Q716 b: the lease changes have their own word, the orchard screen's «Mülkiyyət / İcarə».
    expect(texts).toContain('Mülkiyyət / İcarə');
    choose(box, 'Mülkiyyət / İcarə');
    await waitFor(() => expect(params(reads.at(-1)!).getAll('module')).toEqual(['tenure']));
    choose(box, 'Reyestr');
    // The eleven registry lists; «İstifadəçilər» is its own choice (`audit.constant.ts:25-36`).
    await waitFor(() => expect(params(reads.at(-1)!).getAll('module')).toHaveLength(11));
    expect(
      params(reads.at(-1)!)
        .getAll('module')
        .every((code) => code.startsWith('registry:')),
    ).toBe(true);
    expect(params(reads.at(-1)!).getAll('module')).not.toContain('registry:users');
    // Back to «hamısı»: the first read's key (no `module`, asserted above), answered from the cache.
    choose(box, 'Modul — hamısı');
    expect(box).toHaveValue('');
  });

  test('T5 B1-14 .. B1-16: «Əməliyyat» offers each action word once (no «rədd edildi»); the mock gets every code word, the real backend the first', async () => {
    mutableEnv.isApiMocking = true;
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await countChip();
    const box = operationBox();
    const texts = optionTexts(box);
    expect(texts[0]).toBe('Əməliyyat — hamısı');
    expect(texts).toContain('yaradıldı');
    expect(texts).not.toContain('rədd edildi');
    expect(new Set(texts).size).toBe(texts.length);
    choose(box, 'yaradıldı');
    await waitFor(() =>
      expect(params(reads.at(-1)!).getAll('operation')).toEqual(['created', 'planned']),
    );
    choose(box, 'giriş etdi');
    await waitFor(() => expect(params(reads.at(-1)!).getAll('operation')).toEqual(['login']));
  });

  test('T5c owner Q718 b: on the real backend only the words of exactly one backend code are offered, sent as that code', async () => {
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    await countChip();
    const box = operationBox();
    const texts = optionTexts(box);
    // Many codes each (`*_created`, `*_voided` + `*_cancelled`, agro_task_done + work_entry_completed): hidden until BR-156.
    expect(texts).not.toContain('yaradıldı');
    expect(texts).not.toContain('ləğv edildi');
    expect(texts).not.toContain('tamamlandı');
    expect(texts).toContain('giriş etdi');
    choose(box, 'baxım');
    await waitFor(() =>
      expect(params(reads.at(-1)!).getAll('operation')).toEqual(['machine_serviced']),
    );
    choose(box, 'təsdiqləndi');
    await waitFor(() =>
      expect(params(reads.at(-1)!).getAll('operation')).toEqual(['attendance_day_approved']),
    );
    choose(box, 'giriş etdi');
    await waitFor(() => expect(params(reads.at(-1)!).getAll('operation')).toEqual(['login']));
  });

  test('T5b mock: an action word matches the codes ending with it (BR-156)', async () => {
    const read = await mockRows('&operation=created&operation=planned');
    expect(read.status).toBe(200);
    expect(read.body.data!.length).toBeGreaterThan(0);
    expect(read.body.data!.every((row) => /(^|_)(created|planned)$/.test(row.operation))).toBe(
      true,
    );
  });

  test('T6 B1-17, B1-18: «Yalnız rədd» toggles `rejected=true`', async () => {
    const reads = recordRequests('GET', /\/v1\/audit$/);
    open();
    const before = (await countChip()).textContent;
    expect(params(reads.at(-1)!).has('rejected')).toBe(false);
    expect(refusedChip()).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(refusedChip());
    expect(refusedChip()).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(params(reads.at(-1)!).get('rejected')).toBe('true'));
    // Off again: the first read's key (answered from the cache), so its count.
    fireEvent.click(refusedChip());
    expect(refusedChip()).toHaveAttribute('aria-pressed', 'false');
    await waitFor(async () => expect((await countChip()).textContent).toBe(before));
  });

  test('T6b mock: `rejected=true` lists the refusal rows only', async () => {
    const read = await mockRows('&rejected=true');
    expect(read.status).toBe(200);
    expect(read.body.data!.every((row) => row.errorCode !== null)).toBe(true);
  });

  test('T7 B1-19 .. B1-21: the filters go together with the search; a new filter asks 50 rows again; «× Təmizlə» clears them', async () => {
    // The mock takes every action word (Q718 b hides «yazıldı» on the real backend).
    mutableEnv.isApiMocking = true;
    serveMany();
    const reads = recordRequests('GET', /\/v1\/audit$/);
    const { user } = open();
    fireEvent.click(await screen.findByRole('button', { name: /^Daha 50 göstər/ }));
    await waitFor(() =>
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(101),
    );
    choose(moduleBox(), 'Maliyyə');
    await waitFor(() =>
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(51),
    );
    choose(operationBox(), 'yazıldı');
    fireEvent.click(refusedChip());
    await user.type(screen.getByRole('textbox', { name: t('audit.search') }), 'fin');
    await waitFor(() => expect(params(reads.at(-1)!).get('q')).toBe('fin'));
    const last = params(reads.at(-1)!);
    expect(last.getAll('module')).toEqual(['finance']);
    expect(last.getAll('operation')).toEqual(['recorded']);
    expect(last.get('rejected')).toBe('true');
    expect(last.get('farmId')).toBe('f1');
    const asked = reads.length;
    fireEvent.click(screen.getByRole('button', { name: '× Təmizlə' }));
    // Back to the first read's key: answered from the cache, the rows asked (50) kept.
    await waitFor(() =>
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(51),
    );
    expect(reads.slice(asked).every((url) => !params(url).has('module'))).toBe(true);
    expect(screen.getByRole('textbox', { name: t('audit.search') })).toHaveValue('');
    expect(moduleBox()).toHaveValue('');
    expect(operationBox()).toHaveValue('');
    expect(refusedChip()).toHaveAttribute('aria-pressed', 'false');
  });

  test('T8 B1-22, B1-4: the audit export sends the orchard and the filters and names the orchard', async () => {
    const previews = recordRequests('GET', '/v1/exports/preview');
    const { user } = open();
    await countChip();
    choose(moduleBox(), 'Maliyyə');
    fireEvent.click(refusedChip());
    await user.click(screen.getByRole('button', { name: t('audit.export') }));
    const drawer = within(await screen.findByRole('dialog', { name: t('exports.title') }));
    await user.selectOptions(drawer.getByRole('combobox'), 'audit');
    await drawer.findByText(/^Audit jurnalı — Quba Bağı \(yuxarıda seçilmiş bağ\) · \d+ sətir\./);
    const sent = params(previews.at(-1)!);
    expect(sent.get('farmId')).toBe('f1');
    expect(sent.getAll('module')).toEqual(['finance']);
    expect(sent.get('rejected')).toBe('true');
  });

  test('T9 B1-24, OA1-14 / 15: the new controls sit between the lock text and the search, in their own wrapping group', async () => {
    open();
    await countChip();
    const order = [
      moduleBox(),
      operationBox(),
      refusedChip(),
      screen.getByRole('textbox', { name: t('audit.search') }),
    ];
    for (let index = 1; index < order.length; index += 1)
      expect(
        order[index - 1]!.compareDocumentPosition(order[index]!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    const group = moduleBox().parentElement!;
    expect(group).toHaveClass('flex', 'flex-wrap', 'w-full', 'sm:w-auto', 'ms-auto');
    expect(moduleBox()).toHaveClass('flex-1', 'sm:flex-none');
  });
});
