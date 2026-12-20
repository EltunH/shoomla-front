// S3 RS2a (inventory docs/inventory/drafts/registry-workers-list-rs2a.md): the «Günəmuzd kateqoriyaları» tab of Reyestr:
// sub-nav, banner, columns and cells (pay type, rates, pay schedule), status switch, detail, delete (rule B3), roles,
// «Bütün bağlar», phone cards and the readers. Built on the «Tövsiyəm» line of owner Q312 .. Q314 a (the backend seeds
// no day-labour category: every row is the orchard's own, its detail has «Redaktə et», no base hint; OWNER-QERARLAR.md
// :500), Q320 b (every day-wage row says «Günəmuzd», 3.10-registry.md:28), Q321 a (banner verbatim), the frame rules of
// group RC (Q200 view only in «Bütün bağlar») and the vault rights 3.10-registry.md:52 (Sahib Y D S, Menecer Y D,
// Mühasib reads), delete B3 OWNER-QERARLAR.md:482.
import { screen, waitFor, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { formatMoney } from '@/shared/lib/format';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

const v1 = `${env.apiBaseUrl}/v1`;
const m = (qepik: number) => formatMoney(qepik);
const day = (qepik: number) => `${m(qepik)}/gün`;
const workersPath = ROUTES.registryTab('workers');

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = text
    ? (JSON.parse(text) as { data?: unknown; error?: { code: string; rule?: string } })
    : {};
  return { status: response.status, data: json.data, error: json.error };
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name) as HTMLElement;
const detailRows = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dl > div')].map((row) =>
    [...row.children].map((part) => part.textContent).join(' | '),
  );

async function openWorkers(email = 'sahib@shoomla.az', farm = 'f1', first = 'Göylərdən') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const rendered = renderApp(workersPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, first)).toBeTruthy());
  return { ...rendered, table };
}

async function openDetail(name: string, email?: string) {
  const rendered = await openWorkers(email);
  await rendered.user.click(within(rowOf(rendered.table, name)).getByRole('button', { name }));
  return { ...rendered, detail: await screen.findByRole('dialog', { name }) };
}

describe('RS2a list', () => {
  test('WL-1: the sub-nav «İşçilər» group has «Günəmuzd kateqoriyaları»; the phone select puts it after Materiallar', async () => {
    await openWorkers();
    const nav = screen.getByRole('navigation');
    expect(
      within(nav).getByRole('link', { name: 'Günəmuzd kateqoriyaları' }).getAttribute('href'),
    ).toBe(workersPath);
    const select = screen.getByLabelText<HTMLSelectElement>('Bölmə');
    const options = [...select.options].map((option) => option.text);
    // The Sahib's «Sistem girişi & Rollar» (RS3a, owner Q322 a) and «Tənzimləmələr» (RS4a) close the list.
    expect(options.slice(-5, -1)).toEqual([
      'Materiallar',
      'Günəmuzd kateqoriyaları',
      'Maliyyə kateqoriyaları',
      'Sistem girişi & Rollar',
    ]);
    expect(select.value).toBe('workers');
  });

  test('WL-2 .. WL-9, BL-1 (Q312 a, Q320 b, Q321 a): title, subtitle, banner, columns, cells on Quba Bağı', async () => {
    const { table, user } = await openWorkers();
    expect(screen.getByRole('heading', { name: 'Günəmuzd kateqoriyaları' })).toBeTruthy();
    expect(screen.getByText('Reyestr · 5 qeyd')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Yeni kateqoriya' })).toBeTruthy();
    // LT REG-6: the note sits in the «i» beside the title.
    await user.click(
      within(screen.getByRole('heading', { level: 1 }).parentElement!).getByRole('button', {
        name: 'İzah',
      }),
    );
    expect((await screen.findByRole('dialog')).textContent).toBe(
      'Günəmuzd briqada mənbələri — ad yazılmır: kateqoriya + say + cins kifayətdir; kişi/qadın günlük ' +
        'qiyməti iş qeydinə avto düşür. Adlı (aylıq maaşlı) işçilər burada deyil → İşçilər tabı.',
    );
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((head) => head.textContent),
    ).toEqual([
      'Kateqoriya',
      'Ödəniş tipi',
      'Kişi',
      'Qadın',
      'Ödəniş qrafiki',
      'Status',
      'Əməliyyatlar',
    ]);
    expect(cellsOf(rowOf(table, 'Həmyəlidən gələnlər')).slice(0, 5)).toEqual([
      'Həmyəlidən gələnlər',
      'Günəmuzd',
      day(2500),
      day(2000),
      'ümumi',
    ]);
    expect(cellsOf(rowOf(table, 'Qonaqkənddən')).slice(3, 5)).toEqual([
      'kişi qiyməti',
      'həftə: B.e, C.',
    ]);
    expect(cellsOf(rowOf(table, 'Göylərdən'))[4]).toBe('hər 5 gündən bir · 02.10.2026-dən');
    // Q320 b: no «Ayrı qiymət» in the backend schema (3.10-registry.md:28).
    expect(cellsOf(rowOf(table, 'Alətli işçi')).slice(1, 3)).toEqual(['Günəmuzd', day(3500)]);
    // Every row is the orchard's own (Q312 .. Q314 a): switch and pencil on each.
    expect(within(table).getAllByRole('switch')).toHaveLength(5);
    expect(within(table).getAllByRole('button', { name: /^Redaktə et: / })).toHaveLength(5);
  });

  test('BL-2 (Q312 a): an orchard without categories («Test Bağı») lists none', async () => {
    useFarmScopeStore.setState({ selection: 'f3' });
    signInAs('yeni@shoomla.az');
    renderApp(workersPath);
    expect(await screen.findByText('Reyestr · 0 qeyd')).toBeTruthy();
  });

  test('BL-27: the search reads the rate and schedule texts', async () => {
    const { user, table } = await openWorkers();
    await user.type(screen.getByRole('searchbox', { name: 'Siyahıda axtar' }), 'hər 5');
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(2));
    expect(rowOf(table, 'Göylərdən')).toBeTruthy();
  });
});

