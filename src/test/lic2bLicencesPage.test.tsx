import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { platformApi } from '@/features/platform/api/platformApi';
import { addMonthIso } from '@/features/platform/lib/paymentForm';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { ok } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { formatManat } from '@/shared/lib/format';
import { renderApp } from './renderApp';
import { server } from './server';

// LIC2b (docs/inventory/drafts/lic2-licence-payments.md B-1 .. B-25; behaviour b1 .. b19): the «Lisenziya» page by
// paid-until, its five KPIs from the statistics read (Q749 a, BR-183), the İcmal KPI (Q740 b), the customers list sort,
// column and CSV (BR-171, BR-165).

vi.setConfig({ testTimeout: 40_000 });

const base = `${env.apiBaseUrl}/v1/platform`;
const ymd = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000 - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
const dmy = (iso: string) => iso.split('-').reverse().join('.');
const nameOf = (id: string) => platformDb.orgs.find((o) => o.id === id)!.name;
/** `toHaveTextContent` folds the element's no-break space, not the expected text's. */
const money = (qepik: number) => formatManat(qepik).replace(/\s/g, ' ');

/** The seed's money of this month: non-voided records paid this calendar month (BR-183). */
function receivedThisMonth() {
  const month = ymd(0).slice(0, 7);
  return platformDb.orgs
    .flatMap((o) => o.payments)
    .filter((p) => p.voidedAt === null && p.paidOn.startsWith(month))
    .reduce((sum, p) => sum + p.amount, 0);
}

async function signIn(path: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(path);
  return ctx;
}

async function openLicences() {
  const ctx = await signIn('/platform/licences');
  await screen.findByRole('heading', { level: 1, name: 'Lisenziya' });
  return ctx;
}

const row = (orgId: string) => screen.getByRole('link', { name: nameOf(orgId) }).closest('tr')!;
// LT5: the label sits in a row with its «i»; the card is the row's parent.
const kpiCard = (label: string) => screen.getByText(label).closest('div')!.parentElement!;

function urls(path: string) {
  const seen: URL[] = [];
  server.use(
    http.get(`${base}${path}`, ({ request }) => {
      seen.push(new URL(request.url));
    }),
  );
  return seen;
}

function statistics(over: Record<string, number>) {
  server.use(
    http.get(`${base}/statistics`, () =>
      ok({
        organizations: { total: 0, active: 0, trial: 0, suspended: 0 },
        activeFarmCount: 0,
        farmLimitTotal: 0,
        cropNames: {},
        farmUseBp: 0,
        atLimitCount: 0,
        dueSoonCount: 0,
        overdueCount: 0,
        receivedThisMonthAmount: 0,
        areaM2: 0,
        plantedM2: 0,
        plantedBp: 0,
        harvestGram: 0,
        soldGram: 0,
        salesAmount: 0,
        avgPricePerKgE4: null,
        byCrop: [],
        ...over,
      }),
    ),
  );
}

