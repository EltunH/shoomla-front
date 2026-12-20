import { fireEvent, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { attendanceReport } from '@/mocks/attendance';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Group LF, slice LF3 (audit FW-15, FW-16, FW-20): the staff sheet counts the driver of a completed line's machine
// (P:14533-14540, owner Q395 a: one line once per person), the staff month modal is 880 wide from 960 px with the
// coloured legend (P:1339, P:1345, CSS P:57-59), and the «Tamamla» footer carries the stock clause (P:4966).

const t = i18n.t.bind(i18n);
const ELNUR = 'emp-f1-3';

const octoberOf = (staffId: string) =>
  attendanceReport(['f1'], '2026-10', db.workEntries, db.attendanceDays, true).staff.find(
    (row) => row.employeeId === staffId,
  )!;

describe('mock rule: the driver of a completed line works that day (Q395 a, AN-275)', () => {
  test('A-2 A-3 A-7: Elnur drove Sİ-007 on 20.10 - one day, one line, position from isDriver', () => {
    const row = octoberOf(ELNUR);
    expect(row.isDriver).toBe(true);
    expect(row.days).toBe(1);
    expect(row.entries).toBe(1);
    expect(row.dayMarks).toEqual([{ day: '2026-10-20', came: false, worked: true }]);
    expect(row.lines.map((entry) => entry.docNo)).toEqual(['Sİ-007']);
    expect(octoberOf('emp-f1-1').isDriver).toBe(false);
  });

  test('A-4: a line with the person as attendee and driver counts once (the prototype counts twice)', () => {
    const line = db.workEntries.find((entry) => entry.docNo === 'Sİ-007')!;
    line.attendeeIds = [...line.attendeeIds, ELNUR];
    const row = octoberOf(ELNUR);
    expect(row.entries).toBe(1);
    expect(row.lines).toHaveLength(1);
  });

  test('A-5 + Q404: a driver who came and drove is not unassigned, on his row and on the day row', () => {
    const record = db.attendanceDays.find((item) => item.day === '2026-10-20')!;
    record.staffIds = [ELNUR];
    const report = attendanceReport(['f1'], '2026-10', db.workEntries, db.attendanceDays, true);
    const row = report.staff.find((item) => item.employeeId === ELNUR)!;
    expect(row.cameDays).toBe(1);
    expect(row.unassignedDays).toBe(0);
    expect(row.dayMarks).toEqual([{ day: '2026-10-20', came: true, worked: true }]);
    const day = report.days.find((item) => item.date === '2026-10-20')!;
    expect(day.employeeIds).toContain(ELNUR);
    expect(day.unassignedStaffIds).not.toContain(ELNUR);
  });

  test('a pending line with a driver counts nothing', () => {
    // Sİ-014 (27.10, pending) has the day-wage driver Kamran Əliyev.
    const row = octoberOf('emp-f1-4');
    expect(row.days).toBe(0);
    expect(row.lines).toEqual([]);
  });
});

async function openOctober(email = 'sahib@shoomla.az') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-10' },
  });
  const staffCard = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
  // The October answer: Elşən came on two days.
  await within(staffCard).findByText(t('fieldWork.attendance.cameDays', { count: 2 }));
  return { ...app, staffCard };
}

const rowOf = (card: HTMLElement, name: string) =>
  within(card).getByRole('button', { name: new RegExp(name) });

