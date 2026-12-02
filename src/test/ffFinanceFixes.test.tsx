// FINAL-2026-12 «Frontend fixes before handoff», finance items FF-f-1 .. FF-f-4, FF-g-1 .. FF-g-6
// (docs/inventory/drafts/ff-frontend-fixes.md part 2).
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { partyDuesSchema } from '@/features/finance/schemas';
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
    expect(await bodies()).toEqual([{ value: 4_550, source: 'TREE_LOSS' }]);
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
  });
  test('CUSTOMER / SUPPLIER / LANDOWNER parse; WORKER / EMPLOYEE are not this read', () => {
    for (const type of ['CUSTOMER', 'SUPPLIER', 'LANDOWNER'])
      expect(partyDuesSchema.safeParse(due(type)).success).toBe(true);
    for (const type of ['WORKER', 'EMPLOYEE'])
      expect(partyDuesSchema.safeParse(due(type)).success).toBe(false);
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
