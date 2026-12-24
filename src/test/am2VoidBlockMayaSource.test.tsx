// AM2 (docs/inventory/drafts/am2-void-block-maya-source.md): audit M-18, a void of money that came in whose cash is
// spent is blocked BEFORE the save (mock-only `GET …/void-check`, AN-379, BR-150; the backend rule
// `cash-balance.service.ts:29-57`: today short → OVERDRAFT, a past day short → HARD_CAP_RETRO); audit Y-8, «Tam qeydə
// bax» on every Maya line opens the line's source (EVENT record, MATERIAL work entry, FUEL Texnika › Yanacaq, TARA
// Materiallar › Tara, CARRY Q708 a: the Maya view of that season, `carrySeasonId` AN-380, BR-151).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useMayaSeasonViewStore } from '@/features/finance';
import { addDaysIso } from '@/features/field-work/format';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { kassaOf } from '@/mocks/handlers/finance';
import { ok } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const CASH = `${MODULE_PATHS.finance}?tab=cash`;
const FARM = 'Quba Bağı';
/** The text as the matcher sees the DOM: money's no-break spaces folded. */
const plain = (
  key:
    | 'finance.voidPayment.spent'
    | 'finance.voidPayment.spentOp'
    | 'finance.voidPayment.spentRetro'
    | 'finance.voidExpense.spent',
  vars: Record<string, string>,
) => (t as (name: string, options: object) => string)(key, vars).replace(/\s+/g, ' ');

const receipt = (seed: Partial<(typeof db.payments)[number]>) => ({
  id: `pay-${seed.docNo ?? ''}`,
  farmId: 'f1',
  docNo: 'ÖD-901',
  partyId: 'pty-c-02',
  partyKind: 'PARTY' as const,
  direction: 'IN' as const,
  amount: 30_000,
  businessDate: todayIso(),
  targets: [],
  assignedById: null,
  executedById: 'emp-f1-1',
  note: null,
  status: 'CONFIRMED' as const,
  voidReason: null,
  createdAt: new Date().toISOString(),
  ...seed,
});
/** Spends the f1 kassa down to `left` today with one paid-out receipt. */
const spendTo = (left: number, docNo = 'ÖD-990', businessDate = todayIso()) =>
  db.payments.push(
    receipt({ docNo, direction: 'OUT', amount: kassaOf('f1') - left, businessDate }),
  );

