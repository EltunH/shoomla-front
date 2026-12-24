// Group FF, slice FF1 (docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md, rows FF1-1 .. FF1-12, behaviour B-1 ..
// B-10): owner Q648 b (OD-g-6, FINAL FF-g-7). The open party-less credit debt counts in Kassa «Verəcək — kənar» and
// shows there as one line «Təchizatçısız — {Σ}» without «Ödə». The backend gives the Σ as `payableNoParty` on
// `GET /v1/balances/summary` and counts it in `payableExternal`; the mock (MSW) is that backend.
import { cleanup, screen, within, type BoundFunctions, type queries } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const LINE = () => t('finance.balances.noParty');

const summary = (extra: Record<string, unknown>) =>
  HttpResponse.json({
    data: {
      today: { payable: 0, receivable: 0, payableCount: 0, receivableCount: 0 },
      receivableExternal: 0,
      payableExternal: 140_000,
      receivableInterFarm: 0,
      payableInterFarm: 0,
      receivableAging: [],
      ...extra,
    },
  });
const payable = (seed: Record<string, unknown>) => ({
  partyId: 'pty-s-01',
  farmId: 'f1',
  openCount: 1,
  name: 'AgroKimya MMC',
  type: 'SUPPLIER',
  balance: 50_000,
  aging: null,
  overdueDays: null,
  dueToday: false,
  lastMovementDate: '2026-07-16',
  ...seed,
});
const page = (rows: unknown[]) =>
  HttpResponse.json({
    data: rows,
    meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false },
  });
function serve(noParty: Record<string, unknown>, rows: unknown[]) {
  server.use(
    http.get(`${v1}/balances/summary`, () => summary(noParty)),
    http.get(`${v1}/balances`, ({ request }) =>
      page(new URL(request.url).searchParams.get('side') === 'PAYABLE' ? rows : []),
    ),
  );
}
const TWO_TYPES = [
  payable({}),
  payable({ partyId: 'pty-c-01', name: 'Bakı Marketləri ASC', type: 'CUSTOMER', balance: 90_000 }),
];

async function openPayables() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  const title = t('finance.balances.payableExternal');
  const card = await screen.findByRole('button', { name: (name) => name.startsWith(title) });
  await view.user.click(card);
  const heading = await screen.findByRole('heading', {
    name: (name) => name.startsWith(t('finance.balances.payableTitle')),
  });
  return { ...view, card, section: within(heading.closest('section')!) };
}
const lineOf = (section: BoundFunctions<typeof queries>) =>
  section.queryByText(LINE())?.closest('[data-row]') as HTMLElement | null;

