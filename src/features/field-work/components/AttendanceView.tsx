import { ChevronRight, ClipboardPen, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { useAttendanceDaysQuery, useAttendanceReportQuery } from '../api/useFieldWorkQueries';
import { addDaysIso, todayIso } from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import type { fieldWorkPermissions } from '../permissions';
import type { AttendanceDay, AttendanceReport } from '../types';
import { AttendanceDialog } from './AttendanceDialog';

type Permissions = ReturnType<typeof fieldWorkPermissions>;
type StaffRow = AttendanceReport['staff'][number];

type AttendanceViewProps = {
  farmId: string;
  lookups: FieldWorkLookups;
  permissions: Permissions;
  onOpenEntry: (entryId: string) => void;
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
export function AttendanceView({ farmId, lookups, permissions, onOpenEntry }: AttendanceViewProps) {
  const { t } = useTranslation();
  const today = todayIso();
  // Input bound only; the backend owns the window (PF F-t).
  const windowStart = addDaysIso(today, -WINDOW_DAYS);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [isDialogOpen, setDialogOpen] = useState(false);
  // The dialog reopens on the last day picked (P:14595, P:14614).
  const [lastDay, setLastDay] = useState(today);
  const [staffOf, setStaffOf] = useState<{ row: StaffRow; month: string } | null>(null);
  const days = useAttendanceDaysQuery(farmId, windowStart, today, permissions.canReadAttendance);
  // A pending day stays approvable after it leaves the 4-day window (PF F-u has no window).
  const pending = useAttendanceDaysQuery(farmId, '', '', permissions.canReadAttendance, 'PENDING');
  const report = useAttendanceReportQuery(farmId, month, permissions.canReadAttendanceReport);
  const label = (categoryId: string) => lookups.categoryName(categoryId);
  const genderLabel = (gender: 'MALE' | 'FEMALE' | null) =>
    gender ? t(`fieldWork.gender.${gender}`) : t('fieldWork.attendance.noGender');
  const crewList = (
    crews: { categoryId: string; gender: 'MALE' | 'FEMALE' | null; count: number }[],
  ) =>
    crews
      .map((crew) =>
        t('fieldWork.attendance.crewCount', {
          name: crew.gender
            ? `${label(crew.categoryId)} — ${genderLabel(crew.gender).toLocaleLowerCase('az')}`
            : label(crew.categoryId),
          count: crew.count,
        }),
      )
      .join(' · ');

  const todayRecord = days.data?.find((item) => item.day === today);
  const pendingCount = pending.data?.length ?? 0;
  const records = days.data && pending.data ? mergeDays(days.data, pending.data) : undefined;

  return (
    <div className="flex flex-col gap-[14px]">
      {permissions.canReadAttendance && (days.isError || pending.isError) && (
        <ErrorState
          error={days.error ?? pending.error}
          onRetry={() => {
            void days.refetch();
            void pending.refetch();
          }}
        />
      )}
      {permissions.canReadAttendance && !days.isError && !pending.isError && (
        <div className={cn(card, 'flex flex-wrap items-center gap-3 py-[14px]')}>
          <ClipboardPen aria-hidden className="size-[18px] flex-none text-brand-600" />
          <div className="min-w-[200px] flex-1">
            <p className="text-input font-bold text-ink">{t('fieldWork.attendance.todayTitle')}</p>
            <p className="mt-0.5 text-[11.5px] text-subtle">
              {days.isPending
                ? t('common.states.loading')
                : !todayRecord
                  ? t('fieldWork.attendance.todayEmpty')
                  : todayRecord.staffIds.length === 0 && todayRecord.crews.length === 0
                    ? t('fieldWork.attendance.todayNobody', { who: todayRecord.updatedByName })
                    : t('fieldWork.attendance.todayFilled', {
                        staff: todayRecord.staffIds.length,
                        crews: crewList(todayRecord.crews) || '—',
                        who: todayRecord.updatedByName,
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

      {permissions.canReadAttendanceReport && (
        <>
          <div className="flex flex-wrap items-center gap-[10px]">
            <label htmlFor="attendance-month" className="text-compact font-semibold text-ink-2">
              {t('fieldWork.attendance.month')}
            </label>
            <input
              id="attendance-month"
              type="month"
              value={month}
              // Browsers without a month picker show a text field: only a whole YYYY-MM is sent.
              onChange={(event) => MONTH.test(event.target.value) && setMonth(event.target.value)}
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
              personName={lookups.personName}
              onStaff={(row) => setStaffOf({ row, month: report.data.month })}
            />
          )}
        </>
      )}

      {isDialogOpen && records && (
        <AttendanceDialog
          farmId={farmId}
          lookups={lookups}
          records={records}
          today={today}
          windowStart={windowStart}
          canApprove={permissions.canApproveAttendance}
          initialDay={lastDay}
          onDayChange={setLastDay}
          onClose={() => setDialogOpen(false)}
        />
      )}
      {staffOf && (
        <StaffMonthDialog
          staff={staffOf.row}
          month={staffOf.month}
          lookups={lookups}
          onClose={() => setStaffOf(null)}
          onOpenEntry={(id) => {
            setStaffOf(null);
            onOpenEntry(id);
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
  onStaff,
}: {
  report: AttendanceReport;
  label: (categoryId: string) => string;
  genderLabel: (gender: 'MALE' | 'FEMALE' | null) => string;
  crewList: (crews: AttendanceReport['days'][number]['workedCrews']) => string;
  personName: (id: string) => string;
  onStaff: (row: StaffRow) => void;
}) {
  const { t } = useTranslation();
  const names = (ids: string[]) => ids.map(personName).join(', ');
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
              {row.name}
            </span>
            <span className="flex-none text-[11.5px] text-subtle">
              {row.position ?? t('fieldWork.detail.monthly')}
            </span>
            {row.cameDays > 0 && (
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
            {row.unassignedDays > 0 && (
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
        {report.crews.map((row) => (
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
                list: row.idle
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
  month,
  lookups,
  onClose,
  onOpenEntry,
}: {
  staff: StaffRow;
  month: string;
  lookups: FieldWorkLookups;
  onClose: () => void;
  onOpenEntry: (entryId: string) => void;
}) {
  const { t } = useTranslation();
  const [year, monthNo] = month.split('-').map(Number);
  // Calendar layout only: the cells of the month; their state comes from the report.
  const length = new Date(year ?? 0, monthNo ?? 0, 0).getDate();
  const cells = Array.from({ length }, (_, index) => {
    const iso = `${month}-${String(index + 1).padStart(2, '0')}`;
    const state = staff.days.find((item) => item.day === iso);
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
      width="large"
      variant="confirm"
      title={staff.name}
      description={t('fieldWork.attendance.staffMonthNote')}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t('common.actions.close')}
        </Button>
      }
    >
      <div className="mb-1.5 flex flex-wrap gap-1">
        {cells.map((cell) => (
          <span
            key={cell.day}
            role="img"
            aria-label={`${String(cell.day)}: ${t(`fieldWork.attendance.cell.${cell.kind}`)}`}
            title={t(`fieldWork.attendance.cell.${cell.kind}`)}
            className={cn(
              'flex size-8 flex-none items-center justify-center rounded-[8px] text-[11px] font-bold tnum',
              cellClass[cell.kind],
            )}
          >
            {cell.day}
          </span>
        ))}
      </div>
      <p className="mb-3 text-caption leading-[1.6] text-subtle">
        {t('fieldWork.attendance.legend')}
      </p>
      {staff.entries.length === 0 && (
        <p className="py-2 text-compact text-muted">{t('fieldWork.attendance.staffEmpty')}</p>
      )}
      {staff.entries.map((entry) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => onOpenEntry(entry.id)}
          className="flex min-h-11 w-full items-center gap-[10px] border-t border-divider px-1 py-[10px] text-start hover:bg-canvas"
        >
          <span className="flex-none text-compact text-muted tnum">
            {formatDate(entry.businessDate)}
          </span>
          <span className="flex-none text-compact font-semibold text-ink">{entry.docNo}</span>
          <span className="min-w-0 flex-1 text-compact text-ink-2">
            {lookups.taskName(entry.taskTypeId)} —{' '}
            {lookups.parcelName(entry.parcelId, entry.parcelNo)}
          </span>
          <ChevronRight aria-hidden className="size-[14px] flex-none text-disabled" />
        </button>
      ))}
    </Modal>
  );
}
