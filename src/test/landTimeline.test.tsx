import { act, renderHook, screen, waitFor, within } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { createSessionBridge, useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import {
  useCancelMutation,
  useSaveWaterMutation,
} from '@/features/field-work/api/useFieldWorkMutations';
import { landKeys } from '@/features/land';
import { db } from '@/mocks/db';
import { createdNote } from '@/mocks/parcelNotes';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// S3 B15d (docs/inventory/drafts/land-detail-cells-b15d.md, audit LND-17): the merged kvartal «Tarixçə» (P:611-634,
// P:10721-10746) from AN-183 `GET /v1/parcels/{id}/timeline?group&page`. Seed f1k1: 16 events (field work 8, plantings
// and losses 5, structure 3: the creation and two edits), newest first; f2k3: 3 events, no field work.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const SUFFIX = 'struktur, əkmə, itki, sahə işləri, yığım';

const open = (parcelId: string, { login = 'sahib@shoomla.az', selection = 'f1' } = {}) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(ROUTES.parcel(parcelId));
};
const head = (count: number) =>
  screen.findByRole('button', { name: `Tarixçə ${String(count)} hadisə · ${SUFFIX}` });
const chip = (name: string) => screen.getByRole('button', { name });
const rows = () => screen.queryAllByTestId('timeline-row');
const rowTexts = () =>
  rows().map((row) =>
    [...row.querySelectorAll('[data-part]')].map((part) => plain(part.textContent)).join(' | '),
  );
const dotOf = (row: HTMLElement) => row.querySelector('[data-dot]') as HTMLElement;
const more = (rest: number) =>
  screen.getByRole('button', { name: `Daha çox göstər (${String(rest)} qalıb)` });
const openTimeline = async (parcelId = 'f1k1', count = 16, options = {}) => {
  const view = open(parcelId, options);
  await view.user.click(await head(count));
  await screen.findAllByTestId('timeline-row');
  return view;
};

test('B-40: the closed head shows the backend count with the kinds', async () => {
  open('f1k1');
  const button = await head(16);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('button', { name: 'Hamısı · 16' })).not.toBeInTheDocument();
  expect(rows()).toHaveLength(0);
});

test('B-41: open shows the chips with the backend counts and the first 15 rows, newest first', async () => {
  await openTimeline();
  expect(await head(16)).toHaveAttribute('aria-expanded', 'true');
  expect(chip('Hamısı · 16')).toHaveAttribute('aria-pressed', 'true');
  expect(chip('Sahə işləri · 8')).toHaveAttribute('aria-pressed', 'false');
  expect(chip('Əkmə & itki · 5')).toHaveAttribute('aria-pressed', 'false');
  expect(chip('Struktur · 3')).toHaveAttribute('aria-pressed', 'false');
  expect(rows()).toHaveLength(15);
  expect(rowTexts()[0]).toBe(
    'Sİ-015 · Budama · gözləyir | plan: Budama, ağac başına · Həmyəlidən gələnlər 3 nəfər | 27.10.2026',
  );
  expect(rowTexts()[14]).toBe(
    'Əkmə · Golden | cərgə 1–9, 11–19, 21–29, 31–39, 41–59, 76–84 | 15.03.2018',
  );
});

