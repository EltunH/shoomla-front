// FINAL-2026-12 «Frontend fixes before handoff», finance items FF-f-1 .. FF-f-4, FF-g-1 .. FF-g-6
// (docs/inventory/drafts/ff-frontend-fixes.md part 2).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { financeApi } from '@/features/finance/api/financeApi';
import { partyDuesSchema } from '@/features/finance/schemas';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');

/** The JSON bodies of every request of this method to a path ending so, from now to the end of the test. */
function bodiesOf(method: string, pathEnd: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && pathEnd.test(new URL(request.url).pathname))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return () => Promise.all(seen);
}
/** The JSON answers of every GET to a path ending so, from now to the end of the test. */
function answersOf(pathEnd: RegExp) {
  const seen: Promise<unknown>[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method === 'GET' && pathEnd.test(new URL(request.url).pathname))
      seen.push(response.clone().json());
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}

describe('FF-f-2 the Ziyan value write names its row by source and id', () => {
  test('a value on a tree loss: PUT …/write-offs/{id}/value sends `{value, source: TREE_LOSS}`', async () => {
    const bodies = bodiesOf('PUT', /\/v1\/finance\/write-offs\/[^/]+\/value$/);
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await screen.findByText(t('finance.writeOffs.note'));
    await screen.findAllByText('Quruma');
    const tree = screen
      .getAllByRole('button', { name: t('finance.writeOffs.addValue') })
      .find((button) => button.closest('div')?.textContent.includes('Quruma'));
    await user.click(tree as HTMLElement);
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.valueTitle') }),
    );
    await user.type(dialog.getByRole('textbox'), '45,5');
    await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.save') }));
    expect(await screen.findByText(t('finance.writeOffs.valueSaved'))).toBeVisible();
    expect(await bodies()).toEqual([{ farmId: 'f1', value: 4_550, source: 'TREE_LOSS' }]);
  });
});

describe('FF-f-4 «Bu gün» party dues are registry parties only (owner Q596 b)', () => {
  const due = (partyType: string) => ({
    payables: [
      {
        partyId: 'pty-s-01',
        partyName: 'Aqro MMC',
        partyType,
        farmId: 'f1',
        amount: 100,
        overdueDays: 0,
        openCount: 1,
        partyTotal: 100,
      },
    ],
    more: false,
  });
  test('CUSTOMER / SUPPLIER / LANDOWNER parse; WORKER / EMPLOYEE are not this read', () => {
    for (const type of ['CUSTOMER', 'SUPPLIER', 'LANDOWNER'])
      expect(partyDuesSchema.safeParse(due(type)).success).toBe(true);
    for (const type of ['WORKER', 'EMPLOYEE'])
      expect(partyDuesSchema.safeParse(due(type)).success).toBe(false);
  });
});

