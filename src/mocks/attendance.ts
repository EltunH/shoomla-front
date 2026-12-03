import i18n from 'i18next';
import type { ApiSchemas } from '@/shared/api/contract';
import type { WorkEntryRecord as WorkEntry } from './fieldWork';
import { todayIso } from '@/features/plantings';
import { formatDate } from '@/shared/lib/format';
import { isLive } from './db';
import { EMPLOYEES, recordNames, staffName, staffNameOf, WORKER_CATEGORIES } from './fieldWork';

// N2 attendance days and the monthly sheet, reproduced for the mock only (PF F-11, F-s..F-u; prototype joins
// P:14340-14458, AN-60). App code never computes these figures.

/**
 * A stored attendance day (the mock's own type, D-g1): the backend's fields plus what the mock keeps for its extras -
 * the names the record took when written (AN-280), the writer's and the approver's names (AN-298, AN-299) and the
 * approver's user id (`approvedBy` of the answer).
 */
export type AttendanceDayRecord = {
  id: string;
  farmId: string;
  day: string;
  staffIds: string[];
  crews: { categoryId: string; gender: 'MALE' | 'FEMALE' | null; count: number }[];
  names: Record<string, string>;
  note: string | null;
  status: 'CONFIRMED' | 'PENDING';
  updatedByName: string;
  updatedAt: string;
  approvedByName: string | null;
  approvedAt: string | null;
  /** The approver's user id; a record a test writes without it answers null. */
  approvedById?: string | null;
  createdAt?: string;
};

/**
 * The answer row: openapi `AttendanceDayResponseDTO` plus the mock extras `names`, `updatedByName`, `approvedByName`
 * (BR-22 / AN-298 / AN-299; the backend has the approver's id only and no writer at all).
 */
export const servedDay = (record: AttendanceDayRecord) => ({
  id: record.id,
  createdAt: record.createdAt ?? record.updatedAt,
  updatedAt: record.updatedAt,
  farmId: record.farmId,
  day: record.day,
  staffIds: record.staffIds,
  crews: record.crews,
  note: record.note,
  status: record.status,
  approvedBy: record.approvedById ?? null,
  approvedAt: record.approvedAt,
  names: record.names,
  updatedByName: record.updatedByName,
  approvedByName: record.approvedByName,
});

const category = (key: string) => `wc-f1-${key}`;

function day(
  date: string,
  staffIds: string[],
  crews: AttendanceDayRecord['crews'],
  status: AttendanceDayRecord['status'] = 'CONFIRMED',
  updatedByName = 'Elşən Quliyev',
): AttendanceDayRecord {
  return {
    id: `att-f1-${date}`,
    farmId: 'f1',
    day: date,
    staffIds,
    crews,
    names: recordNames(
      crews.map((crew) => crew.categoryId),
      staffIds,
    ),
    note: null,
    status,
    updatedByName,
    updatedAt: `${date}T07:30:00.000Z`,
    approvedByName: status === 'CONFIRMED' ? 'Elçin Şəfa' : null,
    // Never after the seed's own time: the journal reads it as a row (gate LG R2-1; today's day is approved at 09:00Z
    // or, earlier in the day, now).
    approvedAt:
      status === 'CONFIRMED'
        ? new Date(Math.min(Date.parse(`${date}T09:00:00.000Z`), Date.now())).toISOString()
        : null,
    approvedById: status === 'CONFIRMED' ? 'u-owner' : null,
  };
}

/**
 * October 2026 for f1: 20.10 more harvesters at work than came (over), 25.10 one staff member came but was not
 * assigned, 26.10 a past-day record by the Operator still waits for the Sahib (PENDING) and its crew stayed idle.
 * September 2026 (the tabel file, S3 B20b): 05.09 a note with «;» and «"», 12.09 a «nobody came» record.
 */
