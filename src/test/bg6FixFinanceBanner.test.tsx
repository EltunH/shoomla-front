// Gate BG6 G-19 (bw7-all-farms-finance.md A-26): Maliyyə shows the view-only role banner to a role that writes nothing
// there, as every other module (P:285-286 markup, P:16791 `roBannerHas: !_cwCur && !isExportView && view !== dashboard`).
// A role with any finance write (Sahib, Mühasib; the Menecer's wage payments, AC-7) sees none.
import { screen } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { FinanceTab } from '@/features/finance/tabs';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 20_000 });
const t = i18n.t.bind(i18n);
const BANNER = 'common.readOnlyRole';

function open(email: string, selection: string, tab: FinanceTab = 'income') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(tab === 'income' ? MODULE_PATHS.finance : `${MODULE_PATHS.finance}?tab=${tab}`);
}
const findExport = () => screen.findByRole('button', { name: t('finance.export') });

describe('G-19 view-only banner on Maliyyə', () => {
  test.each<FinanceTab>(['income', 'opex', 'cash', 'cost-price', 'capex', 'write-offs'])(
    'baxis@ on Quba «%s»: the banner',
    async (tab) => {
      open('baxis@shoomla.az', 'f1', tab);
      await findExport();
      expect(screen.getByText(t(BANNER))).toBeVisible();
    },
  );

  test('sezonbaxis@ on Sezon Bağı: the banner', async () => {
    open('sezonbaxis@shoomla.az', 'f4');
    await findExport();
    expect(screen.getByText(t(BANNER))).toBeVisible();
  });

  test('baxis@ under «Bütün bağlar»: the banner, not the writers notice (A-20)', async () => {
    open('baxis@shoomla.az', ALL_FARMS);
    await findExport();
    expect(screen.getByText(t(BANNER))).toBeVisible();
    expect(screen.queryByText(t('finance.allFarmsNotice'))).toBeNull();
  });

  test.each(['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az'])(
    '%s on Quba: no banner (a finance writer)',
    async (email) => {
      open(email, 'f1');
      await findExport();
      expect(screen.queryByText(t(BANNER))).toBeNull();
    },
  );

  test('sahib@ under «Bütün bağlar»: the writers notice, no banner', async () => {
    open('sahib@shoomla.az', ALL_FARMS);
    await findExport();
    expect(screen.getByText(t('finance.allFarmsNotice'))).toBeVisible();
    expect(screen.queryByText(t(BANNER))).toBeNull();
  });
});
