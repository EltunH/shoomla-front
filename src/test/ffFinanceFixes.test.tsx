// FINAL-2026-12 «Frontend fixes before handoff», finance items FF-f-1 .. FF-f-4, FF-g-1 .. FF-g-6
// (docs/inventory/drafts/ff-frontend-fixes.md part 2).
import { screen } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');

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