describe('LIC2b «Lisenziya» page', () => {
  test('b1 / B-1, B-4 .. B-9: title, five KPIs in order, figures from the statistics read', async () => {
    await openLicences();
    expect(screen.getByRole('heading', { name: 'Lisenziya' })).toBeInTheDocument();
    const grid = kpiCard('Bu ay daxil olan').parentElement!;
    expect([...grid.children].map((c) => c.firstElementChild!.textContent)).toEqual([
      'Bu ay daxil olan',
      'Bağ istifadəsi',
      '7 gündə bitən',
      'Gecikən',
      'Limiti dolan',
    ]);
    await waitFor(() => {
      expect(kpiCard('Bu ay daxil olan')).toHaveTextContent(money(receivedThisMonth()));
    });
    expect(kpiCard('Bu ay daxil olan')).not.toHaveTextContent('köçürmələr, ləğv edilənsiz');
    expect(kpiCard('Bağ istifadəsi')).toHaveTextContent('6 / 1155% dolu');
    expect(kpiCard('7 gündə bitən')).toHaveTextContent(/^7 gündə bitən1$/);
    expect(kpiCard('Gecikən')).toHaveTextContent(/^Gecikən2$/);
    expect(kpiCard('Limiti dolan')).toHaveTextContent(/^Limiti dolan2/);
    expect(grid.className).toContain('grid-cols-[repeat(auto-fit,minmax(160px,1fr))]');
    expect(screen.queryByText('Tarif')).not.toBeInTheDocument();
  });

  test('b2 / B-10: sort=paidUntil, 25 a page; overdue first, a TRIAL row by its trialUntil', async () => {
    const seen = urls('/organizations');
    await openLicences();
    expect(seen.at(-1)!.searchParams.get('sort')).toBe('paidUntil');
    expect(seen.at(-1)!.searchParams.get('limit')).toBe('25');
    const names = screen
      .getAllByRole('row')
      .slice(1)
      .map((r) => within(r).getAllByRole('link')[0]!.textContent);
    expect(names).toEqual(['org-4', 'org-3', 'org-2', 'org-1'].map(nameOf));
  });

  test('b3 .. b5, b7 / B-14, B-15: paid-until cells, 7-day amber, red overdue, TRIAL date with the alert days', async () => {
    await openLicences();
    expect(row('org-2')).toHaveTextContent(dmy(ymd(5)));
    expect(within(row('org-2')).getByText('5 gün')).toHaveClass('text-amber-700');
    expect(within(row('org-1')).getByText('185 gün')).toHaveClass('text-ink');
    expect(within(row('org-4')).getByText('15 gün keçib')).toHaveClass('text-red-600');
    expect(row('org-3')).toHaveTextContent(`Sınaq: ${dmy(ymd(-2))}`);
    expect(within(row('org-3')).getByText('2 gün keçib')).toHaveClass('text-red-600');
  });

  test('b6 / Q739 a: an ACTIVE customer without a record reads «—» and «Ödəniş qeydi yoxdur» amber', async () => {
    platformDb.orgs.find((o) => o.id === 'org-1')!.payments = [];
    await openLicences();
    expect(within(row('org-1')).getByText('—')).toBeInTheDocument();
    expect(within(row('org-1')).getByText('Ödəniş qeydi yoxdur')).toHaveClass('text-amber-700');
    // b2: a null paidUntil sorts first.
    expect(within(screen.getAllByRole('row')[1]!).getByRole('link')).toHaveTextContent(
      nameOf('org-1'),
    );
  });

  test('b9, b10: received in whole manat; a zero limit total reads «0 / 0», «0% dolu»', async () => {
    statistics({ receivedThisMonthAmount: 1_234_567 });
    await openLicences();
    expect(kpiCard('Bu ay daxil olan')).toHaveTextContent(/^Bu ay daxil olan12\s346\s₼/);
    expect(kpiCard('Bağ istifadəsi')).toHaveTextContent('0 / 00% dolu');
  });

  test('b8: nothing received reads «0 ₼»', async () => {
    statistics({});
    await openLicences();
    expect(kpiCard('Bu ay daxil olan')).toHaveTextContent(/^Bu ay daxil olan0\s₼/);
  });

  test('b11, b12 / B-16: «Ödəniş» opens the record dialog; a payment refreshes the row and the KPI', async () => {
    const ctx = await openLicences();
    expect(within(row('org-2')).queryByRole('button', { name: 'Dəyiş' })).not.toBeInTheDocument();
    await ctx.user.click(within(row('org-2')).getByRole('button', { name: 'Ödəniş' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ödəniş qeyd et' });
    expect(dialog).toHaveTextContent(nameOf('org-2'));
    const before = receivedThisMonth();
    await ctx.user.type(within(dialog).getByLabelText(/Məbləğ/), '100');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => {
      expect(row('org-2')).toHaveTextContent(dmy(addMonthIso(ymd(5))));
      expect(kpiCard('Bu ay daxil olan')).toHaveTextContent(money(before + 10_000));
    });
  });

  test('B-16: «Limit» opens the farm limit dialog', async () => {
    const ctx = await openLicences();
    await ctx.user.click(within(row('org-2')).getByRole('button', { name: 'Limit' }));
    expect(await screen.findByRole('dialog', { name: 'Bağ limiti' })).toBeInTheDocument();
  });

  test('b13: more than 25 customers page by 25', async () => {
    const seed = platformDb.orgs.find((o) => o.id === 'org-1')!;
    for (let i = 0; i < 26; i++) {
      platformDb.orgs.push({
        ...structuredClone(seed),
        id: `org-x${String(i)}`,
        name: `X ${String(i)}`,
      });
    }
    await openLicences();
    expect(await screen.findByText('1–25 / 30')).toBeInTheDocument();
  });
});

describe('LIC2b İcmal and customers list', () => {
  test('b16 / B-19: İcmal has seven cards, «Bu ay daxil olan» at the sixth place', async () => {
    await signIn('/platform');
    const card = (await screen.findByText('Bu ay daxil olan')).closest('div')!.parentElement!;
    await waitFor(() => expect(card).toHaveTextContent(money(receivedThisMonth())));
    expect(card).not.toHaveTextContent('köçürmələr, ləğv edilənsiz');
    const grid = card.parentElement!;
    expect(grid.children).toHaveLength(7);
    expect(grid.children[5]).toBe(card);
  });

  test('b17, b19 / B-21: sort options; «Ödəniş tarixi» sends sort=paidUntil', async () => {
    const seen = urls('/organizations');
    const ctx = await signIn('/platform/customers');
    const select = await screen.findByLabelText('Sıralama');
    expect([...select.querySelectorAll('option')].map((o) => o.textContent)).toEqual([
      'Sahə (böyükdən kiçiyə)',
      'Satış (böyükdən kiçiyə)',
      'Son aktivlik',
      'Ödəniş tarixi',
      'Ad (A–Z)',
    ]);
    await ctx.user.selectOptions(select, 'Ödəniş tarixi');
    await waitFor(() => expect(seen.at(-1)!.searchParams.get('sort')).toBe('paidUntil'));
  });

  test('b18 / B-22: column «Ödənilib / Bağ», paid-until over «a / b» amber at the limit', async () => {
    await signIn('/platform/customers');
    expect(await screen.findByRole('columnheader', { name: 'Ödənilib / Bağ' })).toBeInTheDocument();
    const tr = (id: string) => screen.getByText(nameOf(id)).closest('tr')!;
    const cell = within(tr('org-2')).getByText(dmy(ymd(5))).parentElement!;
    expect(within(cell).getByText('2 / 2')).toHaveClass('text-amber-700');
    expect(within(tr('org-3')).getByText(`Sınaq: ${dmy(ymd(-2))}`)).toBeInTheDocument();
  });
});

describe('LIC2b CSV (B-23, BR-165)', () => {
  test('customers CSV carries «Ödənilib (tarixə qədər)» before «Bağ», no plan columns', async () => {
    const { accessToken } = await platformApi.login({
      email: 'admin@shoomla.az',
      password: MOCK_PASSWORD,
    });
    const res = await fetch(`${base}/exports?kind=organizations`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const [header, ...lines] = ((await res.json()) as { data: { content: string } }).data.content
      .replace('﻿', '')
      .split('\r\n');
    expect(header).toBe(
      // LIC3 (DOC3 BR-165, review L-15 d): the full column set.
      '"Ad";"Status";"Sahib";"E-poçt";"Rayon";"Məhsullar";"Sahə ha";"Əkilmiş ha";"Yığım t";"Satış AZN";"Ödənilib (tarixə qədər)";"Bağ";"Limit";"Son aktivlik"',
    );
    const org2 = lines.find((l) => l.startsWith(`"${nameOf('org-2')}"`))!;
    expect(org2).toContain(`"${dmy(ymd(5))}";"2";"2"`);
    // LIC3 (review L-9): a TRIAL row writes the screen's «Sınaq: DD.MM.YYYY».
    const org3 = lines.find((l) => l.startsWith(`"${nameOf('org-3')}"`))!;
    expect(org3).toContain(`"Sınaq: ${dmy(ymd(-2))}"`);
  });
});