describe('FF-g-5 a lot remainder is a Ziyan row by hand', () => {
  test('closing LT-001 writes a `MANUAL` row (BE storage-lot.service.ts:272): listed by its text with its time and the × (gate G-1)', async () => {
    const journals = answersOf(/\/v1\/finance\/damage-journal$/);
    const cancels = bodiesOf('POST', /\/v1\/finance\/damage-entries\/[^/]+\/cancel$/);
    signInAs('sahib@shoomla.az');
    const lots = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
    await lots.user.click(
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = within(await screen.findByRole('dialog', { name: /^LT-001 · / }));
    await lots.user.click(await card.findByRole('button', { name: t('finance.lots.close') }));
    const ask = within(await screen.findByRole('dialog', { name: t('finance.lots.closeTitle') }));
    await lots.user.click(ask.getByRole('button', { name: t('finance.lots.close') }));
    expect(
      await screen.findByText(t('finance.lots.closedLeft', { docNo: 'LT-001' })),
    ).toBeVisible();
    cleanup();

    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    const object = await screen.findByText(/^Lot qalığı — LT-001 /);
    expect(object).toBeVisible();
    const rows = (await journals.at(-1)) as { data: { source: string; reason: string | null }[] };
    expect(
      rows.data.filter((row) => row.reason === 'Lot yekunlaşdı — satılmamış qalıq'),
    ).toMatchObject([{ source: 'MANUAL' }]);
    // P:12448 `when`, P:13734 `timeStr`: the row's «HH:MM» under its date.
    const row = within(object.parentElement?.parentElement as HTMLElement);
    expect(row.getByText(/^\d{2}:\d{2}$/)).toBeVisible();
    // P:13730-13733 `isTree:false`, P:13760 `canDel`, P:2045-2046: the × and the cancel any record by hand takes.
    await user.click(
      row.getByRole('button', {
        name: t('finance.writeOffs.deleteOf', { object: object.textContent }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffs.deleteTitle') }),
    );
    await user.type(
      dialog.getByRole('textbox', { name: t('finance.writeOffs.cancelReason') }),
      'səhv bağlanıb',
    );
    await user.click(dialog.getByRole('button', { name: t('finance.writeOffs.delete') }));
    expect(await screen.findByText(t('finance.writeOffs.deleted'))).toBeVisible();
    expect(await cancels()).toEqual([{ farmId: 'f1', reason: 'səhv bağlanıb' }]);
    await waitFor(() => expect(screen.queryByText(/^Lot qalığı — LT-001 /)).toBeNull());
  });

  // Gate G-7: the × took the row out (P:13888), so the reopen finds no auto row (P:12461-12464 `zyGone` false).
  test('a reopen after the remainder row was cancelled says only «yenidən açıldı» (gate G-7)', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
    await user.click(
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = within(await screen.findByRole('dialog', { name: /^LT-001 · / }));
    await user.click(await card.findByRole('button', { name: t('finance.lots.close') }));
    const ask = within(await screen.findByRole('dialog', { name: t('finance.lots.closeTitle') }));
    await user.click(ask.getByRole('button', { name: t('finance.lots.close') }));
    expect(
      await screen.findByText(t('finance.lots.closedLeft', { docNo: 'LT-001' })),
    ).toBeVisible();
    const row = db.writeOffs.find((item) => item.lotId === 'lot-001')!;
    await financeApi.cancelWriteOff(row.id, { farmId: 'f1', reason: 'səhv bağlanıb' });

    await user.click(await card.findByRole('button', { name: t('finance.lots.reopen') }));
    const reopen = within(
      await screen.findByRole('dialog', { name: t('finance.lots.reopenTitle') }),
    );
    await user.type(reopen.getByLabelText(/^Səbəb/), 'gec faktura');
    await user.click(reopen.getByRole('button', { name: t('finance.lots.reopenConfirm') }));
    expect(
      await screen.findByText(t('finance.lots.reopenedPlain', { docNo: 'LT-001' })),
    ).toBeVisible();
    expect(screen.queryByText(t('finance.lots.reopened', { docNo: 'LT-001' }))).toBeNull();
  });
});

describe('FF-f-1 the Maya overview needs only the keys the screen reads', () => {
  test('an overview with the read keys only parses: its «unallocated» note shows', async () => {
    server.use(
      http.get(`${v1}/finance/maya/overview`, () =>
        HttpResponse.json({
          data: {
            attention: { denominator: null, young: null, noHarvest: null },
            unpriced: null,
            fruits: [
              {
                key: 'f1|prd-f1-alma',
                salePrice: null,
                marginE4: null,
                varieties: [{ id: 'var-x', salePrice: null, marginE4: null }],
              },
            ],
            parcels: [
              {
                parcelId: 'f1k1',
                name: 'Kvartal 1',
                harvestGram: 0,
                cost: 0,
                costMinE4: null,
                costMaxE4: null,
                unassignedHarvestGram: 0,
              },
            ],
            fruitsMore: false,
            parcelsMore: false,
            unallocated: [{ farmName: 'Quba Bağı', amount: 432_100 }],
          },
        }),
      ),
    );
    signInAs('sahib@shoomla.az');
    renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
    await screen.findByText(t('finance.maya.title'));
    expect(
      await screen.findByText(
        plain(t('finance.maya.unallocated', { farm: 'Quba Bağı', amount: formatMoney(432_100) })),
        { normalizer: plain },
      ),
    ).toBeVisible();
  });
});
