import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { wordsOf } from '@/features/alerts/alertText';
import type { Alert } from '@/features/alerts/schemas';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useIrrigationViewStore } from '@/features/irrigation/store/useIrrigationViewStore';
import { useJournalViewStore } from '@/features/field-work/store/useJournalViewStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Slice BF2c (docs/inventory/drafts/bf2c-alerts-field-land.md): the «Sahə», «Suvarma» and «Torpaq» kinds worded from
// the row (map §3.1 A11, A12, A14-A19, A34-A36, `phi_sold`) and their clicks; the three irrigation signals own gate BG4
// G-3 / I-133. The backend derives each one (mock: from the work rows, schedules and leases).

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
    category: 'FIELD',
    severity: 'AMBER',
    farmId: 'f1',
    ...Object.fromEntries(KEYS.map((key) => [key, null])),
    ...fields,
  }) as Alert;
const PARCEL = 'Alma bağı · 1-ci kvartal';
const words = (alert: Alert) => {
  const { title, sub } = wordsOf(alert, {
    t: i18n.t.bind(i18n),
    farmName: 'Quba Bağı',
    showFarm: false,
    parcel: alert.parcelId ? PARCEL : '—',
  });
  return { title: plain(title), sub: plain(sub) };
};

describe('BF2c words (wordsOf)', () => {
  test('C-1 / C-2: attendance without work today; pending attendance of a past day', () => {
    expect(
      words(row('attendance_unassigned_today', { names: ['Rauf Hüseynov', 'Elnur Məmmədov'] })),
    ).toEqual({
      title: 'Davamiyyət: 2 işçi bu gün heç bir işə təyin olunmayıb',
      sub: 'Rauf Hüseynov, Elnur Məmmədov — gəlib işarələnib, amma bu günün heç bir iş faktında (Tamamlada) adı yoxdur',
    });
    expect(
      words(
        row('attendance_pending', {
          count: 2,
          businessDate: '2026-11-29',
          userName: 'Tural Quliyev',
        }),
      ),
    ).toEqual({
      title: 'Təsdiq gözləyən davamiyyət: 2 qeyd (keçmiş günə yazılıb)',
      sub: '29.11.2026 — Tural Quliyev — Davamiyyət tabelində tarixi seçib «Təsdiqlə» (yalnız Sahib)',
    });
  });

  test('C-3 .. C-5: below the norm, off the dose, a plan past its day (P:14676-14679)', () => {
    const base = {
      docNo: 'Sİ-055',
      taskName: 'Parsinka basdırma',
      parcelId: 'f1k1',
      businessDate: '2026-08-27',
    };
    expect(words(row('norma_below', { ...base, reason: 'yağış' }))).toEqual({
      title: 'Sİ-055 · Parsinka basdırma — norma altı',
      sub: `${PARCEL} · 27.08.2026 · səbəb: yağış`,
    });
    expect(words(row('norma_below', base)).sub).toBe(`${PARCEL} · 27.08.2026 · səbəb: —`);
    expect(
      words(
        row('dose_deviation', {
          ...base,
          doseLines: [
            { materialName: 'Topaz 100 EC', pct: 25 },
            { materialName: 'Karbamid', pct: -30 },
          ],
        }),
      ),
    ).toEqual({
      title: 'Sİ-055 · Parsinka basdırma — doza kənarı',
      sub: `${PARCEL} · 27.08.2026 · Topaz 100 EC +25%, Karbamid -30% · səbəb: —`,
    });
    expect(words(row('plan_overdue', base))).toEqual({
      title: 'Sİ-055 · Parsinka basdırma — plan tarixi keçib, tamamlanmayıb',
      sub: `${PARCEL} · 27.08.2026 — Tamamla və ya ləğv et`,
    });
  });

  test('C-6 .. C-9: PHI, the PHI sale, hand / machine re-entry and the rain-type irrigation wait', () => {
    const base = { parcelId: 'f1k1', safeOn: '2026-12-07', materialName: 'Topaz 100 EC' };
    expect(words(row('phi_window', base))).toEqual({
      title: `${PARCEL} — PHI pəncərəsi aktivdir`,
      sub: '«Topaz 100 EC» — təhlükəsiz yığım 07.12.2026-dən (MRL/ixrac riski)',
    });
    expect(
      words(row('phi_sold', { parcelId: 'f1k1', docNo: 'GS-002', businessDate: '2026-11-28' })),
    ).toEqual({
      title: 'GS-002 — PHI müddətində yığılmış məhsul satılıb',
      sub: `${PARCEL} · 28.11.2026`,
    });
    expect(words(row('rei_hand_window', base))).toEqual({
      title: `${PARCEL} — sahəyə çıxış məhduddur (əl işləri)`,
      sub: '«Topaz 100 EC» vurulub — əl işləri 07.12.2026-dən təhlükəsizdir',
    });
    expect(words(row('rei_machine_window', base)).title).toBe(
      `${PARCEL} — sahəyə çıxış məhduddur (maşınla işlər)`,
    );
    expect(words(row('wash_window', base))).toEqual({
      title: `${PARCEL} — suvarma gözləməsi (yağış tipli suvarma)`,
      sub: '«Topaz 100 EC» vurulub — yağış tipli suvarma 07.12.2026-dən təhlükəsizdir',
    });
  });

  test('C-10 .. C-12 / B-7: the irrigation day, a missed day, a schedule another user ended (P:10336, P:10359-10360)', () => {
    const base = {
      category: 'IRRIGATION' as const,
      parcelId: 'f1k1',
      hoursMilli: 6_000,
      everyDays: 7,
    };
    expect(words(row('irrigation_due_today', base))).toEqual({
      title: `${PARCEL} — bu gün suvarma günüdür`,
      sub: '7 gündən bir · 6 saat',
    });
    expect(
      words(row('irrigation_due_today', { ...base, everyDays: 1, hoursMilli: 2_500 })).sub,
    ).toBe('hər gün · 2,5 saat');
    expect(words(row('irrigation_overdue', { ...base, businessDate: '2026-11-25' }))).toEqual({
      title: `${PARCEL} — suvarma gecikib`,
      sub: '25.11.2026 suvarma günü idi · 7 gündən bir · 6 saat',
    });
    expect(
      words(
        row('irrigation_plan_ended_by_other', { ...base, userName: 'Tural Quliyev', reason: null }),
      ),
    ).toEqual({
      title: `${PARCEL} — suvarma qrafikinizi Tural Quliyev sonlandırdı`,
      sub: 'səbəb: —',
    });
  });

  test('C-13 .. C-15 / B-5, B-6: lease past its end, lease ending, rows without a variety (P:14756-14759)', () => {
    const land = { category: 'LAND' as const, parcelId: 'f1k3' };
    expect(
      words(row('lease_expired', { ...land, leaseEnd: '2026-11-15', remainingDays: -17 })),
    ).toEqual({
      title: `${PARCEL} — icarə müqaviləsinin vaxtı keçib`,
      sub: 'bitmə: 15 Noyabr 2026 — yenilənməlidir',
    });
    expect(
      words(row('lease_expiring', { ...land, leaseEnd: '2026-12-15', remainingDays: 13 })),
    ).toEqual({
      title: `${PARCEL} — icarənin bitməsinə 13 gün qalır`,
      sub: 'bitmə: 15 Dekabr 2026',
    });
    expect(words(row('rows_unplanted', { ...land, rowsUnplanted: 14 }))).toEqual({
      title: `${PARCEL} — 14 cərgə sortsuz`,
      sub: 'əkməni qeyd edin (boş cərgə aqro-plana düşmür)',
    });
  });
});

