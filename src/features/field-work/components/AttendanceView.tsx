import { ChevronRight, ClipboardPen, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { useAttendanceDaysQuery, useAttendanceReportQuery } from '../api/useFieldWorkQueries';
import { addDaysIso, todayIso } from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import type { JournalView } from '../journalView';
import type { fieldWorkPermissions } from '../permissions';
import type { AttendanceDay, AttendanceReport } from '../types';
import { AttendanceDialog } from './AttendanceDialog';

type Permissions = ReturnType<typeof fieldWorkPermissions>;
type StaffRow = AttendanceReport['staff'][number];

type AttendanceViewProps = {
  /** The dialog's last orchard and day, kept by the page (P:14554-14555, P:14614; FW-01b G-1). */
  view: JournalView['attendance'];
  onView: (patch: Partial<JournalView['attendance']>) => void;
  /** null: «Bütün bağlar», the tab over every orchard of `farmIds` (FW-01b, AN-151). */
  farmId: string | null;
  farmIds: string[];
  lookupsOf: (farmId: string) => FieldWorkLookups;
  permissions: Permissions;
  onOpenEntry: (entryId: string, farmId: string) => void;
};

const WINDOW_DAYS = 3;
const MONTH = /^\d{4}-\d{2}$/;

/** Window records plus older pending ones, one per day. */
const mergeDays = (window: AttendanceDay[], pendingDays: AttendanceDay[]) => [
  ...window,
  ...pendingDays.filter((item) => !window.some((other) => other.id === item.id)),
];
const card = 'rounded-card border border-border bg-surface px-[18px] py-4';
const cardTitle = 'text-input font-bold text-ink';
const cardNote = 'mb-[10px] text-[11.5px] text-subtle';

/** Attendance tab V2 (FIELD_WORK_SPEC 2.3, P:1164-1316): today card, F5 dialog, month sheet, F6 staff month. */
export function AttendanceView({
  view,
  onView,
  farmId,
  farmIds,
  lookupsOf,
  permissions,
  onOpenEntry,
}: AttendanceViewProps) {
  const { t } = useTranslation();
  // The today card farm `attFarm` (P:14554): the header farm, under «Bütün bağlar» the first in scope. The dialog and
  // its «Bağ» select are not offered there (owner Q407 b, OQ-2 c; P:1228-1232, P:14615).
  const attFarm = farmId ?? farmIds[0] ?? '';
  const lookups = lookupsOf(attFarm);
  // Under «Bütün bağlar» the sheet names categories and staff of every orchard.
  const scopeLookups = (farmId ? [farmId] : farmIds).map(lookupsOf);
  const firstKnown = (names: string[]) => names.find((name) => name !== '—') ?? '—';
  const today = todayIso();
  // Input bound only; the backend owns the window (PF F-t).
  const windowStart = addDaysIso(today, -WINDOW_DAYS);
  // The sheet month is page state, kept across a module visit and a farm switch (`davAy` P:14521-14522; gate G-6).
  const month = view.month ?? today.slice(0, 7);
  // An emptied input is this month again (`onAy` writes '', `davAy || today`, P:14546, P:14522).
  const setMonth = (next: string) => onView({ month: next || null });
  const [isDialogOpen, setDialogOpen] = useState(false);
  // The dialog reopens on the last day picked (P:14595, P:14614).
  const lastDay = view.day ?? today;
  const [staffOf, setStaffOf] = useState<{ row: StaffRow; month: string } | null>(null);
  const days = useAttendanceDaysQuery(farmId, windowStart, today);
  // A pending day stays approvable after it leaves the 4-day window (PF F-u has no window). The backend has no
  // `status` filter (BR-47): every day of the orchard is read and the waiting ones kept by the row's status (D-g2).
  const allDays = useAttendanceDaysQuery(farmId, '', '');
  const pendingDays = allDays.data?.filter((item) => item.status === 'PENDING');
  const report = useAttendanceReportQuery(farmId, month);
  // The sheet names its staff and categories itself, deleted ones too (owner Q450 a, AN-280; the mock's extra).
  const named = report.data?.names;
  const label = (categoryId: string) =>
    firstKnown(scopeLookups.map((item) => item.categoryName(categoryId, named)));
  const personName = (id: string) =>
    firstKnown(scopeLookups.map((item) => item.personName(id, named)));
  // A staff row: its own name / position / driver mark (the BR-47 extras), else the staff card by `employeeId` (G5-13);
  // a person no list has «—».
  const staffName = (row: StaffRow) => row.name ?? personName(row.staffId);
  const staffRole = (row: StaffRow) => {
    const person = scopeLookups.map((item) => item.employee(row.staffId)).find(Boolean);
    if (row.isDriver ?? person?.isDriver) return t('fieldWork.attendance.driver');
    const position = row.position !== undefined ? row.position : person?.position;
    if (position === undefined) return '—';
    return position ?? t('fieldWork.detail.monthly');
  };
  // The writer of a record: the mock's extra; the backend has none (AN-298).
  const writer = (record: AttendanceDay) => record.updatedByName ?? '—';
  const genderLabel = (gender: 'MALE' | 'FEMALE' | null) =>
    gender ? t(`fieldWork.gender.${gender}`) : t('fieldWork.attendance.noGender');
  // Sorted by the prototype key «{cat}|{gender}» with `.sort()` (P:14630-14634; FW-01b G-3, gate R2-1).
  const crewKey = (crew: { categoryId: string; gender: 'MALE' | 'FEMALE' | null }) =>
    `${label(crew.categoryId)}|${crew.gender ? genderLabel(crew.gender) : '—'}`;
  const byKey = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const crewList = (
    crews: { categoryId: string; gender: 'MALE' | 'FEMALE' | null; count: number }[],
  ) =>
    crews
      .toSorted((a, b) => byKey(crewKey(a), crewKey(b)))
      .map((crew) =>
        t('fieldWork.attendance.crewCount', {
          name: crew.gender
            ? `${label(crew.categoryId)} — ${genderLabel(crew.gender).toLocaleLowerCase('az')}`
            : label(crew.categoryId),
          count: crew.count,
        }),
      )
      .join(' · ');

  const todayRecord = days.data?.find((item) => item.day === today && item.farmId === attFarm);
  const pendingCount = pendingDays?.length ?? 0;
  const records = days.data && pendingDays ? mergeDays(days.data, pendingDays) : undefined;

  return (
    <div className="flex flex-col gap-[14px]">
      {(days.isError || allDays.isError) && (
        <ErrorState
          error={days.error ?? allDays.error}
          onRetry={() => {
            void days.refetch();
            void allDays.refetch();
          }}
        />
      )}
      {!days.isError && !allDays.isError && (
        <div className={cn(card, 'flex flex-wrap items-center gap-3 py-[14px]')}>
          <ClipboardPen aria-hidden className="size-[18px] flex-none text-brand-600" />
          <div className="min-w-[200px] flex-1">
            <p className="text-input font-bold text-ink">{t('fieldWork.attendance.todayTitle')}</p>
            <p className="mt-0.5 text-[11.5px] text-subtle">
              {days.isPending
                ? t('common.states.loading')
                : !todayRecord
                  ? // A view role has no «Davamiyyət yaz», so the line does not name it (owner Q122 a).
                    t(
                      permissions.canWriteAttendance
                        ? 'fieldWork.attendance.todayEmpty'
                        : 'fieldWork.attendance.todayEmptyView',
                    )
                  : todayRecord.staffIds.length === 0 && todayRecord.crews.length === 0
                    ? t('fieldWork.attendance.todayNobody', { who: writer(todayRecord) })
                    : t('fieldWork.attendance.todayFilled', {
                        staff: todayRecord.staffIds.length,
                        crews: todayRecord.crews.reduce((sum, crew) => sum + crew.count, 0),
                        who: writer(todayRecord),
                      })}
            </p>
          </div>
          {pendingCount > 0 && (
            <span className="flex-none rounded-full border border-warning-border bg-warning-tint px-[10px] py-1 text-[11px] font-bold text-warning">
              {t('fieldWork.attendance.pendingBadge', { count: pendingCount })}
            </span>
          )}
          {permissions.canWriteAttendance && (
            <Button
              // Prototype button: 10px 16px, 13px bold (P:1175).
              className="flex-none px-4 py-[10px] font-bold"
              disabled={!records}
              onClick={() => setDialogOpen(true)}
            >
              {t('fieldWork.attendance.write')}
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-[10px]">
        <label htmlFor="attendance-month" className="text-compact font-semibold text-ink-2">
          {t('fieldWork.attendance.month')}
        </label>
        <input
          id="attendance-month"
          type="month"
          value={month}
          // Browsers without a month picker show a text field: only a whole YYYY-MM (or nothing) is taken.
          onChange={(event) =>
            (event.target.value === '' || MONTH.test(event.target.value)) &&
            setMonth(event.target.value)
          }
          className="rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink outline-none focus-visible:border-brand-400 pointer-coarse:min-h-11"
        />
        <span className="text-[11.5px] text-subtle">{t('fieldWork.attendance.monthNote')}</span>
      </div>
      {report.isPending ? (
        <ListSkeleton rows={4} />
      ) : report.isError ? (
        <ErrorState error={report.error} onRetry={() => void report.refetch()} />
      ) : (
        <ReportCards
          report={report.data}
          label={label}
          genderLabel={genderLabel}
          crewList={crewList}
          personName={personName}
          staffName={staffName}
          staffRole={staffRole}
          onStaff={(row) => setStaffOf({ row, month: report.data.month })}
        />
      )}

      {isDialogOpen && records && (
        <AttendanceDialog
          farmId={attFarm}
          lookups={lookups}
          records={records}
          today={today}
          windowStart={windowStart}
          canApprove={permissions.canApproveAttendance}
          initialDay={lastDay}
          onDayChange={(day) => onView({ day })}
          onClose={() => setDialogOpen(false)}
        />
      )}
      {staffOf && (
        <StaffMonthDialog
          staff={staffOf.row}
          name={staffName(staffOf.row)}
          month={staffOf.month}
          farmIds={farmId ? [farmId] : farmIds}
          lookupsOf={lookupsOf}
          onClose={() => setStaffOf(null)}
          onOpenEntry={(id, entryFarm) => {
            setStaffOf(null);
            onOpenEntry(id, entryFarm);
          }}
        />
      )}
    </div>
  );
}

function ReportCards({
  report,
  label,
  genderLabel,
  crewList,
  personName,
  staffName,
  staffRole,
  onStaff,
}: {
  report: AttendanceReport;
  label: (categoryId: string) => string;
  genderLabel: (gender: 'MALE' | 'FEMALE' | null) => string;
  crewList: (crews: AttendanceReport['days'][number]['workedCrews']) => string;
  personName: (id: string) => string;
  staffName: (row: StaffRow) => string;
  staffRole: (row: StaffRow) => string;
  onStaff: (row: StaffRow) => void;
}) {
  const { t } = useTranslation();
  // Names sorted like the prototype's `.sort()` (P:14630-14634; FW-01b G-3).
  const names = (ids: string[]) => ids.map(personName).sort().join(', ');
  const byName = (a: string, b: string) => {
    const [x, y] = [label(a), label(b)];
    return x < y ? -1 : x > y ? 1 : 0;
  };
  // Day-wage rows by the prototype key «{who}|{gender}» (P:14543).
  const crewRows = report.crews.toSorted((a, b) => {
    const key = (row: (typeof report.crews)[number]) =>
      `${label(row.categoryId)}|${row.gender ? genderLabel(row.gender) : '—'}`;
    return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
  });
  return (
    <>
      <section className={card}>
        <h3 className={cn(cardTitle, 'mb-0.5')}>{t('fieldWork.attendance.staffTitle')}</h3>
        <p className={cardNote}>{t('fieldWork.attendance.staffNote')}</p>
        {report.staff.length === 0 && (
          <p className="text-compact text-muted">{t('fieldWork.plan.noStaff')}</p>
        )}
        {report.staff.map((row) => (
          <button
            key={row.staffId}
            type="button"
            onClick={() => onStaff(row)}
            title={t('fieldWork.attendance.staffOpen')}
            // Wraps on a phone: the figures move under the name instead of pushing the page wider.
            className="flex min-h-11 w-full flex-wrap items-center gap-x-[10px] gap-y-1 border-t border-canvas px-1 py-[10px] text-start hover:bg-canvas"
          >
            <span className="min-w-[140px] flex-1 text-body font-semibold text-ink">
              {staffName(row)}
            </span>
            <span className="flex-none text-[11.5px] text-subtle">{staffRole(row)}</span>
            {/* Came / unassigned days are BR-47 extras (AN-60): not sent, not shown. */}
            {row.cameDays !== null && row.cameDays > 0 && (
              <span className="flex-none text-[11.5px] text-info tnum">
                {t('fieldWork.attendance.cameDays', { count: row.cameDays })}
              </span>
            )}
            <span
              className={cn(
                'flex-none text-body font-bold tnum',
                row.workDays > 0 ? 'text-brand-700' : 'text-subtle',
              )}
            >
              {t('fieldWork.attendance.workDays', { count: row.workDays })}
            </span>
            <span className="flex-none text-label text-muted tnum">
              {t('fieldWork.attendance.workCount', { count: row.workCount })}
            </span>
            {row.unassignedDays !== null && row.unassignedDays > 0 && (
              <span className="flex-none rounded-full border border-warning-border bg-warning-tint px-2 py-0.5 text-caption font-bold text-warning">
                {t('fieldWork.attendance.unassignedDays', { count: row.unassignedDays })}
              </span>
            )}
            <ChevronRight aria-hidden className="size-[14px] flex-none text-disabled" />
          </button>
        ))}
      </section>

      <section className={card}>
        <h3 className={cn(cardTitle, 'mb-0.5')}>{t('fieldWork.attendance.crewTitle')}</h3>
        <p className={cardNote}>{t('fieldWork.attendance.crewNote')}</p>
        {report.crews.length === 0 && (
          <p className="text-compact text-muted">{t('fieldWork.attendance.crewEmpty')}</p>
        )}
        {crewRows.map((row) => (
          <div
            key={`${row.categoryId}-${row.gender ?? ''}`}
            className="flex flex-wrap items-center gap-[10px] border-t border-canvas px-1 py-[9px]"
          >
            <span className="min-w-[140px] flex-1 text-body font-semibold text-ink">
              {label(row.categoryId)}
            </span>
            <span className="flex-none text-[11.5px] text-muted">{genderLabel(row.gender)}</span>
            <span className="flex-none text-compact text-ink-2 tnum">
              {t('fieldWork.attendance.personDays', { count: row.personDays })}
            </span>
            {row.earned !== null && (
              <span className="flex-none text-body font-bold text-brand-700 tnum">
                {formatMoney(row.earned)}
              </span>
            )}
          </div>
        ))}
      </section>

      <section className={card}>
        <h3 className={cn(cardTitle, 'mb-[10px]')}>{t('fieldWork.attendance.dayTitle')}</h3>
        {report.days.length === 0 && (
          <p className="text-compact text-muted">{t('fieldWork.attendance.dayEmpty')}</p>
        )}
        {report.days.map((row) => {
          const unassigned = [
            row.unassignedStaffIds.length > 0 &&
              t('fieldWork.attendance.unassignedStaff', { names: names(row.unassignedStaffIds) }),
            row.idle.length > 0 &&
              t('fieldWork.attendance.idleCrews', {
                // By category name (P:14635; FW-01b gate R2-2).
                list: row.idle
                  .toSorted((a, b) => byName(a.categoryId, b.categoryId))
                  .map((gap) =>
                    t('fieldWork.attendance.idleLine', {
                      name: label(gap.categoryId),
                      came: gap.came,
                      worked: gap.worked,
                      difference: gap.difference,
                    }),
                  )
                  .join(' · '),
              }),
          ].filter(Boolean);
          return (
            <div
              key={row.day}
              className="flex items-start gap-3 border-t border-canvas px-1 py-[10px]"
            >
              <span className="w-[86px] flex-none text-compact font-bold text-ink tnum">
                {formatDate(row.day)}
              </span>
              <div className="min-w-0 flex-1 text-compact text-ink-2">
                {row.came && (
                  <p className="mb-[3px]">
                    <span className="font-semibold text-info">
                      {t('fieldWork.attendance.came')}
                    </span>{' '}
                    {[names(row.came.staffIds), crewList(row.came.crews)]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </p>
                )}
                <p>
                  <span className="text-subtle">{t('fieldWork.attendance.workedStaff')}</span>{' '}
                  {names(row.workedStaffIds) || '—'}
                </p>
                <p className="mt-[3px]">
                  <span className="text-subtle">{t('fieldWork.attendance.workedCrews')}</span>{' '}
                  {crewList(row.workedCrews) || '—'}
                </p>
                {unassigned.length > 0 && (
                  <p className="mt-[3px] flex items-start gap-1 text-[11.5px] font-semibold text-warning">
                    <TriangleAlert aria-hidden className="mt-px size-3 shrink-0" />
                    {t('fieldWork.attendance.unassigned', { list: unassigned.join(' · ') })}
                  </p>
                )}
                {row.over.length > 0 && (
                  <p className="mt-[5px] flex items-start gap-1 rounded-[8px] border border-warning-border bg-warning-tint px-[9px] py-1.5 text-[11.5px] leading-normal font-semibold text-warning-strong">
                    <TriangleAlert aria-hidden className="mt-0.5 size-3 shrink-0" />
                    {t('fieldWork.attendance.over', {
                      list: row.over
                        .toSorted((a, b) => byName(a.categoryId, b.categoryId))
                        .map((gap) =>
                          t('fieldWork.attendance.overLine', {
                            name: label(gap.categoryId),
                            came: gap.came,
                            worked: gap.worked,
                            difference: gap.difference,
                          }),
                        )
                        .join(' · '),
                    })}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}

/** F6 staff month (P:1296-1316): calendar of came / worked days and the lines the person took part in. */
function StaffMonthDialog({
  staff,
  name,
  month,
  farmIds,
  lookupsOf,
  onClose,
  onOpenEntry,
}: {
  staff: StaffRow;
  name: string;
  month: string;
  /** The view's orchards, the only ones with catalogues: a line of another farm is not this screen's (UPR2 G-7). */
  farmIds: string[];
  lookupsOf: (farmId: string) => FieldWorkLookups;
  onClose: () => void;
  onOpenEntry: (entryId: string, farmId: string) => void;
}) {
  const { t } = useTranslation();
  const entries = staff.entries?.filter((entry) => farmIds.includes(entry.farmId));
  const [year, monthNo] = month.split('-').map(Number);
  // Calendar layout only: the cells of the month; their state comes from the report.
  const length = new Date(year ?? 0, monthNo ?? 0, 0).getDate();
  const cells = Array.from({ length }, (_, index) => {
    const iso = `${month}-${String(index + 1).padStart(2, '0')}`;
    const state = staff.days?.find((item) => item.day === iso);
    const kind =
      state?.came && state.worked
        ? 'both'
        : state?.came
          ? 'came'
          : state?.worked
            ? 'worked'
            : 'none';
    return { day: index + 1, kind } as const;
  });
  const cellClass = {
    both: 'bg-brand-600 text-white',
    came: 'border border-warning-ring bg-warning-soft text-warning',
    worked: 'bg-worked-soft text-worked',
    none: 'bg-canvas text-disabled',
  } as const;

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // 560 below 960 px, min(880px, 92vw) from it (P:1339 `max-width:560px`, CSS P:57-59: nine children).
      width="lot"
      grows
      variant="confirm"
      title={name}
      description={t('fieldWork.attendance.staffMonthNote')}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t('common.actions.close')}
        </Button>
      }
    >
      {/* The calendar and the line list are BR-47 extras (AN-60): without them the counts and «—» (G5-16). */}
      {staff.days === null || staff.entries === null ? (
        <>
          <p className="text-compact text-ink-2 tnum">
            {t('fieldWork.attendance.workDays', { count: staff.workDays })}{' '}
            {t('fieldWork.attendance.workCount', { count: staff.workCount })}
          </p>
          {staff.entries === null && <p className="py-2 text-compact text-muted">—</p>}
        </>
      ) : null}
      {staff.days !== null && (
        <div className="mb-1.5 flex flex-wrap gap-1">
          {cells.map((cell) => (
            <span
              key={cell.day}
              role="img"
              aria-label={`${String(cell.day)}: ${t(`fieldWork.attendance.cell.${cell.kind}`)}`}
              // An empty day's title is «—» (P:14645); the label keeps the words for a screen reader.
              title={cell.kind === 'none' ? '—' : t(`fieldWork.attendance.cell.${cell.kind}`)}
              className={cn(
                'flex size-8 flex-none items-center justify-center rounded-[8px] text-[11px] font-bold tnum',
                cellClass[cell.kind],
              )}
            >
              {cell.day}
            </span>
          ))}
        </div>
      )}
      {staff.days !== null && (
        <p className="mb-3 text-caption leading-[1.6] whitespace-pre-wrap text-subtle">
          <Trans
            i18nKey="fieldWork.attendance.legend"
            components={{
              both: <span aria-hidden className="font-bold text-brand-600" />,
              came: <span aria-hidden className="font-bold text-aging-mid" />,
              worked: <span aria-hidden className="font-bold text-worked-mark" />,
            }}
          />
        </p>
      )}
      {entries?.length === 0 && (
        <p className="py-2 text-compact text-muted">{t('fieldWork.attendance.staffEmpty')}</p>
      )}
      {entries?.map((entry) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => onOpenEntry(entry.id, entry.farmId)}
          className="flex min-h-11 w-full items-center gap-[10px] border-t border-divider px-1 py-[10px] text-start hover:bg-canvas"
        >
          <span className="flex-none text-compact text-muted tnum">
            {formatDate(entry.businessDate)}
          </span>
          <span className="flex-none text-compact font-semibold text-ink">{entry.docNo}</span>
          <span className="min-w-0 flex-1 text-compact text-ink-2">
            {lookupsOf(entry.farmId).taskName(entry)} —{' '}
            {lookupsOf(entry.farmId).parcelName(entry.parcelId, entry.parcelNo)}
          </span>
          <ChevronRight aria-hidden className="size-[14px] flex-none text-disabled" />
        </button>
      ))}
    </Modal>
  );
}
