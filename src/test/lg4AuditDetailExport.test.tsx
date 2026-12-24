import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { todayIso } from '@/features/plantings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARMS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice LG4 (docs/inventory/drafts/lg4-audit-detail-export.md, behaviour table B4-1 .. B4-30): the detail modal «Audit
// qeydinin təfsilatı» (the «Qeyd» fields, the «Dəyişiklik — təfərrüat» parts, close, focus) and the page's «İxrac» on
// the «Audit jurnalı» type (the current filter, the file, the journal's own row, the roles).

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const UUID = '7f0c1e52-3a4b-4c5d-8e6f-112233445566';
const DETAIL = 'Audit qeydinin təfsilatı';
const BOM = '\uFEFF';

type Row = Record<string, unknown>;

/** One row in the backend's shape (`AuditEntryResponseDTO`). */
const entry = (index: number, patch: Row): Row => ({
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
  ...patch,
});

const ROWS: Row[] = [
  entry(1, {
    occurredAt: '2026-12-03T14:30:56.000Z',
    sourceModule: 'finance',
    operation: 'fin_event_voided',
    docNo: 'ÖD-066',
    diff: [
      { field: 'status', old: 'CONFIRMED', new: 'VOID' },
      { field: 'note', old: null, new: null },
    ],
    reason: 'səhv yazılıb',
  }),
  entry(2, {
    actorName: 'resadd@agroshefa.az',
    actorRole: 'AGRONOMIST',
    sourceModule: 'land',
    operation: 'parcel_created',
    diff: [
      { field: 'rowSpacingCm', old: null, new: 400 },
      { field: 'productId', old: null, new: UUID },
      { field: 'farmId', old: null, new: 'f1' },
      { field: 'plantDate', old: null, new: '2026-10-27' },
      { field: 'lastLoginAt', old: '2026-11-30T07:40:00.000Z', new: '2026-12-03T18:29:59.288Z' },
    ],
  }),
  entry(3, {
    actorKind: 'SYSTEM',
    actorName: null,
    actorRole: null,
    sourceModule: 'finance',
    operation: 'cash_operation_recorded',
  }),
  entry(4, {
    actorKind: 'PLATFORM',
    actorName: null,
    actorRole: null,
    sourceModule: 'platform',
    operation: 'organization_status_changed',
  }),
  entry(5, {
    actorRole: 'VIEWER',
    sourceModule: 'finance',
    operation: 'forbidden_read',
    errorCode: 'FORBIDDEN_SCOPE',
    rule: '4.3',
    reason: 'You are not allowed to perform this action',
  }),
];

function serve(rows: Row[] = ROWS) {
  server.use(
    http.get(`${v1}/audit`, () =>
      HttpResponse.json({
        data: rows,
        meta: { requestId: 'r', page: 1, limit: 50, total: rows.length, totalCapped: false },
      }),
    ),
  );
}

function open(email = SAHIB, path: string = MODULE_PATHS.audit) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(path);
}

const bodyRows = async () =>
  within(await screen.findByRole('table'))
    .getAllByRole('row')
    .slice(1);
const viewOf = (row: HTMLElement) => within(row).getByRole('button', { name: 'Ətraflı bax' });
const dialogs = () => screen.queryAllByRole('dialog', { name: DETAIL });
/** Each «key → value» of a part of the detail, in order. */
const pairsOf = (scope: HTMLElement) =>
  within(scope)
    .queryAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent ?? null]);
const region = (dialog: HTMLElement, name: string) => within(dialog).getByRole('region', { name });

async function openDetail(index: number) {
  const rows = await bodyRows();
  fireEvent.click(within(rows[index]!).getAllByRole('cell')[2]!);
  return screen.findByRole('dialog', { name: DETAIL });
}

