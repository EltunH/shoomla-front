import { screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { alertTarget } from '@/features/alerts/alertRoutes';
import { wordsOf } from '@/features/alerts/alertText';
import type { Alert } from '@/features/alerts/schemas';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Slice BF2b (docs/inventory/drafts/bf2b-alerts-finance.md): the «Maliyyə» alert kinds worded from the row (map
// `Alerts Logic.md` §3.1 A1-A10, A13, A24-A27) and their clicks. Every figure is the backend's (AN-326, AN-327); the app
// only formats it.

const plain = (text: string) => text.replace(/ /g, ' ');
const NULLS = Object.fromEntries(
  [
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
  ].map((key) => [key, null]),
);
const row = (code: string, fields: Partial<Alert> = {}): Alert =>
  ({ code, category: 'FINANCE', severity: 'AMBER', farmId: 'f1', ...NULLS, ...fields }) as Alert;
const words = (alert: Alert, showFarm = false) => {
  const { title, sub } = wordsOf(alert, {
    t: i18n.t.bind(i18n),
    farmName: 'Quba Bağı',
    showFarm,
    parcel: '—',
  });
  return { title: plain(title), sub: plain(sub) };
};

describe('BF2b words (wordsOf)', () => {
  test('F-1 A1: the delegate who moved the lock, the old and new date, when', () => {
    const { title, sub } = words(
      row('period_lock_changed', {
        userName: 'Aysel Məmmədova',
        lockDateOld: '2026-09-30',
        lockDateNew: '2026-10-31',
        noticeAt: '2026-12-01T09:30:00.000Z',
      }),
    );
    expect(title).toBe('Aysel Məmmədova dövr kilidini dəyişdi');
    expect(sub).toMatch(
      /^30\.09\.2026 → 31\.10\.2026 · 01\.12\.2026 \d\d:\d\d — Maliyyədəki kilid çipində «Gördüm»$/,
    );
    expect(words(row('period_lock_changed', { lockDateNew: '2026-10-31' })).sub).toMatch(
      /^— → 31\.10\.2026 · — — /,
    );
  });

  test('F-2 A2 / B-1 .. B-3, B-5: the salary month, late / today / ahead / no pay day; the farm under «Bütün bağlar»', () => {
    const base = { salaryMonth: '2026-10', count: 3, amountOpen: 190_000, dueDate: '2026-11-01' };
    const late = words(row('salary_pending', { ...base, overdueDays: 31, severity: 'RED' }));
    expect(late.title).toBe('Oktyabr 2026 maaşları hazırdır — təsdiq gözləyir · 3 işçi · 1 900 ₼');
    expect(late.sub).toBe('ödəniş günü 01.11.2026 · gecikib 31 gün — klik: yoxla və təsdiqlə');
    expect(words(row('salary_pending', { ...base, overdueDays: 0 })).sub).toBe(
      'ödəniş günü 01.11.2026 · BU GÜN — klik: yoxla və təsdiqlə',
    );
    expect(words(row('salary_pending', { ...base, overdueDays: null })).sub).toBe(
      'ödəniş günü 01.11.2026 — klik: yoxla və təsdiqlə',
    );
    expect(words(row('salary_pending', { ...base, dueDate: null })).sub).toBe(
      'ödəniş günü yazılmayıb — klik: yoxla və təsdiqlə',
    );
    expect(words(row('salary_pending', base), true).title).toBe(
      'Oktyabr 2026 maaşları hazırdır — təsdiq gözləyir · 3 işçi · 1 900 ₼ · Quba Bağı',
    );
  });

  test('F-3 / F-4 / F-5: start month, pay days, today’s wage pay day (first three names and «+n»)', () => {
    expect(words(row('salary_start_missing'))).toEqual({
      title: 'Maaş uçotunun başlanğıc ayı yazılmayıb — maaşlar avtomatik hazırlanmır',
      sub: 'Quba Bağı — Reyestr → Tənzimləmələr → Əmək & Ödəniş (yalnız Sahib, bir dəfə)',
    });
    expect(
      words(row('payday_missing', { count: 2, names: ['Aydın Quliyev', 'Səbinə Əliyeva'] })),
    ).toEqual({
      title: '2 aylıq işçinin ödəniş günü yazılmayıb — maaş gecikməsi izlənmir',
      sub: 'Aydın Quliyev, Səbinə Əliyeva — Reyestr → İşçilər → işçini redaktə et',
    });
    expect(
      words(
        row('wage_payday_today', { count: 4, amountOpen: 45_000, names: ['A', 'B', 'C', 'D'] }),
      ),
    ).toEqual({
      title: 'BU GÜN işçi ödəniş günüdür (A, B, C +1)',
      sub: 'bu gün ödəniləcək: 450 ₼ · 4 kateqoriya/briqada — qrafik: Reyestr → Günəmuzd kateqoriyaları (qrafiksiz kateqoriya — Tənzimləmələr)',
    });
  });

  test('F-6 .. F-9 / B-6, B-8: debts late and due today; the balance branch when the open nisyə is 0', () => {
    const party = { partyName: 'Bəxtiyar Vahabzadə' };
    expect(
      words(row('debt_overdue_out', { ...party, overdueDays: 92, amountOpen: 120_000 })),
    ).toEqual({
      title: 'Bəxtiyar Vahabzadə — ödəniş gecikib 92 gün',
      sub: 'verəcək: 1 200 ₼ — sətirdən «Ödə» ilə bağla',
    });
    expect(
      words(row('debt_overdue_in', { ...party, overdueDays: 12, amountOpen: 820_000 })),
    ).toEqual({
      title: 'Bəxtiyar Vahabzadə — nisyə gecikib 12 gün',
      sub: 'alacaq: 8 200 ₼ — «Ödəniş al» ilə bağla',
    });
    expect(
      words(row('debt_due_today_out', { ...party, overdueDays: 0, amountOpen: 45_000 })),
    ).toEqual({
      title: 'Bəxtiyar Vahabzadə — BU GÜN ödəniş günüdür (verəcək)',
      sub: 'verəcək: 450 ₼ — sətirdən «Ödə» ilə bağla',
    });
    expect(words(row('debt_due_today_in', { ...party, amountOpen: 30_000 })).sub).toBe(
      'alacaq: 300 ₼ — müştəriyə xatırlat / «Ödəniş al»',
    );
    // FF-h-1 (group FF, ff1-kassa-noparty-alert-sign.md B-11 .. B-15): `balance` in the wire sign (AN-327), negative
    // for a party that owes the farm; the balance branch prints its absolute value (P:14670).
    expect(
      words(row('debt_due_today_in', { ...party, amountOpen: 0, balance: -1_240_000 })),
    ).toEqual({
      title: 'Bəxtiyar Vahabzadə — BU GÜN ödəniş günüdür (alacaq — nisyə)',
      sub: 'qalıq borc: 12 400 ₼ (balans) — müştəriyə xatırlat / «Ödəniş al»',
    });
    expect(words(row('debt_due_today_in', { ...party, balance: -50 })).sub).toBe(
      'qalıq borc: 0,50 ₼ (balans) — müştəriyə xatırlat / «Ödəniş al»',
    );
    expect(
      words(row('debt_due_today_in', { ...party, amountOpen: 0, balance: 1_240_000 })).sub,
    ).toBe('alacaq: 0 ₼ — müştəriyə xatırlat / «Ödəniş al»');
    expect(
      words(row('debt_due_today_in', { ...party, amountOpen: 30_000, balance: -1_240_000 })).sub,
    ).toBe('alacaq: 300 ₼ — müştəriyə xatırlat / «Ödəniş al»');
    expect(words(row('debt_due_today_in', { ...party, amountOpen: 0, balance: null })).sub).toBe(
      'alacaq: 0 ₼ — müştəriyə xatırlat / «Ödəniş al»',
    );
    // A missing name or amount is «—» (AN-326, AN-327), never a guess.
    expect(words(row('debt_overdue_out', { overdueDays: 3 }))).toEqual({
      title: '— — ödəniş gecikib 3 gün',
      sub: 'verəcək: — — sətirdən «Ödə» ilə bağla',
    });
  });

  test('F-10: the unpriced uses, the first three and «…», cut at 160 characters (P:12161, P:14671)', () => {
    const { title, sub } = words(
      row('maya_incomplete', {
        count: 4,
        names: ['Karbamid', 'Bordo qarışığı', 'Topaz 100 EC', 'Mis kuporosu'],
      }),
    );
    expect(title).toBe('Maya NATAMAMDIR — qiymətsiz sərf var');
    const full =
      'Sezonda 4 material sərfinin mənbəyində alış qiyməti yoxdur — maya NATAMAMDIR: Karbamid · Bordo qarışığı · Topaz 100 EC …. Həll: Materiallar & Anbar → «Toplu qiymət ver» (retro, pul hərəkətsiz).';
    expect(sub).toBe(full.slice(0, 160));
  });

  test('F-11 / B-14: sales over the harvest by variety', () => {
    expect(
      words(
        row('sales_exceed_harvest', {
          varietyName: 'Golden',
          harvestedGram: 5_000,
          soldGram: 1_516_000,
          balanceGram: -1_511_000,
        }),
      ),
    ).toEqual({
      title: 'Quba Bağı · Golden — satış yığımı üstələyir',
      sub: 'yığılıb 5 kq · satılıb 1 516 kq · fərq −1 511 kq — yığım faktını və ya satış qeydini yoxla',
    });
  });

  test('F-12 / B-10, B-11: one shipment row, or one row for more than three', () => {
    expect(
      words(
        row('shipment_open_long', {
          docNo: 'GS-001',
          count: 1,
          ageDays: 40,
          thresholdDays: 14,
          partyName: 'Bakı Marketləri ASC',
          productName: 'Alma',
        }),
      ),
    ).toEqual({
      title: 'GS-001 — 40 gündür açıqdır (hədd 14 gün)',
      sub: 'Bakı Marketləri ASC · Alma · sonlandırılmayıb',
    });
    expect(words(row('shipment_open_long', { count: 15, ageDays: 64 }))).toEqual({
      title: '15 göndərmə xatırlatma həddini keçib',
      sub: 'ən köhnəsi 64 gün · sonlandırın və ya həddi dəyişin',
    });
  });

  test('F-13 .. F-15: storage lots (BR-94)', () => {
    expect(
      words(
        row('lot_open_long', {
          docNo: 'LT-002',
          ageDays: 75,
          thresholdDays: 60,
          productName: 'Alma',
          leftGram: 1_200_000,
          place: 'Soyuducu 1',
        }),
      ),
    ).toEqual({
      title: 'LT-002 — 75 gündür açıqdır (hədd 60 gün)',
      sub: 'Alma · qalıq 1 200 kq · Soyuducu 1 — sat və ya yekunlaşdır',
    });
    expect(words(row('lot_maya_incomplete', { docNo: 'LT-001', amountOpen: 35_000 }))).toEqual({
      title: 'LT-001 — lot mayası NATAMAMDIR',
      sub: 'lota 350 ₼ xərc bağlanıb, amma istehsal mayası (yığım faktı / sezon xərci) hələ yoxdur — ₼/kq hesablanmır',
    });
    expect(words(row('lot_ready_to_close', { docNo: 'LT-003', productName: 'Alma' }))).toEqual({
      title: 'LT-003 — qalıq 0, yekunlaşdırmaq olar',
      sub: 'Alma tam satılıb, lot isə açıq qalıb — avto-bağlama yoxdur, Sahib «Yekunlaşdır» bassın',
    });
  });
});

describe('BF2b on the screen', () => {
  function open(email = 'sahib@shoomla.az', selection = 'f1') {
    useFarmScopeStore.setState({ selection });
    signInAs(email);
    return renderApp(MODULE_PATHS.alerts);
  }

  /** A delegate's unseen lock move on Quba Bağı (Z-20): the row is derived from it (BF gate G-13). */
  function lockNotice() {
    const lockDate = addDaysIso(todayIso(), -10);
    FARM_SETTINGS.f1 = {
      ...FARM_SETTINGS.f1!,
      lockDate,
      lockNotice: {
        byUserId: USERS.find((user) => user.email === 'muhasib@shoomla.az')!.id,
        at: `${todayIso()}T09:30:00.000Z`,
        oldDate: null,
        newDate: lockDate,
      },
    };
  }

  test('B-12: the lock notice is the Sahib’s only (openapi:54385)', async () => {
    lockNotice();
    const codes = async (email: string) => {
      const user = USERS.find((item) => item.email === email)!;
      const response = await fetch(`${env.apiBaseUrl}/v1/alerts?farmId=f1&limit=100`, {
        headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
      });
      return ((await response.json()) as { data: { code: string }[] }).data.map(
        (item) => item.code,
      );
    };
    expect(await codes('sahib@shoomla.az')).toContain('period_lock_changed');
    expect(await codes('menecer@shoomla.az')).not.toContain('period_lock_changed');
  });

  test('B-4: the salary row opens the month’s salary dialog over the alerts page', async () => {
    const { user, router } = open();
    // One row per pending month (BF gate G-13): the oldest first.
    await user.click((await screen.findAllByRole('button', { name: /maaşları hazırdır/ }))[0]!);
    expect(await screen.findByRole('dialog', { name: /maaşları$/ })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(MODULE_PATHS.alerts);
  });

  test('B-13: the lock row opens Maliyyə with the lock dialog', async () => {
    lockNotice();
    const { user, router } = open();
    await user.click(await screen.findByRole('button', { name: /dövr kilidini dəyişdi/ }));
    expect(await screen.findByRole('dialog', { name: 'Dövr kilidi' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(MODULE_PATHS.finance);
  });

  // The rows are derived from the seed (BF gate G-13): AgroKimya and the crews late, Aaf Meyvə's nisyə late, three loads
  // past 30 days on Quba Bağı; Şamaxı's Mədrəsə sold beyond its harvest.
  test.each([
    [/— ödəniş gecikib \d+ gün/, '/finance?tab=cash&section=payable', 'f1'],
    [/— nisyə gecikib/, '/finance?tab=cash&section=receivable', 'f1'],
    [/satış yığımı üstələyir/, '/finance?tab=income', 'f2'],
    [/gündür açıqdır \(hədd 30 gün\)/, '/finance?tab=shipments', 'f1'],
  ])('B-7: %s opens %s', async (name, target, farm) => {
    const { user, router } = open('sahib@shoomla.az', farm);
    // The «Maliyyə» rows fit on the first page of 20.
    await user.click(await screen.findByRole('button', { name: /^Maliyyə · \d+$/ }));
    await user.click((await screen.findAllByRole('button', { name }))[0]!);
    await waitFor(() =>
      expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(target),
    );
  });

  test('B-7: the maya row opens Maya (no seed state: the mock keeps no unpriced use, BF gate G-13)', () => {
    expect(alertTarget(row('maya_incomplete'))).toEqual({
      kind: 'path',
      to: '/finance?tab=cost-price',
    });
  });

  test('B-11: one shipment row opens its card on Göndərmələr; a lot row opens the lot card (P:14714, P:14716-14721)', async () => {
    const { user, router } = open();
    await user.click(await screen.findByRole('button', { name: /^Maliyyə · \d+$/ }));
    await user.click(await screen.findByRole('button', { name: /^GS-001 — \d+ gündür açıqdır/ }));
    expect(await screen.findByRole('dialog', { name: /GS-001/ })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?tab=shipments');
    await router.navigate(MODULE_PATHS.alerts);
    await user.click(await screen.findByRole('button', { name: /^Maliyyə · \d+$/ }));
    // LT-001 is past its 90 days (the seed's lot card); LT-002 is not past its 60.
    await user.click(await screen.findByRole('button', { name: /^LT-001 — \d+ gündür açıqdır/ }));
    expect(await screen.findByRole('dialog', { name: 'LT-001 · Alma' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?tab=storage-lots');
  });

  test('B-5: under «Bütün bağlar» the salary row names its farm', async () => {
    open('sahib@shoomla.az', 'all');
    expect(
      (await screen.findAllByRole('button', { name: /maaşları hazırdır .* · Quba Bağı/ }))[0],
    ).toBeInTheDocument();
  });
});