describe('BF2c feed and clicks', () => {
  function open(email = 'sahib@shoomla.az') {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    return renderApp(MODULE_PATHS.alerts);
  }
  async function codes(email: string, query = 'farmId=f1&limit=100') {
    const user = USERS.find((item) => item.email === email)!;
    const response = await fetch(`${env.apiBaseUrl}/v1/alerts?${query}`, {
      headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
    });
    return (await response.json()) as { data: { code: string; planId: string | null }[] };
  }

  test('B-9 (P:10360): a schedule I wrote and another user ended stays a signal 7 days, then goes', async () => {
    const plan = db.irrigationPlans.find(
      (item) => item.farmId === 'f1' && item.status === 'ACTIVE',
    )!;
    Object.assign(plan, {
      status: 'ENDED',
      createdById: 'u-owner',
      endedById: 'u-man',
      endedOn: addDaysIso(todayIso(), -7),
      endReason: 'Nasos xarabdır',
    });
    const ended = (await codes('sahib@shoomla.az')).data.filter(
      (item) => item.code === 'irrigation_plan_ended_by_other',
    );
    expect(ended.map((item) => item.planId)).toEqual([plan.id]);
    // Not to the user who ended it.
    expect(
      (await codes('menecer@shoomla.az')).data.some(
        (item) => item.code === 'irrigation_plan_ended_by_other',
      ),
    ).toBe(false);
    plan.endedOn = addDaysIso(todayIso(), -8);
    expect(
      (await codes('sahib@shoomla.az')).data.some(
        (item) => item.code === 'irrigation_plan_ended_by_other',
      ),
    ).toBe(false);
  });

  test('B-1: a below-norm row outside the window is not sent; window 0 sends every one', async () => {
    const window7 = (await codes('sahib@shoomla.az', 'farmId=f1&limit=100&belowNormDays=7')).data;
    const all = (await codes('sahib@shoomla.az', 'farmId=f1&limit=100&belowNormDays=0')).data;
    const count = (rows: { code: string }[]) =>
      rows.filter((item) => item.code === 'norma_below').length;
    expect(count(all)).toBeGreaterThan(count(window7));
  });

  test('B-3: a below-norm row opens its entry on «Sahə işləri»', async () => {
    // The seed's below-norm rows are older than a week: the farm's window «Hamısı» lists them (Q635 a).
    FARM_SETTINGS.f1!.belowNormWindowDays = 0;
    const { user, router } = open();
    await user.click(await screen.findByRole('button', { name: /^Sahə · \d+$/ }));
    await user.click((await screen.findAllByRole('button', { name: /— norma altı/ }))[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  test('C-1 / C-2: an attendance row opens the attendance tab on its day', async () => {
    useJournalViewStore.setState({ view: null });
    const { user, router } = open();
    await user.click(await screen.findByRole('button', { name: /^Sahə · \d+$/ }));
    await user.click(await screen.findByRole('button', { name: /^Təsdiq gözləyən davamiyyət/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    await waitFor(() => expect(useJournalViewStore.getState().view?.tab).toBe('attendance'));
    // The mock's only PENDING record (BF gate G-16: derived from the attendance records).
    expect(useJournalViewStore.getState().view?.attendance.day).toBe('2026-10-26');
  });

  test('B-8: an irrigation row opens «Suvarma qrafiki» even when the journal tab was last open', async () => {
    useIrrigationViewStore.getState().setView({ tab: 'journal' });
    const { user, router } = open();
    await user.click(await screen.findByRole('button', { name: /^Suvarma · \d+$/ }));
    const list = await screen.findByRole('list', { name: 'Siqnallar' });
    await user.click(within(list).getAllByRole('button')[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.irrigation));
    await waitFor(() => expect(useIrrigationViewStore.getState().view?.tab).toBe('schedule'));
    expect(router.state.location.search).toBe('?tab=schedule');
  });

  test('B-4: a lease row opens its kvartal page', async () => {
    const { user, router } = open();
    await user.click(
      await screen.findByRole('button', { name: /icarə müqaviləsinin vaxtı keçib/ }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/orchards/f1k3'));
  });
});