test('B-42: each kind of event has its title, sub-line, who, date and dot colour', async () => {
  await openTimeline();
  const texts = rowTexts();
  const row = (start: string) => rows()[texts.findIndex((text) => text.startsWith(start))]!;
  expect(texts).toContain(
    'Sİ-009 · Budama · tamamlandı | 5 cərgə · Həmyəlidən gələnlər + Göylərdən · 5 nəfər | 25.10.2026',
  );
  expect(texts).toContain(
    'Sİ-008 · İplə bağlama · tamamlandı | 420 metr · Elşən Quliyev + Rauf Hüseynov · 2 nəfər | 22.10.2026',
  );
  expect(texts).toContain(
    'Sİ-007 · Məhsul yığımı · tamamlandı | 4 000 kq (Golden 3 000, Fuji 1 000) · Həmyəlidən gələnlər 8 nəfər | 20.10.2026',
  );
  expect(texts).toContain('Kvartal redaktə edildi | kiçik düzəliş | Elçin Şəfa | 05.10.2026');
  const f1k1 = db.parcels.find((parcel) => parcel.id === 'f1k1')!;
  expect(texts).toContain(`Kvartal yaradıldı | ${createdNote(f1k1)} | Elçin Şəfa | 24.09.2026`);
  expect(texts).toContain('İtki · −150 Fuji | cərgə 60–62 · Quruma | 22.07.2026');
  expect(texts).toContain('İtki · −20 Rozblov | cərgə 10 · Şaxta / dolu | 02.04.2026');
  expect(texts).toContain('Əkmə · Fuji | cərgə 60–75 | 15.03.2019');
  expect(dotOf(row('Sİ-009'))).toHaveStyle({ backgroundColor: '#7c3aed' });
  expect(dotOf(row('Sİ-007'))).toHaveStyle({ backgroundColor: '#d97706' });
  expect(dotOf(row('Kvartal redaktə'))).toHaveStyle({ backgroundColor: '#0ea5e9' });
  expect(dotOf(row('İtki · −150'))).toHaveStyle({ backgroundColor: '#dc2626' });
  expect(dotOf(row('Əkmə · Fuji'))).toHaveStyle({ backgroundColor: '#16a34a' });
});

test('B-42: a cancelled line is grey; typed trees, a refill and used materials are in the sub-line', async () => {
  const entry = db.workEntries.find((item) => item.id === 'we-10')!;
  entry.status = 'CANCELLED';
  db.plantings.find((item) => item.id === 'e2')!.rowRanges = [
    { fromRow: 60, toRow: 75, treesPerRow: 10 },
  ];
  const loss = db.losses.find((item) => item.id === 'ls-e2-1')!;
  loss.filledByPlantingId = 'e1';
  loss.filledOn = '2026-08-04';
  await openTimeline();
  const texts = rowTexts();
  expect(texts[0]).toBe(
    'Sİ-015 · Budama · ləğv | plan: Budama, ağac başına · Həmyəlidən gələnlər 3 nəfər | 27.10.2026',
  );
  expect(dotOf(rows()[0]!)).toHaveStyle({ backgroundColor: '#cbd5e1' });
  expect(texts).toContain('Əkmə · Fuji | cərgə 60–75 · 160 ağac | 15.03.2019');
  expect(texts).toContain(
    'İtki · −150 Fuji | cərgə 60–62 · Quruma · yeri doldurulub 04.08.2026 | 22.07.2026',
  );
});

test('B-42: used materials of a completed line', async () => {
  // f1k3: 11 events since the seeded Golden harvest Sİ-035 (gate BG3 G-26).
  await openTimeline('f1k3', 11);
  expect(rowTexts()).toContain(
    'Sİ-019 · Dərmanlama · tamamlandı | 29 cərgə · Alətli işçi 2 nəfər · Topaz 100 EC 1 L | 21.10.2026',
  );
});

test('B-43: «Daha çox göstər (1 qalıb)» loads the next page and goes away at the end', async () => {
  const { user } = await openTimeline();
  await user.click(more(1));
  await waitFor(() => expect(rows()).toHaveLength(16));
  expect(rowTexts()[15]).toBe('Əkmə · Rozblov | cərgə 10, 20, 30, 40 | 15.03.2018');
  expect(screen.queryByRole('button', { name: /Daha çox göstər/ })).not.toBeInTheDocument();
});

test('B-44, B-45: a chip shows its first page; the same chip again reads nothing', async () => {
  const { user } = await openTimeline();
  const reads = recordRequests('GET', '/parcels/f1k1/timeline');
  await user.click(chip('Sahə işləri · 8'));
  await waitFor(() => expect(rows()).toHaveLength(8));
  expect(chip('Sahə işləri · 8')).toHaveAttribute('aria-pressed', 'true');
  expect(chip('Hamısı · 16')).toHaveAttribute('aria-pressed', 'false');
  expect(rowTexts().every((text) => text.startsWith('Sİ-'))).toBe(true);
  expect(screen.queryByRole('button', { name: /Daha çox göstər/ })).not.toBeInTheDocument();
  expect(reads).toHaveLength(1);
  expect(reads[0]).toContain('group=FIELD_WORK');
  await user.click(chip('Sahə işləri · 8'));
  await user.dblClick(chip('Sahə işləri · 8'));
  expect(reads).toHaveLength(1);
  expect(rows()).toHaveLength(8);
  await user.click(chip('Struktur · 3'));
  await waitFor(() =>
    expect(rowTexts()[0]).toBe('Kvartal redaktə edildi | kiçik düzəliş | Elçin Şəfa | 05.10.2026'),
  );
  expect(rows()).toHaveLength(3);
});