describe('LG4 detail fields', () => {
  test('T1 B4-1, B4-3: a row click opens «Audit qeydinin təfsilatı» once with Kim, Rol, Modul, Əməliyyat, Nə vaxt', async () => {
    serve();
    open();
    const rows = await bodyRows();
    const cell = within(rows[0]!).getAllByRole('cell')[1]!;
    fireEvent.click(cell);
    fireEvent.click(cell);
    const dialog = await screen.findByRole('dialog', { name: DETAIL });
    expect(dialogs()).toHaveLength(1);
    expect(pairsOf(region(dialog, 'Qeyd'))).toEqual([
      ['Kim', 'Elçin Şəfa'],
      ['Rol', 'Sahib'],
      ['Modul', 'Maliyyə'],
      ['Əməliyyat', 'ləğv edildi'],
      ['Nə vaxt', formatDateTime('2026-12-03T14:30:56.000Z')],
    ]);
    expect(region(dialog, 'Dəyişiklik — təfərrüat')).toBeInTheDocument();
  });

  test('T5 B4-14, B4-15: SYSTEM and PLATFORM rows name «Sistem» / «Shoomla dəstək» and show Rol «—»', async () => {
    serve();
    open();
    const system = await openDetail(2);
    expect(pairsOf(region(system, 'Qeyd')).slice(0, 2)).toEqual([
      ['Kim', 'Sistem'],
      ['Rol', '—'],
    ]);
    fireEvent.click(within(system).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    const platform = await openDetail(3);
    expect(pairsOf(region(platform, 'Qeyd')).slice(0, 3)).toEqual([
      ['Kim', 'Shoomla dəstək'],
      ['Rol', '—'],
      ['Modul', 'Shoomla dəstək'],
    ]);
  });
});

describe('LG4 detail parts', () => {
  const parts = (dialog: HTMLElement) => pairsOf(region(dialog, 'Dəyişiklik — təfərrüat'));

  test('T3 B4-9 .. B4-12, B4-17: docNo first as «Sənəd», update «old → new», reason «Səbəb», a create the new value; field words, metres, the farm name, a raw id (Q681 a)', async () => {
    serve();
    open();
    const voided = await openDetail(0);
    // The mock's field catalogue words the finance status (LGF2-2, BR-125); without it the codes, as sent.
    await waitFor(() =>
      expect(parts(voided)).toEqual([
        ['Sənəd', 'ÖD-066'],
        ['Status', 'Təsdiqləndi → Ləğv edildi'],
        ['Səbəb', 'səhv yazılıb'],
      ]),
    );
    fireEvent.click(within(voided).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    const created = await openDetail(1);
    const farm = FARMS.find((item) => item.id === 'f1')!.name;
    expect(parts(created)).toEqual([
      ['Cərgə arası', '4 m'],
      ['Məhsul', UUID],
      ['Bağ', farm],
      ['Əkin tarixi', '27.10.2026'],
      [
        'Son giriş',
        `${formatDateTime('2026-11-30T07:40:00.000Z')} → ${formatDateTime('2026-12-03T18:29:59.288Z')}`,
      ],
    ]);
    expect(pairsOf(region(created, 'Qeyd'))[1]).toEqual(['Rol', 'Aqronom']);
  });

  test('T4 B4-13: a row without diff, docNo and reason shows no parts', async () => {
    serve();
    open();
    const dialog = await openDetail(2);
    expect(parts(dialog)).toEqual([]);
  });

  test('T6 B4-16: a refusal row shows the errorCode text and the rule, not the English reason', async () => {
    serve();
    open();
    const dialog = await openDetail(4);
    expect(parts(dialog)).toEqual([
      ['Sənəd', t('audit.refusals.FORBIDDEN_SCOPE')],
      ['Qayda', '4.3'],
    ]);
    expect(t('audit.refusals.FORBIDDEN_SCOPE')).not.toBe('audit.refusals.FORBIDDEN_SCOPE');
    expect(within(dialog).queryByText(/not allowed/)).toBeNull();
  });

  test('T8 LG4-7: the card is two columns from 820px (md) and one column below; 880 wide at most, 85vh', async () => {
    serve();
    open();
    const dialog = await openDetail(0);
    expect(dialog).toHaveClass('max-w-[880px]', 'max-h-[85vh]');
    const grid = region(dialog, 'Qeyd').parentElement!;
    expect(grid).toHaveClass('md:grid', 'md:grid-cols-[1fr_1.25fr]', 'md:gap-x-[30px]');
    expect(region(dialog, 'Dəyişiklik — təfərrüat')).toHaveClass('mt-[14px]', 'md:mt-0');
  });
});

describe('LG4 close and focus', () => {
  test('T2 B4-4 .. B4-8: Escape and an outside click close it (owner Q679 b, OA1); Tab stays inside; the page is locked; × closes and focus returns to «Bax»', async () => {
    serve();
    const { user } = open();
    const rows = await bodyRows();
    await user.click(viewOf(rows[1]!));
    await screen.findByRole('dialog', { name: DETAIL });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    await user.click(viewOf((await bodyRows())[1]!));
    // A press on the overlay around the card.
    await user.click((await screen.findByRole('dialog', { name: DETAIL })).parentElement!);
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(document.activeElement).toBe(viewOf((await bodyRows())[1]!));
    await user.click(viewOf((await bodyRows())[1]!));
    const dialog = await screen.findByRole('dialog', { name: DETAIL });
    for (let step = 0; step < 3; step += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    expect(document.body).toHaveAttribute('data-scroll-locked');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(document.activeElement).toBe(viewOf((await bodyRows())[1]!));
    expect(document.body).not.toHaveAttribute('data-scroll-locked');
    // A row click (the row is not focusable): focus lands on that row's «Bax» after the close.
    await user.click(within((await bodyRows())[3]!).getAllByRole('cell')[2]!);
    const again = await screen.findByRole('dialog', { name: DETAIL });
    await user.click(within(again).getByRole('button', { name: t('common.actions.close') }));
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(document.activeElement).toBe(viewOf((await bodyRows())[3]!));
  });
});

// ---- «İxrac» on the audit type (LG4-31 .. LG4-38) ----

/** Every file the page saves (the Blob link of `saveText`): the link's name and the Blob's text, BOM kept. */
const saved: { name: string; text: Promise<string> }[] = [];
beforeEach(() => {
  saved.length = 0;
  let blob: Blob | null = null;
  URL.createObjectURL = vi.fn((made: Blob) => {
    blob = made;
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const bytes = blob!.arrayBuffer();
    saved.push({
      name: this.download,
      text: bytes.then((buffer) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(buffer)),
    });
  });
});

/** The mock journal's total for a filter, read straight as the given user. */
async function totalOf(email: string, params: URLSearchParams) {
  const user = USERS.find((item) => item.email === email)!;
  const query = new URLSearchParams({ limit: '1' });
  for (const key of ['from', 'to', 'q', 'farmId']) {
    const value = params.get(key);
    if (value !== null) query.set(key, value);
  }
  const response = await fetch(`${v1}/audit?${query.toString()}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { meta: { total: number } }).meta.total;
}

async function openExport(user: ReturnType<typeof renderApp>['user']) {
  await user.click(await screen.findByRole('button', { name: t('audit.export') }));
  const drawer = await screen.findByRole('dialog', { name: t('exports.title') });
  return within(drawer);
}
type Drawer = Awaited<ReturnType<typeof openExport>>;
const typeBox = (drawer: Drawer) => drawer.getByRole('combobox');
const typesOf = (drawer: Drawer) =>
  within(typeBox(drawer))
    .getAllByRole('option')
    .map((option) => (option as HTMLOptionElement).value);
// The header orchard narrows the file and the hint names it (owner Q678 b, OA1).
const HINT = /^Audit jurnalı — Quba Bağı \(yuxarıda seçilmiş bağ\) · (\d+) sətir\.$/;

describe('LG4 export', () => {
  test('T9 B4-20, B4-26: «İxrac» starts at fin; the audit type counts the current filter (from, to, q, the orchard) and names the orchard (Q678 b)', async () => {
    const previews = recordRequests('GET', '/v1/exports/preview');
    const { user } = open();
    let drawer = await openExport(user);
    expect(typeBox(drawer)).toHaveValue('fin');
    await user.selectOptions(typeBox(drawer), 'audit');
    let hint = await drawer.findByText(HINT);
    let params = new URL(previews.at(-1)!).searchParams;
    expect(params.get('type')).toBe('audit');
    expect(params.get('farmId')).toBe('f1');
    expect(params.get('from')).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00[+-]\d{2}:\d{2}$/);
    expect(params.get('to')).toMatch(/T23:59:59\.999[+-]\d{2}:\d{2}$/);
    expect(params.has('q')).toBe(false);
    expect(Number(HINT.exec(hint.textContent)![1])).toBe(await totalOf(SAHIB, params));
    await user.click(drawer.getByRole('button', { name: t('exports.cancel') }));
    // Another type was picked: «Ləğv et» asks first (owner Q717 a, Q720 a; OB9a).
    await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const reads = recordRequests('GET', /\/v1\/audit$/);
    fireEvent.change(screen.getByLabelText(t('audit.from')), { target: { value: '2020-01-01' } });
    await user.type(screen.getByLabelText(t('audit.search')), 'fin');
    await waitFor(() => expect(new URL(reads.at(-1)!).searchParams.get('q')).toBe('fin'));
    drawer = await openExport(user);
    await user.selectOptions(typeBox(drawer), 'audit');
    await waitFor(() => expect(new URL(previews.at(-1)!).searchParams.get('q')).toBe('fin'));
    hint = await drawer.findByText(HINT);
    params = new URL(previews.at(-1)!).searchParams;
    expect(params.get('from')).toMatch(/^2020-01-01T00:00:00/);
    const total = await totalOf(SAHIB, params);
    expect(total).toBeGreaterThan(0);
    expect(Number(HINT.exec(hint.textContent)![1])).toBe(total);
  });

  test('T10 B4-21: «İxrac et» downloads agri-audit-{day}.csv of the current filter, toasts, closes and the journal gains its own row', async () => {
    // The seed approves today's attendance at 09:00Z (mocks/attendance.ts:80): before that hour the export's own row
    // is older than those, so the clock is put after it.
    vi.useFakeTimers({ now: new Date(`${todayIso()}T12:00:00Z`), toFake: ['Date'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const files = recordRequests('GET', '/v1/exports');
    const { user } = open();
    const drawer = await openExport(user);
    await user.selectOptions(typeBox(drawer), 'audit');
    const hint = await drawer.findByText(HINT);
    const count = Number(HINT.exec(hint.textContent)![1]);
    await user.click(drawer.getByRole('button', { name: t('exports.download') }));
    expect(await screen.findByText(t('exports.done'))).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: t('exports.title') })).toBeNull(),
    );
    expect(saved).toHaveLength(1);
    expect(saved[0]!.name).toBe(`agri-audit-${todayIso()}.csv`);
    const text = await saved[0]!.text;
    expect(text.startsWith(BOM)).toBe(true);
    const lines = text.slice(1).split('\r\n');
    expect(lines[0]).toBe('"Kim";"Modul";"Əməliyyat";"Dəyişiklik";"Nə vaxt"');
    expect(lines).toHaveLength(count + 1);
    for (const line of lines.slice(1))
      expect(line).toMatch(/^"[^"]*";"[^"]*";"[^"]*";"[^"]*";"\d\d\.\d\d\.\d{4} \d\d:\d\d"$/);
    const file = new URL(files.filter((url) => !url.includes('/preview')).at(-1)!).searchParams;
    expect(file.get('type')).toBe('audit');
    expect(file.get('farmId')).toBe('f1');
    // The newest row of the page is the export's own (P:14284): «Hesabat · ixrac · — → {file} …».
    await waitFor(async () => {
      const cells = within((await bodyRows())[0]!).getAllByRole('cell');
      expect(cells[2]).toHaveTextContent('Hesabat');
      expect(cells[3]).toHaveTextContent('ixrac');
      expect(cells[4]).toHaveTextContent(`agri-audit-${todayIso()}.csv`);
    });
  });

  test('T11 B4-23: a failed file keeps the drawer and toasts the failure', async () => {
    server.use(
      http.get(`${v1}/exports`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    const { user } = open();
    const drawer = await openExport(user);
    await user.selectOptions(typeBox(drawer), 'audit');
    await drawer.findByText(HINT);
    await user.click(drawer.getByRole('button', { name: t('exports.download') }));
    expect(await screen.findByText(t('exports.failed'))).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: t('exports.title') })).toBeInTheDocument();
    expect(saved).toHaveLength(0);
  });

  test('T12 B4-27 .. B4-30: the audit type follows the audit module (Q131 b) and the money gate (R-63)', async () => {
    // Menecer and Baxış read the journal with money: offered.
    for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
      const { user, router } = open(email);
      const drawer = await openExport(user);
      expect(typesOf(drawer)).toContain('audit');
      router.dispose();
      cleanup();
    }
    // Aqronom and Operator do not read the journal: the mock refuses the file (FORBIDDEN_SCOPE).
    for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
      const user = USERS.find((item) => item.email === email)!;
      const response = await fetch(`${v1}/exports/preview?type=audit`, {
        headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
      });
      expect(response.status, email).toBe(403);
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
        'FORBIDDEN_SCOPE',
      );
    }
  });

  test('T13 B4-28, B4-29: a role that reads Maliyyə with money but not the journal gets the money files, not the audit type', async () => {
    const sahib = USERS.find((item) => item.email === SAHIB)!;
    const call = async (method: string, path: string, body?: unknown) => {
      const response = await fetch(`${v1}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${issueSession(sahib.id).accessToken}`,
          'Content-Type': 'application/json',
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return (await response.json()) as { data: { role: string; updatedAt: string }[] };
    };
    const stamp = async () =>
      (await call('GET', '/roles?farmId=f1')).data.find((item) => item.role === 'OPERATOR')!
        .updatedAt;
    // Owner rule Q611 (OA4): the money first, then Maliyyə.
    await call('PUT', '/roles/OPERATOR/modules/finance/toggles/SEE_MONEY', {
      farmId: 'f1',
      on: true,
      updatedAt: await stamp(),
    });
    await call('PUT', '/roles/OPERATOR/modules/finance', {
      farmId: 'f1',
      level: 'VIEW',
      updatedAt: await stamp(),
    });
    const { user } = open('operator@shoomla.az', '/finance?tab=opex');
    await user.click(await screen.findByRole('button', { name: t('finance.export') }));
    const drawer = within(await screen.findByRole('dialog', { name: t('exports.title') }));
    const types = typesOf(drawer);
    expect(types).toContain('fin');
    expect(types).not.toContain('audit');
  });
});
