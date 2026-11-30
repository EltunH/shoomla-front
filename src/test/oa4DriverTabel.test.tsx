import { fireEvent, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { attendanceReport } from '@/mocks/attendance';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Phase OA, slice OA4 (owner Q395 a + note, 2026-11-30): the month sheet counts a driver's worked days whatever his
// pay mode - HOURLY (Elnur), DAILY (Kamran) or MONTHLY (Tural, f2). Table: docs/inventory/drafts/oa4-driver-tabel.md.
// The current month has no completed driver line in the seed, so each test adds them (copies of Sİ-007).

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const ELNUR = 'emp-f1-3';
const KAMRAN = 'emp-f1-4';
const TURAL = 'emp-f2-2';

const today = todayIso();
const month = today.slice(0, 7);
// Another day of the same month (the day before, or after on the 1st).
const otherDay = addDaysIso(today, -1).startsWith(month)
  ? addDaysIso(today, -1)
  : addDaysIso(today, 1);

/** A driver-only line (no attendee, no crew) on `date`, a copy of the completed Sİ-007. */
function driverLine(
  n: number,
  driverId: string,
  date: string,
  farmId = 'f1',
  status: 'COMPLETED' | 'PENDING' = 'COMPLETED',
) {
  const base = db.workEntries.find((entry) => entry.docNo === 'Sİ-007')!;
  db.workEntries.push({
    ...base,
    id: `we-oa4-${String(n)}`,
    planId: `wp-oa4-${String(n)}`,
    docNo: `Sİ-9${String(n).padStart(2, '0')}`,
    farmId,
    parcelId: farmId === 'f1' ? 'f1k1' : 'f2k1',
    businessDate: date,
    status,
    attendeeIds: [],
    crew: [],
    wageShare: null,
    driverId,
  });
}

const rowOf = (farmIds: string[], id: string) =>
  attendanceReport(farmIds, month, db.workEntries, db.attendanceDays, true).staff.find(
    (row) => row.employeeId === id,
  )!;

describe('mock rule: every pay mode of driver is counted (Q395 a + note, AN-275)', () => {
  test('D-1: a MONTHLY driver - two lines on two days', () => {
    driverLine(1, TURAL, today, 'f2');
    driverLine(2, TURAL, otherDay, 'f2');
    const row = rowOf(['f2'], TURAL);
    expect(row.isDriver).toBe(true);
    expect(row.days).toBe(2);
    expect(row.entries).toBe(2);
    expect(row.dayMarks.filter((mark) => mark.worked).map((mark) => mark.day)).toEqual(
      [today, otherDay].sort(),
    );
  });

  test('D-2: a DAILY driver - three lines on two distinct days', () => {
    driverLine(3, KAMRAN, today);
    driverLine(4, KAMRAN, today);
    driverLine(5, KAMRAN, otherDay);
    const row = rowOf(['f1'], KAMRAN);
    expect(row.days).toBe(2);
    expect(row.entries).toBe(3);
    expect(row.lines).toHaveLength(3);
  });

  test('D-3: an HOURLY driver - one line', () => {
    driverLine(6, ELNUR, otherDay);
    const row = rowOf(['f1'], ELNUR);
    expect(row.days).toBe(1);
    expect(row.entries).toBe(1);
  });

  test('D-4: a driver who came today and drove today is worked, not unassigned', () => {
    driverLine(7, KAMRAN, today);
    const report = attendanceReport(['f1'], month, db.workEntries, db.attendanceDays, true);
    const row = report.staff.find((item) => item.employeeId === KAMRAN)!;
    expect(row.dayMarks.find((mark) => mark.day === today)).toEqual({
      day: today,
      came: true,
      worked: true,
    });
    expect(row.unassignedDays).toBe(0);
    const day = report.days.find((item) => item.date === today)!;
    expect(day.employeeIds).toContain(KAMRAN);
    expect(day.unassignedStaffIds).not.toContain(KAMRAN);
  });

  test('D-5: a driver with no line keeps his row with 0 days', () => {
    const row = rowOf(['f1'], ELNUR);
    expect(row).toBeDefined();
    expect(row.days).toBe(0);
    expect(row.entries).toBe(0);
  });

  test('D-6: a pending line is not counted', () => {
    driverLine(8, KAMRAN, otherDay, 'f1', 'PENDING');
    const row = rowOf(['f1'], KAMRAN);
    expect(row.days).toBe(0);
    expect(row.entries).toBe(0);
  });
});

async function openTabel(farmId: string) {
  useFarmScopeStore.setState({ selection: farmId });
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  // The sheet opens on this month; set it anyway so a stale page state cannot move it.
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value: month },
  });
  return (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
}

const staffRow = (card: HTMLElement, name: string) =>
  within(card).getByRole('button', { name: new RegExp(name) });

describe('the sheet of this month shows the backend figures (D-1 .. D-5)', () => {
  test('f1: DAILY driver «Sürücü · 2 gün işdə · 3 iş», no unassigned; no-line driver 0', async () => {
    driverLine(11, KAMRAN, today);
    driverLine(12, KAMRAN, today);
    driverLine(13, KAMRAN, otherDay);
    const card = await openTabel('f1');
    const kamran = await within(card).findByRole('button', { name: /Kamran Əliyev.*2 gün işdə/ });
    expect(within(kamran).getByText(t('fieldWork.attendance.driver'))).toBeInTheDocument();
    expect(within(kamran).getByText('· 3 iş')).toBeInTheDocument();
    expect(within(kamran).queryByText(/təyinatsız/)).not.toBeInTheDocument();
    const elnur = staffRow(card, 'Elnur Məmmədov');
    expect(within(elnur).getByText(t('fieldWork.attendance.driver'))).toBeInTheDocument();
    expect(within(elnur).getByText('0 gün işdə')).toBeInTheDocument();
    expect(within(elnur).getByText('· 0 iş')).toBeInTheDocument();
  });

  test('f2: MONTHLY driver «Sürücü · 2 gün işdə · 2 iş»', async () => {
    driverLine(14, TURAL, today, 'f2');
    driverLine(15, TURAL, otherDay, 'f2');
    const card = await openTabel('f2');
    const tural = await within(card).findByRole('button', { name: /Tural Həsənov.*2 gün işdə/ });
    expect(within(tural).getByText(t('fieldWork.attendance.driver'))).toBeInTheDocument();
    expect(within(tural).getByText('· 2 iş')).toBeInTheDocument();
  });
});