describe('FF1 the Kassa «Təchizatçısız» line', () => {
  test('B-1, FF1-2 .. FF1-4: the line after the rows, chip «Təchizatçı», the amount, no «Ödə»', async () => {
    serve({ payableNoParty: 90_000 }, TWO_TYPES);
    const { section } = await openPayables();
    expect(await section.findByText(LINE())).toBeVisible();
    const line = lineOf(section)!;
    expect(line).not.toBeNull();
    expect(within(line).getByText(t('finance.balances.types.SUPPLIER'))).toBeVisible();
    // Gate FF G-1: the prototype sub line carries the date (P:2153 «son ödəniş», Q646 a «son hərəkət»); the backend
    // gives only the Σ, so the date is «—» (AN-346, BR-118).
    expect(within(line).getByText('son hərəkət —')).toBeVisible();
    const amount = within(line).getByText((_, node) => plain(node?.textContent ?? '') === '900 ₼');
    expect(amount).toHaveClass('text-info');
    expect(within(line).queryByRole('button')).toBeNull();
    // Live run (scripts/parity/ff/out/ff1-live.md, difference 1): the amount lines up with the rows' amounts: an inert,
    // hidden copy of «Ödə» keeps its width.
    const spacer = line.querySelector('[inert][aria-hidden="true"]');
    expect(spacer).not.toBeNull();
    expect(spacer).toHaveClass('invisible');
    // No box of its own: a role without the supplier «Ödə» (Menecer) gets no empty flex item and no extra gap (own
    // re-run after 6512d632: 10 px off).
    expect(spacer).toHaveClass('contents');
    // Last: after every party row.
    const rows = [...line.parentElement!.querySelectorAll('[data-row]')];
    expect(rows.at(-1)).toBe(line);
  });

  test('B-2, B-3, FF1-5: 0, the key absent or the summary refused → no line', async () => {
    serve({ payableNoParty: 0 }, TWO_TYPES);
    let view = await openPayables();
    expect(await view.section.findByText('AgroKimya MMC')).toBeVisible();
    expect(view.section.queryByText(LINE())).toBeNull();
    cleanup();

    serve({}, TWO_TYPES);
    view = await openPayables();
    expect(await view.section.findByText('AgroKimya MMC')).toBeVisible();
    expect(view.section.queryByText(LINE())).toBeNull();
    cleanup();

    server.use(
      http.get(`${v1}/balances/summary`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'Validation failed (uuid is expected)' } },
          { status: 422 },
        ),
      ),
      http.get(`${v1}/balances`, ({ request }) =>
        page(new URL(request.url).searchParams.get('side') === 'PAYABLE' ? TWO_TYPES : []),
      ),
    );
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    await user.click(
      await screen.findByRole('button', {
        name: (name) => name.startsWith(t('finance.balances.payableExternal')),
      }),
    );
    expect(await screen.findByText('AgroKimya MMC')).toBeVisible();
    expect(screen.queryByText(LINE())).toBeNull();
  });

  test('B-4, B-5, FF1-6: another type hides the line; «Təchizatçı» and «Hamısı» show it', async () => {
    serve({ payableNoParty: 90_000 }, TWO_TYPES);
    const { section, user } = await openPayables();
    expect(await section.findByText(LINE())).toBeVisible();
    await user.click(section.getByRole('button', { name: t('finance.balances.types.CUSTOMER') }));
    expect(section.queryByText(LINE())).toBeNull();
    await user.click(section.getByRole('button', { name: t('finance.balances.types.SUPPLIER') }));
    expect(section.getByText(LINE())).toBeVisible();
    await user.click(section.getByRole('button', { name: t('finance.cashbook.all') }));
    expect(section.getByText(LINE())).toBeVisible();
  });

  test('B-6, FF1-7: no party rows → the line alone, no empty text', async () => {
    serve({ payableNoParty: 90_000 }, []);
    const { section } = await openPayables();
    expect(await section.findByText(LINE())).toBeVisible();
    expect(section.queryByText(t('finance.balances.payableEmpty'))).toBeNull();
  });

  test('B-7, FF1-8: the date sort and a date range keep the line last', async () => {
    serve({ payableNoParty: 90_000 }, TWO_TYPES);
    const { section, user } = await openPayables();
    await section.findByText(LINE());
    await user.click(section.getByRole('button', { name: t('finance.balances.sort.date') }));
    await user.type(section.getByLabelText(t('finance.balances.from')), '2026-01-01');
    const line = lineOf(section)!;
    expect([...line.parentElement!.querySelectorAll('[data-row]')].at(-1)).toBe(line);
  });

  test('FF1-12: the English text', async () => {
    serve({ payableNoParty: 90_000 }, TWO_TYPES);
    const { section } = await openPayables();
    await section.findByText(LINE());
    await i18n.changeLanguage('en');
    onTestFinished(async () => {
      await i18n.changeLanguage('az');
    });
    expect(await section.findByText('No supplier')).toBeVisible();
  });
});

describe('FF1 the mock backend (OD-g-6)', () => {
  const cardAmount = (card: HTMLElement) =>
    Number(
      plain(card.textContent)
        .replace(t('finance.balances.payableExternal'), '')
        .replace(/[^\d,]/g, '')
        .replace(',', '.'),
    );
  const seed = (farmId: string, docNo: string, amount: number, partyId: string | null = null) => {
    db.financeEvents = [
      event({
        farmId,
        docNo,
        kind: 'CAPEX',
        categoryId: 'fc-f1-well-water',
        amount,
        payment: 'OWED',
        partyId,
        note: `Tara alışı (${docNo})`,
        assignedById: 'emp-f1-1',
      }),
      ...db.financeEvents,
    ];
  };

  test('B-8, B-9, FF1-10, FF1-11: a party-less credit purchase raises the card and makes the line; its party moves it', async () => {
    let view = await openPayables();
    await view.section.findByText('AgroKimya MMC');
    const before = cardAmount(view.card);
    expect(view.section.queryByText(LINE())).toBeNull();
    cleanup();

    seed('f1', 'TA-201', 900);
    view = await openPayables();
    expect(await view.section.findByText(LINE())).toBeVisible();
    expect(plain(lineOf(view.section)!.textContent)).toContain('9 ₼');
    expect(cardAmount(view.card)).toBeCloseTo(before + 9, 2);
    cleanup();

    // The record takes its supplier (BR-98 PATCH): the debt is that party's now, the total is the same.
    db.financeEvents = db.financeEvents.map((item) =>
      item.docNo === 'TA-201' ? { ...item, partyId: 'pty-s-01' } : item,
    );
    view = await openPayables();
    await view.section.findByText('AgroKimya MMC');
    expect(view.section.queryByText(LINE())).toBeNull();
    expect(cardAmount(view.card)).toBeCloseTo(before + 9, 2);
  });

  // Owner Q684 b (2026-12-06, OA2) replaced Q684 a (one line, the Σ): a line per orchard with its name.
  test('B-10, FF1-9: «Bütün bağlar» → a line per orchard', async () => {
    seed('f1', 'TA-202', 900);
    seed('f2', 'TA-203', 1_100);
    useFarmScopeStore.setState({ selection: 'all' });
    const { section } = await openPayables();
    const lines = await section.findAllByText(LINE());
    expect(lines).toHaveLength(2);
    expect(plain(lines[0]!.closest('[data-row]')!.textContent)).toContain('9 ₼');
  });
});