describe('RS2a status switch', () => {
  test('WL-10, BL-9: off asks first, toasts, dims the row; the crew list loses it; on is one click', async () => {
    const patches = recordRequests('PATCH', '/v1/worker-categories/');
    const { user, table } = await openWorkers();
    await user.click(within(rowOf(table, 'Göylərdən')).getByRole('switch'));
    const ask = await screen.findByRole('dialog', { name: '«Göylərdən» deaktiv edilsin?' });
    await user.click(within(ask).getByRole('button', { name: 'Deaktiv et' }));
    expect(await screen.findByText('Göylərdən — deaktiv edildi')).toBeTruthy();
    expect(patches).toHaveLength(1);
    await waitFor(() =>
      expect(
        within(rowOf(table, 'Göylərdən')).getByRole('switch').getAttribute('aria-checked'),
      ).toBe('false'),
    );
    const crew = (await send('operator@shoomla.az', 'GET', '/worker-categories?farmId=f1'))
      .data as { id: string; active: boolean; rate?: number | null }[];
    expect(crew.find((row) => row.id === 'wc-f1-goyler')?.active).toBe(false);
    // The Operator's crew list carries no money (3.10-registry.md:68 ²): openapi leaves the rate keys out (BW8b4).
    expect(crew.every((row) => !('rate' in row))).toBe(true);
    await user.click(within(rowOf(table, 'Göylərdən')).getByRole('switch'));
    expect(await screen.findByText('Göylərdən — aktivləşdirildi')).toBeTruthy();
    expect(WORKER_CATEGORIES.find((row) => row.id === 'wc-f1-goyler')?.active).toBe(true);
  });
});

describe('RS2a detail', () => {
  test('WL-12 .. WL-14, BL-4, BL-7 (Q313 a, Q314 a): rows, relations, «Sil» and «Redaktə et», no base hint', async () => {
    const { detail } = await openDetail('Göylərdən');
    expect(detailRows(detail)).toEqual([
      'Ödəniş tipi | Günəmuzd',
      `Qiymət — kişi | ${day(3000)}`,
      'Qiymət — qadın | kişi qiyməti işlədilir',
      'Mənbə | istifadəçi əlavəsi',
      expect.stringMatching(/^İş qeydləri \| (\d+ qeyd|qeyd yoxdur)$/),
      expect.stringMatching(/^Balans \| /),
    ]);
    expect(within(detail).getByRole('button', { name: 'Sil' })).toBeTruthy();
    expect(within(detail).getByRole('button', { name: 'Redaktə et' })).toBeTruthy();
    expect(within(detail).queryByText(/Baza qeydidir/)).toBeNull();
  });

  test('WL-12: a row with a women rate shows it', async () => {
    const { detail } = await openDetail('Həmyəlidən gələnlər');
    expect(detailRows(detail).slice(1, 3)).toEqual([
      `Qiymət — kişi | ${day(2500)}`,
      `Qiymət — qadın | ${day(2000)}`,
    ]);
  });
});