export function seedAttendanceDays(): AttendanceDayRecord[] {
  return [
    {
      ...day(
        '2026-09-05',
        ['emp-f1-1', 'emp-f1-2'],
        [{ categoryId: category('hemyeli'), gender: 'FEMALE', count: 2 }],
      ),
      note: 'Yağış; "yarım gün"',
    },
    day('2026-09-12', [], []),
    day('2026-10-20', [], [{ categoryId: category('hemyeli'), gender: 'MALE', count: 6 }]),
    day('2026-10-22', ['emp-f1-1', 'emp-f1-2'], []),
    day(
      '2026-10-25',
      ['emp-f1-1'],
      [
        { categoryId: category('hemyeli'), gender: 'MALE', count: 3 },
        { categoryId: category('goyler'), gender: 'MALE', count: 2 },
      ],
    ),
    day(
      '2026-10-26',
      [],
      [{ categoryId: category('hemyeli'), gender: 'MALE', count: 3 }],
      'PENDING',
      'Rəşad Hüseynov',
    ),
    // Today on both farms: everyone came, 20 of each day-wage category (the plan's N2 gate, FW-12).
    ...['f1', 'f2'].map((farmId) => ({
      ...day(
        todayIso(),
        EMPLOYEES.filter((person) => person.farmId === farmId && person.active).map(
          (person) => person.id,
        ),
        WORKER_CATEGORIES.filter((item) => item.farmId === farmId && item.active).map((item) => ({
          categoryId: item.id,
          gender: 'MALE' as const,
          count: 20,
        })),
      ),
      id: `att-${farmId}-today`,
      farmId,
    })),
  ];
}

/**
 * The month sheet file «Davamiyyət tabeli» (`tabel`, P:14259-14263, AN-164): the attendance records of the month in
 * scope, oldest day first (a stable sort by the day only); per record a row for each staff name, then one for each
 * day-wage line. A «nobody came» record writes no row. Azerbaijani cells whatever the screen language; no money column.
 */
export function tabelCsvRows(
  farms: readonly { id: string; name: string }[],
  days: readonly AttendanceDayRecord[],
  month: string,
) {
  const az = i18n.getFixedT('az');
  const body = days
    .filter((item) => item.day.startsWith(month) && farms.some((farm) => farm.id === item.farmId))
    .toSorted((a, b) => a.day.localeCompare(b.day))
    .flatMap((item) => {
      const head = [
        formatDate(item.day),
        farms.find((farm) => farm.id === item.farmId)?.name ?? '',
      ];
      const tail = [
        item.status === 'PENDING' ? 'təsdiq gözləyir' : 'qüvvədə',
        item.updatedByName,
        item.note ?? '',
      ];
      return [
        ...item.staffIds.map((id) => [
          ...head,
          'Aylıq işçi',
          staffNameOf(id) ?? '—',
          '',
          '1',
          ...tail,
        ]),
        ...item.crews.map((crew) => [
          ...head,
          'Günəmuzd',
          WORKER_CATEGORIES.find((category) => category.id === crew.categoryId)?.name ?? '—',
          crew.gender ? az(`fieldWork.gender.${crew.gender}`) : az('fieldWork.attendance.noGender'),
          String(crew.count),
          ...tail,
        ]),
      ];
    });
  return [
    ['Tarix', 'Bağ', 'Növ', 'Ad / kateqoriya', 'Cins', 'Say', 'Status', 'Yazan', 'Qeyd'],
    ...body,
  ];
}

type Gap = { categoryId: string; came: number; worked: number; difference: number };
type CrewCount = { categoryId: string; gender: 'MALE' | 'FEMALE' | null; count: number };
type CrewRow = {
  categoryId: string;
  gender: 'MALE' | 'FEMALE' | null;
  headDays: number;
  earned: number;
};

/**
 * The sheet's answer: openapi `AttendanceResponseDTO` plus the BR-47 extras (AN-60, AN-275): the record names; per
 * staff row the name, position, driver mark, came / unassigned days, the day calendar (`dayMarks`) and the line list
 * (`lines`); per day the attendance record (`came`), the unassigned staff and the idle / over gaps. `earned` is left
 * out for a role without the finance read (openapi `DayWageAttendanceDTO.earned?`).
 */
