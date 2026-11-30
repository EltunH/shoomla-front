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
    }),
    log({
      id: 'il-f1-2',
      farmId: 'f1',
      parcelId: 'f1k4',
      parcelNo: 1,
      irrigatedOn: '2026-10-19',
      hoursMilli: 2_000,
      responsibleEmployeeId: 'emp-f1-1',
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
    }),
  ];
}
