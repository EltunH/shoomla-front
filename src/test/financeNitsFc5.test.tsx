import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { getResponse, http, HttpResponse } from 'msw';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { financeHandlers } from '@/mocks/handlers/finance';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// Group FC, slice FC5: finance nits F-9, F-13, F-14, F-6, C-2, C-3, M-21, Y-6, F2-03, F2-09 (behaviour table
// docs/inventory/drafts/finance-nits-fc5.md B-1 .. B-16).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/ /g, ' ');

// ---- F-9 «Xalis marja» (owner OQ-4 a: a negative margin is red) ----
const marginBox = async () => {
  const label = await screen.findByText(t('finance.income.margin'));
  return label.parentElement!;
};
/** The live summary with its margin replaced, so 0 and «no maya» are reachable. */
const marginIs = (margin: number | null) =>
  server.use(
    http.get(`${env.apiBaseUrl}/v1/finance/income-summary`, async ({ request }) => {
      // The farm totals only: a season's answer has no margin of its own.
      if (new URL(request.url).searchParams.has('seasonId')) return undefined;
      const live = await getResponse(financeHandlers, request);
      const answer = (await live!.json()) as { data: Record<string, unknown> };
      return HttpResponse.json({
        ...answer,
        data: { ...answer.data, margin, ...(margin === null ? { cost: null } : {}) },
      });
    }),
  );

test('B-1: a cost above the sales gives the backend a negative margin, shown red', async () => {
  // A large Golden-targeted Məsrəf on Quba Bağı's 1-ci kvartal: the sold Golden carries it (mock maya).
  db.financeEvents.push(
    event({
      farmId: 'f1',
      docNo: 'MS-950',
      kind: 'EXPENSE',
      categoryId: 'fc-f1-utilities',
      amount: 5_000_000,
      payment: 'RETRO',
      businessDate: '2026-09-01',
      lines: [{ parcelId: 'f1k1', varietyId: 'var-f1-golden', rowRanges: null, amount: 5_000_000 }],
    }),
  );
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  const box = await marginBox();
  await waitFor(() => expect(plain(box.textContent)).toMatch(/−[\d ,]+ ₼/));
  expect(box).toHaveClass('border-danger-border', 'bg-danger-tint');
  expect(within(box).getByText(t('finance.income.margin'))).toHaveClass('text-danger');
  expect(within(box).getByText(/−[\d ,]+ ₼/, { normalizer: plain })).toHaveClass('text-danger');
});

test('B-2, B-3: a zero or positive margin stays green', async () => {
  for (const margin of [0, 166_539]) {
    marginIs(margin);
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.finance);
    const box = await marginBox();
    await waitFor(() =>
      expect(plain(box.textContent)).toContain(margin === 0 ? '0 ₼' : '1 665,39 ₼'),
    );
    expect(box).toHaveClass('border-brand-100', 'bg-brand-50');
    expect(within(box).getByText(t('finance.income.margin'))).toHaveClass('text-brand-700');
    cleanup();
    server.resetHandlers();
  }
});

test('B-4: no margin (no maya) keeps the green «—»', async () => {
  marginIs(null);
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  const box = await marginBox();
  await waitFor(() => expect(plain(box.textContent)).toContain('—'));
  expect(box).toHaveClass('bg-brand-50');
});

// ---- F-13 / F-14 salary dialog ----
async function openSalary() {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
  );
  return { user, dialog: within(await screen.findByRole('dialog')) };
}

test('B-5: «ⓘ necə işləyir» shows the full prototype text (P:4058)', async () => {
  const { user, dialog } = await openSalary();
  await user.click(dialog.getByRole('button', { name: t('finance.salary.howItWorks') }));
  expect(
    dialog.getByText(
      'Maaş işçinin öz bağının kassasına bağlıdır: «Ödənildi» kassadan çıxır, «Veriləcək» borc olur (Kassa → «Ödə» ilə bağlanır). Avans avtomatik çıxılır. Məbləği yalnız bu ay üçün dəyişə bilərsiniz — kart dəyişmir, səbəb məcburidir. Eyni ay ikinci dəfə hesablanmır. Ümumi bağ xərcidir — mayaya çəki payı ilə bölünür.',
    ),
  ).toBeVisible();
});

const MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
];
const monthText = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]!} ${iso.slice(0, 4)}`;
const early = (month: string) =>
  `${monthText(month)} hələ bitməyib — maaşı əvvəlcədən yazırsınız. Səbəb məcburidir (məs. işçi tezdən gedir, avansı maaşa çevirmək).`;

test('B-6, B-7, B-8: the early box names the dialog month (P:17027); a past month has none', async () => {
  const { dialog } = await openSalary();
  const now = todayIso().slice(0, 7);
  expect(await dialog.findByText(early(now))).toBeVisible();
  const month = dialog.getByLabelText(t('finance.salary.month'));
  const [year, mm] = now.split('-').map(Number) as [number, number];
  const next =
    mm === 12 ? `${String(year + 1)}-01` : `${String(year)}-${String(mm + 1).padStart(2, '0')}`;
  const past =
    mm === 1 ? `${String(year - 1)}-12` : `${String(year)}-${String(mm - 1).padStart(2, '0')}`;
  fireEvent.change(month, { target: { value: next } });
  expect(await dialog.findByText(early(next))).toBeVisible();
  fireEvent.change(month, { target: { value: past } });
  await waitFor(() => expect(dialog.queryByText(/hələ bitməyib/)).toBeNull());
});

// ---- M-21 movement detail «Status» ----
/** A void payment receipt of Quba Bağı (the cashbook keeps void receipts struck), opened from the cashbook. */
async function openVoidMovement(voidReason: string | null) {
  db.payments.push({
    id: 'pay-fc5',
    farmId: 'f1',
    docNo: 'ÖD-951',
    partyId: db.parties.find((item) => item.farmId === 'f1')!.id,
    partyKind: 'PARTY',
    direction: 'OUT',
    amount: 5_100,
    businessDate: '2026-10-20',
    targets: [],
    assignedById: null,
    executedById: null,
    note: null,
    status: 'VOID',
    voidReason,
    createdAt: '2026-10-20T10:00:00Z',
  });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  const note = await screen.findByText(/^LƏĞV · .* · 51 ₼$/, { normalizer: plain });
  await user.click(note.closest('tr')!);
  return within(await screen.findByRole('dialog'));
}

test('B-9: a void movement with a reason «LƏĞV EDİLİB — {reason}»', async () => {
  const dialog = await openVoidMovement('səhv məbləğ');
  expect(dialog.getByText('LƏĞV EDİLİB — səhv məbləğ')).toBeVisible();
});

test('B-10: a void movement with no reason shows «LƏĞV EDİLİB» only (P:9391)', async () => {
  const dialog = await openVoidMovement(null);
  expect(dialog.getByText('LƏĞV EDİLİB')).toBeVisible();
  expect(dialog.queryByText(/LƏĞV EDİLİB — /)).toBeNull();
});

// ---- Y-6 Maya line detail width ----
test('B-11: the Maya line detail grows to 880 from 960 px like the record detail (P:59)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  // A one-line record opens its line detail straight away (P:12488).
  const rows = await screen.findAllByTitle(t('finance.maya.explain.rowOpen'));
  await user.click(rows[0]!);
  const dialog = await screen.findByRole('dialog');
  expect(dialog.className).toContain('lg:w-[min(880px,92vw)]');
});

// ---- F2-03 / F2-09 Ziyan ----
async function openZiyan(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  return view;
}

test('B-14, B-15: the Ziyan header button is «Yeni» (P:16758); Baxış has none', async () => {
  const { user } = await openZiyan();
  const header = screen.getByRole('button', { name: 'Yeni' });
  await user.click(header);
  expect(
    await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
  ).toBeVisible();
  cleanup();
  await openZiyan('baxis@shoomla.az');
  expect(screen.queryByRole('button', { name: 'Yeni' })).toBeNull();
});

test('B-12, B-13: «yalnız jurnala düşür» only for Məhsul and Digər (P:16918)', async () => {
  const { user } = await openZiyan();
  await user.click(screen.getByRole('button', { name: 'Yeni' }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
  );
  const note = t('finance.writeOffForm.journalOnly');
  const category = dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') });
  for (const [value, shown] of [
    // BW8j8: the backend's names (openapi `DamageCategory` PRODUCT).
    ['PRODUCT', true],
    ['OTHER', true],
    ['MATERIAL', false],
    ['MACHINERY', false],
    ['INFRASTRUCTURE', false],
  ] as const) {
    await user.selectOptions(category, value);
    if (shown) expect(dialog.getByText(note)).toBeVisible();
    else expect(dialog.queryByText(note)).toBeNull();
  }
});

// ---- F-6, C-2, C-3: owner Q376 a, Q377 a, Q378 a (the app as built) ----
test('B-16: Məsrəf and Sərmayə status lists and the empty-result text stay as built', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  const status = await screen.findByRole('combobox', { name: /status/i });
  expect(
    within(status)
      .getAllByRole('option')
      .map((item) => item.textContent),
  ).toContain('köhnə qeyd (ödəniş izlənmir)');
  await user.type(screen.getAllByRole('textbox')[0]!, 'zzzzqq');
  expect(await screen.findByText('Bu filtrə uyğun qeyd yoxdur')).toBeVisible();
});
