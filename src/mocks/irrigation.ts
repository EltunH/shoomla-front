// «Suvarma & Göllər» journal store of the mock backend (IR1; backend `main` cdf4568, W12 T-12.3 .. T-12.5): the module's
// irrigation logs (`irrigation_logs`). The work facts are the completed field-work lines with water (`db.workEntries`),
// as the backend's `irrigation_facts` reads them. Mock only: the app formats what the handlers answer.

/** One `irrigation_logs` row as the mock keeps it (the `IrrigationLogResponseDTO` keys without `sameDay`). */
export type IrrigationLogRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  parcelId: string;
  parcelNo: number | null;
  irrigatedOn: string;
  hoursMilli: number;
  lakeId: string | null;
  responsibleUserId: string | null;
  responsibleEmployeeId: string | null;
  /** AN-325 (mock extra): the responsible person's name as written. */
  responsibleName: string | null;
  note: string | null;
  createdById: string | null;
  cancelledAt: string | null;
  cancelledById: string | null;
  cancelReason: string | null;
};

const STAMP = '2026-11-20T09:00:00.000Z';

const log = (
  seed: Pick<IrrigationLogRecord, 'id' | 'farmId' | 'parcelId' | 'irrigatedOn' | 'hoursMilli'> &
    Partial<IrrigationLogRecord>,
): IrrigationLogRecord => ({
  createdAt: STAMP,
  updatedAt: STAMP,
  parcelNo: null,
  lakeId: null,
  responsibleUserId: null,
  responsibleEmployeeId: null,
  responsibleName: null,
  note: null,
  createdById: 'u-owner',
  cancelledAt: null,
  cancelledById: null,
  cancelReason: null,
  ...seed,
});

/**
 * The seed (the prototype's journal kinds, P:10384: a log with a lake, one with a note, a cancelled one): on kvartals
 * whose «Bu sezon su» no other test reads (f1k1 / f1k2 stay as the land tests pin them; the cancelled log counts in no
 * sum). The farm «Test Bağı» (yeni@) has none: the empty journal.
 */
export function seedIrrigationLogs(): IrrigationLogRecord[] {
  return [
    log({
      id: 'il-f1-1',
      farmId: 'f1',
      parcelId: 'f1k3',
      parcelNo: 3,
      irrigatedOn: '2026-11-20',
      hoursMilli: 2_500,
      lakeId: 'lake-f1-2',
      responsibleUserId: 'u-owner',
      responsibleName: 'Elçin Şəfa',
    }),
    log({
      id: 'il-f1-2',
      farmId: 'f1',
      parcelId: 'f1k4',
      parcelNo: 1,
      irrigatedOn: '2026-10-19',
      hoursMilli: 2_000,
      responsibleEmployeeId: 'emp-f1-1',
      responsibleName: 'Elşən Quliyev',
      note: 'Test',
    }),
    log({
      id: 'il-f1-3',
      farmId: 'f1',
      parcelId: 'f1k1',
      parcelNo: 1,
      irrigatedOn: '2026-09-29',
      hoursMilli: 2_000,
      responsibleUserId: 'u-owner',
      responsibleName: 'Elçin Şəfa',
      cancelledAt: '2026-09-30T10:00:00.000Z',
      cancelledById: 'u-owner',
      cancelReason: 'Test',
    }),
    log({
      id: 'il-f2-1',
      farmId: 'f2',
      parcelId: 'f2k1',
      parcelNo: 1,
      irrigatedOn: '2026-11-10',
      hoursMilli: 3_000,
      responsibleEmployeeId: 'emp-f2-1',
      responsibleName: 'Vasif Məmmədov',
    }),
  ];
}

/**
 * One `irrigation_plans` row as the mock keeps it (IR2, backend `irrigation-plan.entity.ts`): the stored keys only; the
 * state, the next day and the missed day are derived on each read (the handler's `stateOf`, `irrigation_plan_states`).
 */
export type IrrigationPlanRecord = {
  id: string;
  clientUuid: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  parcelId: string;
  parcelNo: number | null;
  everyDays: number;
  hoursMilli: number;
  startOn: string;
  endOn: string | null;
  note: string | null;
  status: 'ACTIVE' | 'ENDED';
  createdById: string | null;
  endedOn: string | null;
  endedAt: string | null;
  endedById: string | null;
  endReason: string | null;
  archivedAt: string | null;
};

/** The mock's local day moved by whole days (the farm's today, as the handlers read it). */
function dayFromToday(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const plan = (
  seed: Pick<
    IrrigationPlanRecord,
    'id' | 'farmId' | 'parcelId' | 'parcelNo' | 'everyDays' | 'hoursMilli' | 'startOn'
  > &
    Partial<IrrigationPlanRecord>,
): IrrigationPlanRecord => ({
  clientUuid: `seed-${seed.id}`,
  createdAt: '2026-10-19T15:36:00.000Z',
  updatedAt: '2026-10-19T15:36:00.000Z',
  endOn: null,
  note: null,
  status: 'ACTIVE',
  createdById: 'u-owner',
  endedOn: null,
  endedAt: null,
  endedById: null,
  endReason: null,
  archivedAt: null,
  ...seed,
});

/**
 * The schedules of every state the prototype shows (P:10347, live `irr-proto-*.txt` QA-SEZON / Quba), dated from today so
 * each keeps its state: due today (no water yet), waiting and late since its start («Gecikib»), starting later, past its
 * last day, ended by its author with a reason; one on «Üzüm» (f2). «Test Bağı» (yeni@) has none: the empty tab.
 */
export function seedIrrigationPlans(): IrrigationPlanRecord[] {
  return [
    plan({
      id: 'ip-f1-due',
      farmId: 'f1',
      parcelId: 'f1k1',
      parcelNo: 1,
      everyDays: 1,
      hoursMilli: 2_500,
      startOn: dayFromToday(0),
    }),
    plan({
      id: 'ip-f1-late',
      farmId: 'f1',
      parcelId: 'f1k2',
      parcelNo: 2,
      everyDays: 7,
      hoursMilli: 6_000,
      startOn: dayFromToday(-5),
      endOn: dayFromToday(30),
      createdById: 'u-op',
    }),
    plan({
      id: 'ip-f1-future',
      farmId: 'f1',
      parcelId: 'f1k3',
      parcelNo: 3,
      everyDays: 3,
      hoursMilli: 4_000,
      startOn: dayFromToday(2),
      note: 'gələcək',
    }),
    plan({
      id: 'ip-f1-expired',
      farmId: 'f1',
      parcelId: 'f1k1',
      parcelNo: 1,
      everyDays: 1,
      hoursMilli: 2_000,
      startOn: dayFromToday(-45),
      endOn: dayFromToday(-42),
      note: 'Test ucundur',
    }),
    plan({
      id: 'ip-f1-ended',
      farmId: 'f1',
      parcelId: 'f1k4',
      parcelNo: 1,
      everyDays: 3,
      hoursMilli: 4_500,
      startOn: dayFromToday(-20),
      status: 'ENDED',
      endedOn: dayFromToday(-3),
      endedAt: '2026-11-28T08:15:00.000Z',
      endedById: 'u-owner',
      endReason: 'yağış başladı',
    }),
    plan({
      id: 'ip-f2-future',
      farmId: 'f2',
      parcelId: 'f2k1',
      parcelNo: 1,
      everyDays: 2,
      hoursMilli: 3_000,
      startOn: dayFromToday(1),
    }),
  ];
}