describe('RS2a delete (B3)', () => {
  test('BL-12: a category nothing names is «sərbəst silinir» and removed', async () => {
    const { user, detail } = await openDetail('Yığım fəhləsi');
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(
      await within(dialog).findByText('Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.'),
    ).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText('Yığım fəhləsi silindi')).toBeTruthy();
    expect(WORKER_CATEGORIES.some((row) => row.id === 'wc-f1-yigim')).toBe(false);
  });

  test('BL-13: a category work lines name warns with the count and is soft-deleted; the lookup keeps the name', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=f1')).data as {
      id: string;
      name: string;
      balance: number | null;
    }[];
    const used = rows.find(
      (row) =>
        row.balance === 0 &&
        db.workEntries.some((entry) => entry.crew.some((line) => line.categoryId === row.id)),
    )!;
    const lines = db.workEntries.filter(
      (entry) =>
        entry.status !== 'CANCELLED' && entry.crew.some((line) => line.categoryId === used.id),
    ).length;
    expect(lines).toBeGreaterThan(0);
    const { user, detail, table } = await openDetail(used.name);
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await waitFor(() => expect(dialog.textContent).toContain('Bu qeydlə bağlı'));
    expect(
      await within(dialog).findByText(
        `Bu qeydlə bağlı ${String(lines)} iş qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).`,
      ),
    ).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    await waitFor(() => expect(rowOf(table, used.name)).toBeUndefined());
    // Never listed again; the lines keep the name (owner Q450 a, AN-280), `includeDeleted` is 422.
    expect(
      (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=f1&includeDeleted=true'))
        .status,
    ).toBe(422);
    const named = db.workEntries.filter((entry) =>
      entry.crew.some((line) => line.categoryId === used.id),
    );
    for (const entry of named) expect(entry.names[used.id]).toBe(used.name);
  });

  test('BL-14: a category with an open wage balance blocks with the amount, «Sil» off', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=f1')).data as {
      name: string;
      balance: number | null;
    }[];
    const owed = rows.find((row) => (row.balance ?? 0) !== 0);
    expect(owed).toBeTruthy();
    const { user, detail } = await openDetail(owed!.name);
    expect(detailRows(detail).at(-1)).toBe(
      // The backend's sign, positive = owed (FF-b-5), printed as the ledger (P:9899).
      `Balans | ${m(-owed!.balance!)}${owed!.balance! > 0 ? ' — veriləcək' : ''}`,
    );
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(await within(dialog).findByText(/borc bağlanmamış qeyd silinmir/)).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toHaveProperty('disabled', true);
  });
});