async function openVoid(path: string, name: string | RegExp) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(path);
  await view.user.click(await screen.findByRole('button', { name }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  const reason = dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') });
  const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
  return { ...view, dialog, reason, confirm };
}
const statusOf = (docNo: string) => db.payments.find((item) => item.docNo === docNo)?.status;

test('T1 B2-1 .. B2-3: a received payment whose cash is spent is blocked on open', async () => {
  db.payments.push(receipt({ docNo: 'ÖD-901' }));
  spendTo(-20_000);
  const cancels = recordRequests('POST', /\/payments\/[^/]+\/cancel$/);
  const { user, dialog, reason, confirm } = await openVoid(
    CASH,
    t('finance.voidPayment.button', { docNo: 'ÖD-901' }),
  );
  // On open, before any reason is typed (V1).
  expect(
    await dialog.findByText(
      plain('finance.voidPayment.spent', {
        farm: FARM,
        balance: formatMoney(-20_000),
        amount: formatMoney(30_000),
      }),
    ),
  ).toBeVisible();
  await user.type(reason, 'səhv yazılıb');
  expect(confirm).toBeDisabled();
  await user.click(confirm);
  expect(cancels).toEqual([]);
  expect(statusOf('ÖD-901')).toBe('CONFIRMED');
});

test('T1 B2-2: with the kassa above the amount the void turns on with a reason and saves', async () => {
  db.payments.push(receipt({ docNo: 'ÖD-901' }));
  const { user, dialog, reason, confirm } = await openVoid(
    CASH,
    t('finance.voidPayment.button', { docNo: 'ÖD-901' }),
  );
  await user.type(reason, 'səhv yazılıb');
  await waitFor(() => expect(confirm).toBeEnabled());
  expect(dialog.queryByText(/artıq xərclənib/)).toBeNull();
  await user.click(confirm);
  expect(await screen.findByText(t('finance.voidPayment.done', { docNo: 'ÖD-901' }))).toBeVisible();
  expect(statusOf('ÖD-901')).toBe('VOID');
});

test('T2 B2-4: a KS money in whose cash is spent uses the operation check', async () => {
  const base = db.cashOperations.find((item) => item.farmId === 'f1' && item.op === 'OPENING');
  if (!base) throw new Error('no f1 opening');
  db.cashOperations.push({
    ...structuredClone(base),
    id: 'ko-am2',
    docNo: 'KS-901',
    op: 'CASH_IN',
    amount: 30_000,
    counterparty: 'Sahib',
    businessDate: todayIso(),
    createdAt: new Date().toISOString(),
  });
  spendTo(-20_000);
  const { dialog, confirm } = await openVoid(
    CASH,
    t('finance.voidPayment.buttonOp', { docNo: 'KS-901' }),
  );
  expect(
    await dialog.findByText(
      plain('finance.voidPayment.spentOp', {
        farm: FARM,
        balance: formatMoney(-20_000),
        amount: formatMoney(30_000),
      }),
    ),
  ).toBeVisible();
  expect(confirm).toBeDisabled();
});

test('T2 B2-5: a sale paid in cash whose cash is spent uses the record check', async () => {
  spendTo(-50_000);
  const { dialog, confirm } = await openVoid(MODULE_PATHS.finance, /^GS-001 — ləğv et$/);
  expect(
    await dialog.findByText(
      plain('finance.voidExpense.spent', {
        farm: FARM,
        balance: formatMoney(-50_000),
        amount: formatMoney(96_000),
      }),
    ),
  ).toBeVisible();
  expect(confirm).toBeDisabled();
});

test('T2 B2-6: a past day that would close below zero answers the retro text', async () => {
  const today = todayIso();
  db.payments.push(receipt({ docNo: 'ÖD-901', businessDate: addDaysIso(today, -3) }));
  // Day −2 closes at 10 000 with the receipt; taking its 30 000 back leaves −20 000 there. Today is covered again.
  spendTo(10_000, 'ÖD-990', addDaysIso(today, -2));
  db.payments.push(
    receipt({ docNo: 'ÖD-902', amount: 100_000, businessDate: addDaysIso(today, -1) }),
  );
  const { dialog, confirm } = await openVoid(
    CASH,
    t('finance.voidPayment.button', { docNo: 'ÖD-901' }),
  );
  expect(
    await dialog.findByText(
      plain('finance.voidPayment.spentRetro', {
        farm: FARM,
        day: formatDate(addDaysIso(today, -2)),
        closing: formatMoney(-20_000),
      }),
    ),
  ).toBeVisible();
  expect(confirm).toBeDisabled();
});

test('T3 B2-7: «Ləğv et» stays off while the check loads; a failed check leaves the reason rule', async () => {
  db.payments.push(receipt({ docNo: 'ÖD-901' }));
  const release = holdRequests('get', '/v1/payments/:id/void-check');
  const first = await openVoid(CASH, t('finance.voidPayment.button', { docNo: 'ÖD-901' }));
  await first.user.type(first.reason, 'səhv yazılıb');
  expect(first.confirm).toBeDisabled();
  release();
  await waitFor(() => expect(first.confirm).toBeEnabled());
  cleanup();

  server.use(
    http.get(`${v1}/payments/:id/void-check`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  const second = await openVoid(CASH, t('finance.voidPayment.button', { docNo: 'ÖD-901' }));
  await second.user.type(second.reason, 'səhv yazılıb');
  await waitFor(() => expect(second.confirm).toBeEnabled());
});

test('T3 B2-8: a check that passed, then the save answers 409 OVERDRAFT: the block from the answer', async () => {
  db.payments.push(receipt({ docNo: 'ÖD-901' }));
  server.use(
    http.post(
      `${v1}/payments/:id/cancel`,
      () =>
        HttpResponse.json(
          {
            error: {
              code: 'OVERDRAFT',
              message: 'o',
              requestId: 'r',
              details: { farmId: 'f1', balance: -5_000, amount: 30_000 },
            },
          },
          { status: 409 },
        ),
      { once: true },
    ),
  );
  const { user, dialog, reason, confirm } = await openVoid(
    CASH,
    t('finance.voidPayment.button', { docNo: 'ÖD-901' }),
  );
  await user.type(reason, 'səhv yazılıb');
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(
    await dialog.findByText(
      plain('finance.voidPayment.spent', {
        farm: FARM,
        balance: formatMoney(-5_000),
        amount: formatMoney(30_000),
      }),
    ),
  ).toBeVisible();
  expect(confirm).toBeDisabled();
});

test('T3 B2-9: money going out is not checked', async () => {
  db.payments.push(receipt({ docNo: 'ÖD-901', direction: 'OUT' }));
  const checks = recordRequests('GET', /void-check/);
  const { user, reason, confirm } = await openVoid(
    CASH,
    t('finance.voidPayment.button', { docNo: 'ÖD-901' }),
  );
  await user.type(reason, 'səhv yazılıb');
  expect(confirm).toBeEnabled();
  expect(checks).toEqual([]);
});

// ---- Y-8: «Tam qeydə bax» opens the line's source (T4). ----

const share = (key: string, over: Record<string, unknown>) => ({
  source: 'EVENT',
  eventId: null,
  workEntryId: null,
  materialId: null,
  docNo: null,
  businessDate: '2026-09-01',
  categoryId: null,
  basis: 'PARCEL',
  overNorm: false,
  unpriced: false,
  amount: 1_000,
  itemAmount: 1_000,
  recordKey: key,
  recordAmount: 1_000,
  description: `AM2 ${key}`,
  descriptionEn: null,
  partyName: null,
  assignedByName: null,
  paidByName: null,
  farmId: 'f1',
  parcelId: 'f1k1',
  parcelName: null,
  varietyId: 'var-f1-golden',
  sharePercent: 100,
  crew: [],
  crewEn: [],
  materialText: null,
  carrySeasonId: null as string | null,
  ...over,
});

async function openLine(key: string, shares: ReturnType<typeof share>[]) {
  server.use(
    http.get(`${v1}/finance/maya/explain`, () =>
      HttpResponse.json({
        data: shares,
        meta: {
          page: 1,
          limit: 100,
          total: shares.length,
          totalCapped: false,
          sum: { recordCount: shares.length, noHarvestCost: 0 },
        },
      }),
    ),
    http.get(`${v1}/finance/maya/categories`, () => ok([])),
  );
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  await view.user.click(await screen.findByRole('button', { name: new RegExp(`AM2 ${key}`) }));
  const dialog = within(await screen.findByRole('dialog', { name: new RegExp(`AM2 ${key}$`) }));
  const full = dialog.getByRole('button', { name: t('finance.maya.explain.line.openFull') });
  return { ...view, full };
}
const at = (router: ReturnType<typeof renderApp>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`;

test('T4 B2-10, B2-11: an EVENT line opens the record detail', async () => {
  const record = db.financeEvents.find((item) => item.docNo === 'MS-002');
  if (!record) throw new Error('no MS-002');
  const { user, full } = await openLine('event', [
    share('event', { eventId: record.id, docNo: 'MS-002' }),
  ]);
  await user.click(full);
  expect(await screen.findByRole('dialog', { name: /^MS-002 · / })).toBeVisible();
});

test('T4 B2-11: a MATERIAL line opens its work entry; without the entry the button is off', async () => {
  const entry = db.workEntries.find((item) => item.id === 'we-2');
  if (!entry) throw new Error('no we-2');
  const { user, full } = await openLine('material', [
    share('material', { source: 'MATERIAL', workEntryId: 'we-2', docNo: entry.docNo }),
    share('orphan', { source: 'MATERIAL' }),
  ]);
  expect(full).toBeEnabled();
  await user.click(full);
  expect(
    await screen.findByRole('dialog', { name: new RegExp(entry.docNo.replace('-', '\\-')) }),
  ).toBeVisible();
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: /AM2 orphan/ }));
  const orphan = within(await screen.findByRole('dialog', { name: /AM2 orphan$/ }));
  expect(
    orphan.getByRole('button', { name: t('finance.maya.explain.line.openFull') }),
  ).toBeDisabled();
});

test('T4 B2-12: a FUEL line goes to Texnika › Yanacaq', async () => {
  const { user, full, router } = await openLine('fuel', [
    share('fuel', { source: 'FUEL', eventId: 'fm-1', docNo: 'YN-012' }),
  ]);
  await user.click(full);
  await waitFor(() => expect(at(router)).toBe(`${MODULE_PATHS.machinery}?tab=fuel`));
});

test('T4 B2-13: a TARA line goes to Materiallar › Tara', async () => {
  const { user, full, router } = await openLine('tara', [
    share('tara', { source: 'TARA', docNo: null }),
  ]);
  await user.click(full);
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.materials));
  // The page reads the asked tab once and clears it: what the reader gets is the open Tara tab.
  expect(await screen.findByRole('button', { name: 'Yeni tara qəbzi' })).toBeVisible();
});

test('T4 AM2-16 (Q708 a): a carry line opens the Maya view of the season it came from', async () => {
  const explains = recordRequests('GET', '/finance/maya/explain');
  const { user, full } = await openLine('carry', [
    share('carry', { source: 'CARRY_IN', carrySeasonId: 'sz-f1-alma-2025' }),
  ]);
  await user.click(full);
  const alma = db.seasons.find((item) => item.id === 'sz-f1-alma-2025');
  expect(useMayaSeasonViewStore.getState().views[`f1|${alma?.productId ?? ''}`]).toBe(
    'sz-f1-alma-2025',
  );
  await waitFor(() => expect(explains.at(-1)).toContain('seasonId=sz-f1-alma-2025'));
});