export type AttendanceSheet = Omit<ApiSchemas['AttendanceResponseDTO'], 'staff' | 'days'> & {
  names: Record<string, string>;
  staff: (ApiSchemas['StaffAttendanceDTO'] & {
    name: string;
    position: string | null;
    isDriver: boolean;
    cameDays: number;
    unassignedDays: number;
    dayMarks: { day: string; came: boolean; worked: boolean }[];
    lines: {
      id: string;
      farmId: string;
      docNo: string;
      businessDate: string;
      taskTypeId: string;
      taskName: string | null;
      parcelId: string | null;
      parcelNo: number | null;
    }[];
  })[];
  days: (ApiSchemas['AttendanceDayDTO'] & {
    came: { staffIds: string[]; crews: CrewCount[] } | null;
    unassignedStaffIds: string[];
    idle: Gap[];
    over: Gap[];
  })[];
};

const isDone = (entry: WorkEntry) => entry.status === 'COMPLETED' || entry.status === 'PARTIAL';

/** Adds a crew line into a category + gender bucket list. */
function addCrew(list: CrewCount[], line: CrewCount) {
  const found = list.find(
    (item) => item.categoryId === line.categoryId && item.gender === line.gender,
  );
  if (found) found.count += line.count;
  else list.push({ ...line });
}

/** Largest-remainder split of `total` by integer weights (3.00 (e)). */
function splitByWeight(total: number, weights: number[]): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  if (sum === 0) return weights.map(() => 0);
  const raw = weights.map((weight) => (total * weight) / sum);
  const base = raw.map(Math.floor);
  let rest = total - base.reduce((acc, value) => acc + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const { index } of order) {
    if (rest <= 0) break;
    base[index] = (base[index] ?? 0) + 1;
    rest -= 1;
  }
  return base;
}

/**
 * The monthly sheet as the backend derives it; money is masked for roles without finance read. Several orchards
 * («Bütün bağlar», AN-151): their staff in one list, a day one row, a day-wage category one bucket by its name (the
 * prototype keys them by name, P:14541-14543, P:14617).
 */
