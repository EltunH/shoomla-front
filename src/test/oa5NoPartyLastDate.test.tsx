// Group OA, slice OA5 (docs/inventory/drafts/oa5-noparty-last-date.md, behaviour O5-1 .. O5-5): a follow-up of OA2
// (owner Q684 b). Each `payableNoPartyByFarm` item of `/balances/summary` carries `lastDate` (BR-158: the newest
// businessDate of that orchard's open party-less OWED records; the prototype's per-row `lastIso`, P:8325). The app
// prints it on the «Bütün bağlar» line as the party rows print theirs; the mock (MSW) is that backend.
import { screen, within, type BoundFunctions, type queries } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
const LINE = () => t('finance.balances.noParty');
const sub = (date: string) => plain(t('finance.balances.lastMovement', { date }));

function serve(extra: Record<string, unknown>) {
  server.use(
    http.get(`${v1}/balances/summary`, () =>
      HttpResponse.json({
        data: {
          today: { payable: 0, receivable: 0, payableCount: 0, receivableCount: 0 },
          receivableExternal: 0,
          payableExternal: 200_000,
          receivableInterFarm: 0,
          payableInterFarm: 0,
          receivableAging: [],
          ...extra,
        },
      }),
    ),
    http.get(`${v1}/balances`, () =>
      HttpResponse.json({
        data: [],
        meta: { requestId: 'r', page: 1, limit: 100, total: 0, totalCapped: false },
      }),
    ),
  );
}

async function openPayables(selection = 'all') {
  useFarmScopeStore.setState({ selection });
  signInAs(SAHIB);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  const title = t('finance.balances.payableExternal');
  await view.user.click(
    await screen.findByRole('button', { name: (name) => name.startsWith(title) }),
  );
  const heading = await screen.findByRole('heading', {
    name: (name) => name.startsWith(t('finance.balances.payableTitle')),
  });
  return within(heading.closest('section')!);
}
const linesOf = async (section: BoundFunctions<typeof queries>) =>
  (await section.findAllByText(LINE())).map((name) =>
    plain(name.closest<HTMLElement>('[data-row]')!.textContent),
  );

describe('OA5 BR-158 `lastDate` on the per-orchard «Təchizatçısız» lines', () => {
  test('O5-1: `lastDate` sent → «{orchard} · son hərəkət {date}» in the party rows’ date format', async () => {
    serve({
      payableNoParty: 200_000,
      payableNoPartyByFarm: [
        { farmId: 'f1', amount: 90_000, lastDate: '2026-11-20' },
        { farmId: 'f2', amount: 110_000, lastDate: '2026-11-05' },
      ],
    });
    const lines = await linesOf(await openPayables());
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(`Quba Bağı · ${sub(formatDate('2026-11-20'))}`);
    expect(lines[1]).toContain(`Şamaxı Bağı · ${sub(formatDate('2026-11-05'))}`);
  });

  test('O5-2: `lastDate: null` → «son hərəkət —», no error', async () => {
    serve({
      payableNoParty: 90_000,
      payableNoPartyByFarm: [{ farmId: 'f1', amount: 90_000, lastDate: null }],
    });
    const lines = await linesOf(await openPayables());
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(`Quba Bağı · ${sub('—')}`);
  });

  test('O5-3: no `lastDate` key → «son hərəkət —» (OA2 view)', async () => {
    serve({ payableNoParty: 90_000, payableNoPartyByFarm: [{ farmId: 'f1', amount: 90_000 }] });
    const lines = await linesOf(await openPayables());
    expect(lines[0]).toContain(`Quba Bağı · ${sub('—')}`);
  });

  test('O5-4: one orchard picked → one Σ line, «son hərəkət —», no orchard name (unchanged)', async () => {
    serve({
      payableNoParty: 90_000,
      payableNoPartyByFarm: [{ farmId: 'f1', amount: 90_000, lastDate: '2026-11-20' }],
    });
    const lines = await linesOf(await openPayables('f1'));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(sub('—'));
    expect(lines[0]).not.toContain('Quba Bağı');
  });

  test('O5-6 (gate G-2): an orchard line whose farm is not among the user’s orchards names it «—»', async () => {
    serve({
      payableNoParty: 90_000,
      payableNoPartyByFarm: [{ farmId: 'f-unknown', amount: 90_000, lastDate: '2026-11-20' }],
    });
    const lines = await linesOf(await openPayables());
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(`— · ${sub(formatDate('2026-11-20'))}`);
  });

  test('O5-5: the mock sends the newest businessDate of each orchard’s open party-less OWED records', async () => {
    const add = (farmId: string, docNo: string, businessDate: string, payment: 'OWED' | 'PAID') => {
      db.financeEvents = [
        event({
          farmId,
          docNo,
          kind: 'CAPEX',
          categoryId: 'fc-f1-well-water',
          amount: 500,
          payment,
          partyId: null,
          businessDate,
          note: `Tara alışı (${docNo})`,
          assignedById: 'emp-f1-1',
        }),
        ...db.financeEvents,
      ];
    };
    add('f1', 'TA-501', '2026-11-10', 'OWED');
    add('f1', 'TA-502', '2026-11-20', 'OWED');
    add('f1', 'TA-503', '2026-11-28', 'PAID');
    add('f2', 'TA-504', '2026-11-05', 'OWED');
    const user = USERS.find((item) => item.email === SAHIB)!;
    const response = await fetch(`${v1}/balances/summary?farmId=all`, {
      headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
    });
    const { data } = (await response.json()) as {
      data: { payableNoPartyByFarm: { farmId: string; amount: number; lastDate?: string }[] };
    };
    expect(data.payableNoPartyByFarm).toEqual([
      { farmId: 'f1', amount: 1_000, lastDate: '2026-11-20' },
      { farmId: 'f2', amount: 500, lastDate: '2026-11-05' },
    ]);
  });
});
