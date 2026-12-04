import { screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { wordsOf } from '@/features/alerts/alertText';
import type { Alert } from '@/features/alerts/schemas';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useStockViewStore } from '@/features/materials/store/useStockViewStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Slice BF2d (docs/inventory/drafts/bf2d-alerts-stock-machinery.md): the «Anbar» and «Texnika» kinds worded from the row
// (map §3.1 A22, A23, A28-A33, `fuel_recount_due`) and their clicks; the min-stock alert owns gate BG5 G-6 (the backend's
// `stock_below_min`, no frontend rule over the stock row). The agronomy kinds wait for the module (Q634 a).

const plain = (text: string) => text.replace(/ /g, ' ');
const KEYS = [
  'partyId',
  'workEntryId',
  'saleId',
  'docNo',
  'businessDate',
  'dueDate',
  'salaryMonth',
  'overdueDays',
  'amountOpen',
  'seasonId',
  'varietyId',
  'balanceGram',
  'parcelId',
  'safeOn',
  'employeeIds',
  'leaseEnd',
  'remainingDays',
  'rowsUnplanted',
  'materialId',
  'inStockMilli',
  'minMilli',
  'machineId',
  'counterMilli',
  'targetMilli',
  'inspectionDays',
  'tankId',
  'leftMilli',
  'expectedMilli',
  'countedMilli',
  'litresMilli',
  'hoursMilli',
  'normMilli',
  'count',
  'userId',
  'lockDateOld',
  'lockDateNew',
  'noticeAt',
  'planId',
];
const row = (code: string, fields: Partial<Alert> = {}): Alert =>
  ({
    code,
    category: 'MACHINERY',
    severity: 'AMBER',
    farmId: 'f1',
    ...Object.fromEntries(KEYS.map((key) => [key, null])),
    ...fields,
  }) as Alert;
const words = (alert: Alert) => {
  const { title, sub } = wordsOf(alert, {
    t: i18n.t.bind(i18n),
    farmName: 'Quba Bağı',
    showFarm: false,
    parcel: '—',
  });
  return { title: plain(title), sub: plain(sub) };
};

describe('BF2d words (wordsOf)', () => {
  test('D-1 / B-1: min stock «{material} — …» / «{farm}: qalıq {cur} {unit} < min {min} — alış planla» (P:14712)', () => {
    expect(
      words(
        row('stock_below_min', {
          category: 'STOCK',
          materialName: 'salam',
          unitName: 'litr',
          inStockMilli: 2_000,
          minMilli: 50_000,
        }),
      ),
    ).toEqual({
      title: 'salam — anbar qalığı minimumdan aşağı',
      sub: 'Quba Bağı: qalıq 2 litr < min 50 — alış planla',
    });
  });

  test('D-2 / B-5: tara held too long (P:14750, BR-95)', () => {
    expect(
      words(
        row('tara_out_long', {
          category: 'STOCK',
          partyName: 'Bakı Marketləri ASC',
          ageDays: 111,
          names: ['20 Plastik yeşik', '5 Taxta qutu'],
        }),
      ),
    ).toEqual({
      title: 'Bakı Marketləri ASC — tara 111 gündür kənarda',
      sub: '20 Plastik yeşik, 5 Taxta qutu — qaytarma və ya «onlarda qaldı» qəbzi yazın',
    });
  });

  test('D-3 / D-4 / B-7: service due; inspection past (red) or near (P:11106, P:14736-14738)', () => {
    expect(
      words(
        row('machine_service_due', {
          machineName: 'Belarus MTZ-82',
          counterMilli: 1_250_000,
          targetMilli: 1_200_000,
        }),
      ),
    ).toEqual({
      title: 'Belarus MTZ-82 — BAXIM VAXTIDIR',
      sub: 'BAXIM VAXTIDIR — hədəf 1 200 h, cari 1 250 h',
    });
    expect(
      words(
        row('machine_inspection_due', {
          severity: 'RED',
          machineName: 'Çiləyici',
          inspectionDays: -12,
          dueDate: '2026-11-20',
        }),
      ),
    ).toEqual({
      title: 'Çiləyici — müayinə/sığorta VAXTI KEÇİB',
      sub: '20.11.2026 — 12 gün əvvəl bitib',
    });
    expect(
      words(
        row('machine_inspection_due', {
          machineName: 'Çiləyici',
          inspectionDays: 10,
          dueDate: '2026-12-12',
        }),
      ),
    ).toEqual({
      title: 'Çiləyici — müayinə/sığorta vaxtı yaxınlaşır',
      sub: '12.12.2026 — 10 gün qalıb',
    });
  });

  test('D-5 .. D-9 / B-8 .. B-10: fuel low, the short-count streak, the count difference with and without money, the norm, the recount', () => {
    const tank = { tankName: 'Əsas çən' };
    expect(words(row('fuel_tank_low', { ...tank, leftMilli: 40_000, minMilli: 100_000 }))).toEqual({
      title: 'Əsas çən — yanacaq minimum həddən aşağıdır',
      sub: 'qalıq 40 L · hədd 100 L — alış planlaşdırın',
    });
    expect(words(row('fuel_count_shortage_streak', { ...tank, severity: 'RED' }))).toEqual({
      title: 'Əsas çən — 2+ ardıcıl sayım ƏSKİK çıxır',
      sub: 'itki/oğurluq/kalibr araşdırın — təkrarlanan əskik ciddi siqnaldır',
    });
    const variance = { ...tank, diffMilli: -10_000, pctE1: 54, tolPct: 2, docNo: 'YN-005' };
    expect(words(row('fuel_count_variance', { ...variance, lossAmount: 1_300 }))).toEqual({
      title: 'Əsas çən — sayım fərqi −10 L (5,4%)',
      sub: 'tolerans 2% · itki dəyəri 13 ₼ — YN-005',
    });
    // Without money read the backend leaves the loss out (Q611 a): the part goes (P:14731).
    expect(words(row('fuel_count_variance', variance)).sub).toBe('tolerans 2% — YN-005');
    expect(
      words(
        row('fuel_norm_exceeded', {
          machineName: 'Belarus MTZ-82',
          lphMilli: 9_800,
          normMilli: 7_500,
        }),
      ),
    ).toEqual({
      title: 'Belarus MTZ-82 — yanacaq sərfi normadan yuxarı',
      sub: '9,8 L/m-saat · norma 7,5 L/m-saat (iş qeydinə bağlı verilmələr)',
    });
    expect(words(row('fuel_recount_due', tank))).toEqual({
      title: 'Əsas çən — yenidən sayılmalıdır',
      sub: 'sayımın saydığı alış ləğv olunub — yeni sayım yazın',
    });
  });
});