export function attendanceReport(
  farmIds: string[],
  month: string,
  entries: WorkEntry[],
  days: AttendanceDayRecord[],
  seesMoney: boolean,
): AttendanceSheet {
  const done = entries.filter(
    (entry) =>
      farmIds.includes(entry.farmId) && isDone(entry) && entry.businessDate.startsWith(month),
  );
  const records = days.filter(
    (item) => farmIds.includes(item.farmId) && item.day.startsWith(month),
  );
  // The first orchard's category of that name stands for every orchard's one.
  const canon = (categoryId: string) => {
    const name = WORKER_CATEGORIES.find((item) => item.id === categoryId)?.name;
    return (
      WORKER_CATEGORIES.find((item) => item.name === name && farmIds.includes(item.farmId))?.id ??
      categoryId
    );
  };

  // Daily crews count once per plan and day (PF F-11: a fan-out over N parcels is one person-day).
  const plans = new Map<string, WorkEntry[]>();
  for (const entry of done) plans.set(entry.planId, [...(plans.get(entry.planId) ?? []), entry]);

  const crewRows: CrewRow[] = [];
  const workedCrewsByDay = new Map<string, CrewCount[]>();
  for (const lines of plans.values()) {
    const first = lines[0];
    if (!first) continue;
    // Earned = the completed lines' shares, split over the crew lines by head × rate (cancelled shares not counted).
    const earned = lines.reduce((sum, line) => sum + (line.wageShare ?? 0), 0);
    const parts = splitByWeight(
      earned,
      first.crew.map((line) => line.total ?? 0),
    );
    first.crew.forEach((line, index) => {
      const categoryId = canon(line.categoryId);
      const row = crewRows.find(
        (item) => item.categoryId === categoryId && item.gender === line.gender,
      );
      if (row) {
        row.headDays += line.headcount;
        row.earned += parts[index] ?? 0;
      } else {
        crewRows.push({
          categoryId,
          gender: line.gender,
          headDays: line.headcount,
          earned: parts[index] ?? 0,
        });
      }
      const dayList = workedCrewsByDay.get(first.businessDate) ?? [];
      addCrew(dayList, { categoryId, gender: line.gender, count: line.headcount });
      workedCrewsByDay.set(first.businessDate, dayList);
    });
  }

  // A person works on a completed line as an attendee or as the driver of its machine (P:14533-14540, AN-275); one
  // line counts once per person even when both (owner Q395 a; the prototype counts it twice). The day rows read the
  // same set, so a driver who came and drove is not unassigned (Q404).
  const worksOn = (entry: WorkEntry, id: string) =>
    entry.attendeeIds.includes(id) || entry.driverId === id;
  const workedStaff = (date: string) =>
    new Set(
      done
        .filter((entry) => entry.businessDate === date)
        .flatMap((entry) => [...entry.attendeeIds, ...(entry.driverId ? [entry.driverId] : [])]),
    );

  // Every live person of the scope: a leaver or a switched-off person keeps the row (P:14533-14540, only the dialog
  // picker drops them); a deleted one leaves (B3).
  const staff = EMPLOYEES.filter((item) => farmIds.includes(item.farmId) && isLive(item)).map(
    (person) => {
      const mine = done.filter((entry) => worksOn(entry, person.id));
      const workedDays = new Set(mine.map((entry) => entry.businessDate));
      const cameDays = new Set(
        records.filter((item) => item.staffIds.includes(person.id)).map((item) => item.day),
      );
      const allDays = [...new Set([...workedDays, ...cameDays])].sort();
      return {
        employeeId: person.id,
        days: workedDays.size,
        entries: mine.length,
        name: staffName(person),
        position: person.position,
        isDriver: person.isDriver,
        cameDays: cameDays.size,
        unassignedDays: [...cameDays].filter((date) => !workedDays.has(date)).length,
        dayMarks: allDays.map((date) => ({
          day: date,
          came: cameDays.has(date),
          worked: workedDays.has(date),
        })),
        lines: mine
          .sort((a, b) => b.businessDate.localeCompare(a.businessDate))
          .map((entry) => ({
            id: entry.id,
            farmId: entry.farmId,
            docNo: entry.docNo,
            businessDate: entry.businessDate,
            taskTypeId: entry.taskTypeId,
            taskName: entry.taskName,
            parcelId: entry.parcelId,
            parcelNo: entry.parcelNo,
          })),
      };
    },
  );

  const dates = [
    ...new Set([...done.map((entry) => entry.businessDate), ...records.map((item) => item.day)]),
  ].sort((a, b) => b.localeCompare(a));
  const reportDays = dates.map((date) => {
    // One row per day: the records of every orchard of that day merged (P:14617).
    const dayRecords = records.filter((item) => item.day === date);
    const record = dayRecords.length
      ? {
          staffIds: dayRecords.flatMap((item) => item.staffIds),
          crews: dayRecords.flatMap((item) => item.crews),
        }
      : null;
    const workedCrews = workedCrewsByDay.get(date) ?? [];
    const worked = workedStaff(date);
    const cameCrews: CrewCount[] = [];
    for (const crew of record?.crews ?? []) {
      addCrew(cameCrews, { ...crew, categoryId: canon(crew.categoryId) });
    }
    const idle: Gap[] = [];
    const over: Gap[] = [];
    if (record) {
      const total = (list: CrewCount[], id: string) =>
        list.filter((item) => item.categoryId === id).reduce((sum, item) => sum + item.count, 0);
      const categories = [
        ...new Set([...cameCrews, ...workedCrews].map((item) => item.categoryId)),
      ].sort();
      for (const id of categories) {
        const came = total(cameCrews, id);
        const work = total(workedCrews, id);
        if (came > work) idle.push({ categoryId: id, came, worked: work, difference: came - work });
        if (work > came) over.push({ categoryId: id, came, worked: work, difference: work - came });
      }
    }
    return {
      date,
      employeeIds: [...worked].sort(),
      dayWage: workedCrews.map(({ count, ...crew }) => ({ ...crew, heads: count })),
      came: record ? { staffIds: record.staffIds, crews: cameCrews } : null,
      unassignedStaffIds: (record?.staffIds ?? []).filter((id) => !worked.has(id)),
      idle,
      over,
    };
  });

  // Every staff and category id the sheet names, by the name its records stored (AN-280).
  const named = [...done, ...records].reduce<Record<string, string>>(
    (all, item) => ({ ...all, ...item.names }),
    {},
  );
  return {
    month,
    names: named,
    staff: staff.sort((a, b) => b.days - a.days),
    dayWage: crewRows.map(({ earned, ...row }) => (seesMoney ? { ...row, earned } : row)),
    days: reportDays,
  };
}