describe('RS2a roles and «Bütün bağlar»', () => {
  test('WL-17: the Manager has the switch and the pencil, no «Sil»', async () => {
    const { detail } = await openDetail('Göylərdən', 'menecer@shoomla.az');
    expect(within(detail).queryByRole('button', { name: 'Sil' })).toBeNull();
    expect(within(detail).getByRole('button', { name: 'Redaktə et' })).toBeTruthy();
  });

  test('WL-17, BL-18 (3.10-registry.md:52): the Accountant reads five columns, no primary, the read-only banner', async () => {
    const { table, user } = await openWorkers('muhasib@shoomla.az');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((head) => head.textContent),
    ).toEqual(['Kateqoriya', 'Ödəniş tipi', 'Kişi', 'Qadın', 'Ödəniş qrafiki']);
    expect(screen.queryByRole('button', { name: 'Yeni kateqoriya' })).toBeNull();
    expect(screen.getByText(/rolunuz yalnız baxışdır/)).toBeTruthy();
    expect(cellsOf(rowOf(table, 'Həmyəlidən gələnlər'))[2]).toBe(day(2500));
    await user.click(within(rowOf(table, 'Göylərdən')).getByRole('button', { name: 'Göylərdən' }));
    const detail = await screen.findByRole('dialog', { name: 'Göylərdən' });
    expect(within(detail).queryByRole('button', { name: 'Redaktə et' })).toBeNull();
  });

  test('WL-18 (Q200 a): «Bütün bağlar» lists both orchards, view only, status as text', async () => {
    const { table } = await openWorkers('sahib@shoomla.az', 'all');
    expect(screen.getByText('Reyestr · 9 qeyd')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Yeni kateqoriya' })).toBeNull();
    expect(within(table).queryAllByRole('switch')).toHaveLength(0);
    expect(within(table).queryAllByRole('button', { name: /^Redaktə et/ })).toHaveLength(0);
    // BG1b G-12: the orchard column after the name (cell 1) tells same-named categories apart.
    expect(cellsOf(rowOf(table, 'Yığım fəhləsi'))[6]).toBe('deaktiv');
  });

  test('BG1b G-12: «Bütün bağlar» names each row’s orchard (column, card, detail); one orchard has no such column', async () => {
    const { table, user } = await openWorkers('sahib@shoomla.az', 'all');
    expect(within(table).getAllByRole('columnheader')[1]?.textContent).toBe('Bağ');
    const same = within(table)
      .getAllByRole('row')
      .filter((tr) => cellsOf(tr)[0] === 'Həmyəlidən gələnlər')
      .map((tr) => cellsOf(tr)[1]);
    expect(same.toSorted()).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
    const row = rowOf(table, 'Göylərdən');
    const orchard = cellsOf(row)[1];
    await user.click(within(row).getByRole('button', { name: 'Göylərdən' }));
    const detail = await screen.findByRole('dialog', { name: 'Göylərdən' });
    expect(detailRows(detail)).toContain(`Bağ | ${orchard}`);
  });

  test('BG1b G-12: one orchard keeps the five columns, no «Bağ» line in the detail', async () => {
    const { table } = await openWorkers();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).not.toContain('Bağ');
  });

  test('WL-19: phone cards: name, then type · rates · schedule; «Redaktə» on each', async () => {
    await openWorkers();
    const cards = within(screen.getByRole('list', { name: 'Siyahının qeydləri' })).getAllByRole(
      'listitem',
    );
    expect(cards).toHaveLength(5);
    const goyler = cards.find((card) => card.textContent.startsWith('Göylərdən'))!;
    expect(goyler.textContent).toContain(
      `Günəmuzd · ${day(3000)} · kişi qiyməti · hər 5 gündən bir · 02.10.2026-dən`,
    );
    expect(within(goyler).getByRole('button', { name: 'Redaktə' })).toBeTruthy();
  });
});

describe('RS2a mock rules (AN-253, AN-256)', () => {
  test('rights: the Manager may not delete, the Accountant may not write (3.10-registry.md:52)', async () => {
    expect(
      (await send('menecer@shoomla.az', 'DELETE', '/worker-categories/wc-f1-yigim?farmId=f1'))
        .status,
    ).toBe(403);
    expect(
      (
        await send('muhasib@shoomla.az', 'PATCH', '/worker-categories/wc-f1-yigim', {
          updatedAt: WORKER_CATEGORIES.find((row) => row.id === 'wc-f1-yigim')?.updatedAt,
          active: true,
        })
      ).status,
    ).toBe(403);
  });

  test('a stale `updatedAt` is 409; no `farmId` lists every held orchard', async () => {
    // BW8b4: a PATCH names the row's orchard; «Bütün bağlar» asks `farmId=all` (openapi `farmId` required).
    const stale = await send('sahib@shoomla.az', 'PATCH', '/worker-categories/wc-f1-yigim', {
      farmId: 'f1',
      updatedAt: '2000-01-01T00:00:00.000Z',
      active: true,
    });
    expect([stale.status, stale.error?.code]).toEqual([409, 'STALE_UPDATE']);
    const all = (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=all')).data as {
      farmId: string;
    }[];
    expect(new Set(all.map((row) => row.farmId))).toEqual(new Set(['f1', 'f2']));
  });

  test('a delete with an open wage balance is 422 3.10.5-balance', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=f1')).data as {
      id: string;
      balance: number | null;
    }[];
    const owed = rows.find((row) => (row.balance ?? 0) !== 0)!;
    const refused = await send(
      'sahib@shoomla.az',
      'DELETE',
      `/worker-categories/${owed.id}?farmId=f1`,
    );
    expect([refused.status, refused.error?.rule]).toEqual([422, '3.10.5-balance']);
  });
});