describe('staff sheet (B-1, B-11)', () => {
  test('A-1: the sub line names the driver source (P:1292), in the «i» of the title since LT', async () => {
    const { staffCard, user } = await openOctober();
    await user.click(within(staffCard).getByRole('button', { name: t('common.explain') }));
    expect(
      within(await screen.findByRole('dialog')).getByText(
        'İşdə-günlər: aylıqlar Tamamladakı iştirak çipindən, sürücülər texnika qeydindəki «sürücü» sahəsindən; «gəlib» günlər davamiyyət qeydindən',
      ),
    ).toBeInTheDocument();
  });

  test('A-2 A-3 A-4: the driver row «Sürücü · 1 gün işdə · · 1 iş», no «gəlib» (P:1297-1300)', async () => {
    const { staffCard } = await openOctober();
    const elnur = rowOf(staffCard, 'Elnur Məmmədov');
    expect(within(elnur).getByText('Sürücü')).toBeInTheDocument();
    expect(within(elnur).queryByText(t('fieldWork.detail.monthly'))).not.toBeInTheDocument();
    expect(within(elnur).getByText('1 gün işdə')).toBeInTheDocument();
    expect(within(elnur).getByText('· 1 iş')).toBeInTheDocument();
    expect(within(elnur).queryByText(/gəlib/)).not.toBeInTheDocument();
    // A staff member keeps the position text.
    expect(within(rowOf(staffCard, 'Elşən Quliyev')).getByText('Briqadir')).toBeInTheDocument();
  });

  test('A-14: the Operator reads the same row and sub line', async () => {
    const { staffCard, user } = await openOctober('operator@shoomla.az');
    // Since LT the sub line sits in the «i» of the card title.
    await user.click(within(staffCard).getByRole('button', { name: t('common.explain') }));
    expect(
      within(await screen.findByRole('dialog')).getByText(
        /sürücülər texnika qeydindəki «sürücü» sahəsindən/,
      ),
    ).toBeVisible();
    await user.keyboard('{Escape}');
    expect(within(rowOf(staffCard, 'Elnur Məmmədov')).getByText('1 gün işdə')).toBeInTheDocument();
  });
});

describe('staff month modal (B-3, B-4, B-6)', () => {
  test('A-6 A-7 A-12: the driver day is «worked only», his line opens the detail (P:1342-1356)', async () => {
    const { user, staffCard } = await openOctober();
    await user.click(rowOf(staffCard, 'Elnur Məmmədov'));
    const dialog = await screen.findByRole('dialog', { name: 'Elnur Məmmədov' });
    const day20 = within(dialog).getByRole('img', { name: /^20: / });
    expect(day20).toHaveAttribute('title', 'işdə (davamiyyət yazılmayıb)');
    expect(day20).toHaveClass('bg-worked-soft', 'text-worked');
    // An empty cell's title is «—» (P:14645); the screen reader still hears «qeyd yox».
    const day1 = within(dialog).getByRole('img', { name: '1: qeyd yox' });
    expect(day1).toHaveAttribute('title', '—');
    await user.click(within(dialog).getByRole('button', { name: /Sİ-007/ }));
    expect(await screen.findByRole('dialog', { name: /Sİ-007/ })).toBeInTheDocument();
  });

  test('A-8 A-9: 560 below 960 px, min(880px, 92vw) from 960 px (P:1339, CSS P:57-59)', async () => {
    const { user, staffCard } = await openOctober();
    await user.click(rowOf(staffCard, 'Elşən Quliyev'));
    const dialog = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    expect(dialog).toHaveClass('max-w-[560px]', 'lg:w-[min(880px,92vw)]');
    expect(dialog).not.toHaveClass('max-w-[520px]');
  });

  test('A-10 A-11: the legend in the prototype words with three coloured squares (P:1345)', async () => {
    const { user, staffCard } = await openOctober();
    await user.click(rowOf(staffCard, 'Elşən Quliyev'));
    const dialog = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    const legend = within(dialog).getByText(/boş — qeyd yox/);
    expect(legend.textContent.replace(/\s+/g, ' ')).toBe(
      '■ gəlib · işdə ■ gəlib, işə təyin olunmayıb ■ işdə (davamiyyət yazılmayıb) boş — qeyd yox',
    );
    const squares = [...legend.querySelectorAll('[aria-hidden="true"]')];
    expect(squares.map((item) => item.className)).toEqual([
      'font-bold text-brand-600',
      'font-bold text-aging-mid',
      'font-bold text-worked-mark',
    ]);
  });
});

test('C-1 C-2 C-3: the «Tamamla» footer with the stock clause and the info icon (P:4966)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await user.click(clear);
  const row = (await screen.findByText('Sİ-011')).closest('tr')!;
  await user.click(within(row).getByRole('button', { name: t('fieldWork.journal.complete') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  const note = within(dialog).getByText(
    'Fakt yalnız kəmiyyət xanasından götürülür — qeyd mətnindəki rəqəmlər nəzərə alınmır. Təsdiqlənəndə material sərfi birbaşa anbardan çıxır, iş maya dəyəri / AKEA jurnalına düşür.',
  );
  expect(note.querySelector('svg.lucide-info')).not.toBeNull();
  expect(note).toHaveClass('flex', 'gap-[7px]', 'text-[11px]', 'text-subtle');
});