test('B-46: a filter with no events says so', async () => {
  const { user } = await openTimeline('f2k3', 3, { selection: 'f2' });
  await user.click(chip('Sahə işləri · 0'));
  expect(await screen.findByText('Bu süzgəcdə hadisə yoxdur.')).toBeVisible();
  expect(rows()).toHaveLength(0);
});

test('B-47: the head closes again; a double click leaves it as it was', async () => {
  const { user } = await openTimeline();
  const button = await head(16);
  await user.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(rows()).toHaveLength(0);
  await user.dblClick(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('B-48: the open flag and the filter stay for the session (Q116 a); a sign-out forgets them', async () => {
  const { user, router } = await openTimeline();
  await user.click(chip('Əkmə & itki · 5'));
  await user.click(chip('Əkmə & itki · 5'));
  await act(() => router.navigate(ROUTES.parcel('f1k3')));
  expect(await head(11)).toHaveAttribute('aria-expanded', 'true');
  expect(await screen.findByRole('button', { name: 'Əkmə & itki · 2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await waitFor(() => expect(rowTexts()[0]).toBe('Əkmə · Fuji | cərgə 30–44 | 15.03.2021'));
  act(() => useSessionStore.getState().endSession());
  signInAs('sahib@shoomla.az');
  await act(() => router.navigate(ROUTES.parcel('f1k1')));
  expect(await head(16)).toHaveAttribute('aria-expanded', 'false');
});

test('B-49: a kvartal with no event has no block', async () => {
  const reads = recordRequests('GET', '/parcels/f1k2/timeline');
  db.parcelHistory.set('f1k2', []);
  db.plantings = db.plantings.filter((item) => item.parcelId !== 'f1k2');
  db.workEntries = db.workEntries.filter((item) => item.parcelId !== 'f1k2');
  open('f1k2');
  await screen.findByText('Ölçü', { selector: 'dt' });
  await waitFor(() => expect(reads).toHaveLength(1));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.queryByText(/Tarixçə/)).not.toBeInTheDocument();
});

test('B-50: a failed read shows the retry inside the block; the card stays', async () => {
  let fail = true;
  server.use(
    http.get(`${v1}/parcels/:id/timeline`, () =>
      fail ? HttpResponse.json({ code: 'INTERNAL', message: 'down' }, { status: 503 }) : undefined,
    ),
  );
  const { user } = open('f1k1');
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(screen.getByText('Ölçü', { selector: 'dt' })).toBeVisible();
  fail = false;
  await user.click(retry);
  expect(await head(16)).toBeVisible();
});

test('B-50: a failed next page keeps the rows, says so and offers the button again', async () => {
  const { user } = await openTimeline();
  server.use(
    http.get(`${v1}/parcels/:id/timeline`, ({ request }) =>
      new URL(request.url).searchParams.get('page') === '2'
        ? HttpResponse.json({ code: 'INTERNAL', message: 'down' }, { status: 503 })
        : undefined,
    ),
  );
  await user.click(more(1));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('common.errors.generic'));
  await waitFor(() => expect(more(1)).toBeEnabled());
  expect(rows()).toHaveLength(15);
});

test('B-51: 31 events page as 15 / 15 / 1 with the rest from the backend total', async () => {
  const extra = Array.from({ length: 15 }, (_, index) => ({
    id: `h-x-${String(index)}`,
    action: 'UPDATED',
    at: `2026-08-${String(10 + index)}T08:00:00.000Z`,
    actorName: 'Elçin Şəfa',
    note: 'kiçik düzəliş',
  }));
  db.parcelHistory.set('f1k1', [...extra, ...(db.parcelHistory.get('f1k1') ?? [])]);
  const { user } = await openTimeline('f1k1', 31);
  await user.click(more(16));
  await waitFor(() => expect(rows()).toHaveLength(30));
  await user.click(more(1));
  await waitFor(() => expect(rows()).toHaveLength(31));
});

test('B-52: planting and field-work writes refresh the timeline', async () => {
  const key = landKeys.timeline('f1', 'f1k1', 'ALL');
  // Planting and parcel writes refresh `landKeys.parcels(farmId)`.
  expect(key.slice(0, landKeys.parcels('f1').length)).toEqual([...landKeys.parcels('f1')]);
  const queryClient = createQueryClient();
  const spy = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { result } = renderHook(() => useCancelMutation('f1'), { wrapper });
  await act(() =>
    result.current
      .mutateAsync({ entry: db.workEntries.find((item) => item.id === 'we-10')!, reason: 'test' })
      .catch(() => undefined),
  );
  const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
  expect(
    keys.some(
      (prefix) => prefix && key.slice(0, prefix.length).every((part, i) => part === prefix[i]),
    ),
  ).toBe(true);
});

test.each(['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az'])(
  'B-53: %s reads the whole timeline with the chips',
  async (login) => {
    await openTimeline('f1k1', 16, { login });
    expect(chip('Sahə işləri · 8')).toBeVisible();
    expect(rows()).toHaveLength(15);
  },
);

test('B-53: «Bütün bağlar» reads the whole timeline', async () => {
  await openTimeline('f1k1', 16, { selection: 'all' });
  expect(rows()).toHaveLength(15);
});

test('B-56: a field-material return adds no timeline event', async () => {
  const { user } = await openTimeline();
  await user.click(await screen.findByRole('button', { name: 'Sahədəki materiallar · 4 qeyd' }));
  const record = within(
    screen.getAllByTestId('field-record').find((row) => row.textContent.startsWith('Anker'))!,
  );
  await user.click(record.getByRole('button', { name: 'Anbara qaytar' }));
  const dialog = within(await screen.findByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: /Anbara qaytar/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await head(16)).toBeVisible();
});

// Gate land-b14d-b15 round 1.
test('G-2: a completed line carries its fact note and the «materialsız» reason after the quantity (P:15232-15239)', async () => {
  const entry = db.workEntries.find((item) => item.id === 'we-4')!;
  entry.note = 'Ugurlu oldu';
  entry.noMaterialReason = 'anbar boş';
  await openTimeline();
  expect(rowTexts()).toContain(
    'Sİ-009 · Budama · tamamlandı | 5 cərgə · Ugurlu oldu · [materialsız: anbar boş] · Həmyəlidən gələnlər + Göylərdən · 5 nəfər | 25.10.2026',
  );
});

test('G-1: the active chip again goes back to the first 15 (P:10737 kvTlN 15)', async () => {
  const { user } = await openTimeline();
  await user.click(more(1));
  await waitFor(() => expect(rows()).toHaveLength(16));
  await user.click(chip('Hamısı · 16'));
  await waitFor(() => expect(rows()).toHaveLength(15));
  expect(more(1)).toBeVisible();
});

test('G-1: another chip and back starts at the first 15', async () => {
  const { user } = await openTimeline();
  await user.click(more(1));
  await waitFor(() => expect(rows()).toHaveLength(16));
  await user.click(chip('Struktur · 3'));
  await waitFor(() => expect(rows()).toHaveLength(3));
  await user.click(chip('Hamısı · 16'));
  await waitFor(() => expect(rows()).toHaveLength(15));
  expect(more(1)).toBeVisible();
});

test('G-1: leaving the kvartal and coming back starts at the first 15 (Q116 a)', async () => {
  const { user, router } = await openTimeline();
  await user.click(more(1));
  await waitFor(() => expect(rows()).toHaveLength(16));
  await act(() => router.navigate(ROUTES.parcel('f1k3')));
  await head(11);
  await act(() => router.navigate(ROUTES.parcel('f1k1')));
  await head(16);
  await waitFor(() => expect(rows()).toHaveLength(15));
  expect(more(1)).toBeVisible();
});

test('G-3: a field-work write refreshes the kvartal read («Bu sezon su») of one orchard and of «Bütün bağlar»', async () => {
  const queryClient = createQueryClient();
  const spy = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { result } = renderHook(() => useCancelMutation('f1'), { wrapper });
  await act(() =>
    result.current
      .mutateAsync({ entry: db.workEntries.find((item) => item.id === 'we-10')!, reason: 'test' })
      .catch(() => undefined),
  );
  const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
  const covers = (key: readonly unknown[]) =>
    keys.some(
      (prefix) => prefix && key.slice(0, prefix.length).every((part, i) => part === prefix[i]),
    );
  expect(covers(landKeys.parcel('f1', 'f1k1'))).toBe(true);
  expect(covers(landKeys.orgParcel('f1k1'))).toBe(true);
});

test('G-7: a planting and a loss with their creator show the who line (test-only answer; pin, not red first)', async () => {
  server.use(
    http.get(`${v1}/parcels/:id/timeline`, () =>
      HttpResponse.json({
        data: {
          counts: { all: 2, fieldWork: 0, planting: 2, structure: 0 },
          items: [
            {
              id: 'x1',
              kind: 'LOSS',
              date: '2026-07-22',
              who: 'Elçin Şəfa',
              varietyName: 'Fuji',
              quantity: 280,
              fromRow: 60,
              toRow: 64,
              reason: 'Quruma',
              refilledOn: null,
            },
            {
              id: 'x2',
              kind: 'PLANTING',
              date: '2026-03-15',
              who: 'Elçin Şəfa',
              varietyName: 'Golden',
              rows: [{ fromRow: 60, toRow: 63 }],
              typedTrees: 280,
            },
          ],
          meta: { page: 1, limit: 15, total: 2, totalCapped: false },
        },
      }),
    ),
  );
  await openTimeline('f1k1', 2);
  expect(rowTexts()).toEqual([
    'İtki · −280 Fuji | cərgə 60–64 · Quruma | Elçin Şəfa | 22.07.2026',
    'Əkmə · Golden | cərgə 60–63 · 280 ağac | Elçin Şəfa | 15.03.2026',
  ]);
});

// Gate land-b14d-b15 round 2 (closeout).
test('G-9: a chip pick keeps a refresh the field-work write asked for (B-52)', async () => {
  const { user, queryClient } = await openTimeline();
  await user.click(chip('Sahə işləri · 8'));
  await waitFor(() => expect(rows()).toHaveLength(8));
  await user.click(chip('Hamısı · 16'));
  await waitFor(() => expect(rows()).toHaveLength(15));
  db.workEntries.find((item) => item.id === 'we-11')!.status = 'CANCELLED';
  await act(() => queryClient.invalidateQueries({ queryKey: landKeys.timelines('f1') }));
  await user.click(chip('Sahə işləri · 8'));
  await waitFor(() => expect(rowTexts()[1]).toMatch(/^Sİ-016 · Suvarma · ləğv/));
});

test('G-10: a water fact write refreshes the kvartal read («Bu sezon su») of one orchard and of «Bütün bağlar»', async () => {
  const queryClient = createQueryClient();
  const spy = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { result } = renderHook(() => useSaveWaterMutation('f1'), { wrapper });
  await act(() =>
    result.current
      .mutateAsync({
        entry: db.workEntries.find((item) => item.id === 'we-13')!,
        // openapi `PutWorkEntryWaterRequestDTO` keys (backend cdf4568).
        body: { waterLakeId: null, waterHoursMilli: 3_000 },
      })
      .catch(() => undefined),
  );
  const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
  const covers = (key: readonly unknown[]) =>
    keys.some(
      (prefix) => prefix && key.slice(0, prefix.length).every((part, i) => part === prefix[i]),
    );
  expect(covers(landKeys.parcel('f1', 'f1k1'))).toBe(true);
  expect(covers(landKeys.orgParcel('f1k1'))).toBe(true);
});