describe('BF2d feed and clicks', () => {
  function open(email = 'sahib@shoomla.az', selection = 'f1') {
    useFarmScopeStore.setState({ selection });
    signInAs(email);
    return renderApp(MODULE_PATHS.alerts);
  }
  async function stockCodes(farmId: string) {
    const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
    const response = await fetch(
      `${env.apiBaseUrl}/v1/alerts?farmId=${farmId}&category=STOCK&limit=100`,
      {
        headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
      },
    );
    return ((await response.json()) as { data: { code: string; materialId: string | null }[] })
      .data;
  }

  test('B-3 (owner 07-09): a material below its minimum is a signal only where the farm holds a batch of it; a purchase clears it', async () => {
    const before = (await stockCodes('f2')).filter((item) => item.code === 'stock_below_min');
    expect(before.map((item) => item.materialId)).toContain('mat-f2-topaz');
    // Stock back above the minimum: the signal goes by itself (derived on read).
    for (const batch of db.stockBatches.filter((item) => item.materialId === 'mat-f2-topaz')) {
      batch.inStockMilli += 10_000;
    }
    expect((await stockCodes('f2')).some((item) => item.materialId === 'mat-f2-topaz')).toBe(false);
  });

  test('B-2: the min-stock row opens Anbar on «Anbarda» with the material open', async () => {
    // Şamaxı holds a batch of «Topaz 100 EC» below its minimum (the mock's `belowMinimum` row).
    const { user, router } = open('sahib@shoomla.az', 'f2');
    await user.click(await screen.findByRole('button', { name: /^Anbar · \d+$/ }));
    await user.click(await screen.findByRole('button', { name: /anbar qalığı minimumdan aşağı/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.materials));
    await waitFor(() => expect(useStockViewStore.getState().stateFilter).toBe('IN_STOCK'));
    expect(useStockViewStore.getState().tab).toBe('stock');
  });

  test('B-6: the tara row opens Materiallar › Tara', async () => {
    useStockViewStore.getState().set({ tab: 'stock' });
    const { user, router } = open();
    await user.click(await screen.findByRole('button', { name: /^Anbar · \d+$/ }));
    // The parties the tara balances flag (BF gate G-19: derived, two on f1).
    await user.click(
      (await screen.findAllByRole('button', { name: /tara \d+ gündür kənarda/ }))[0]!,
    );
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.materials));
    await waitFor(() => expect(useStockViewStore.getState().tab).toBe('tara'));
  });

  test('B-11: a Texnika row opens the Texnika page', async () => {
    // AM5: the streak derives from «Sezon çəni»'s two short counts (the fuel mock's seed), no longer a fixed f1 row.
    const { user, router } = open('sezon@shoomla.az', 'f4');
    await user.click(await screen.findByRole('button', { name: /^Texnika · \d+$/ }));
    await user.click(await screen.findByRole('button', { name: /2\+ ardıcıl sayım ƏSKİK çıxır/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.machinery));
  });
});
