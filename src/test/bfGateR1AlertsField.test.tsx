import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { writeMove } from '@/mocks/fuel';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { materialOf } from '@/mocks/materials';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// BF gate round 1, G-15 .. G-20 (docs/inventory/gates/bf-group.md «bf2c-alerts-field-land.md», «bf2d-alerts-stock-
// machinery.md»): the field, land, tara and tank alerts are derived on read from the mock's own data (map `Alerts
// Logic.md` §3, P:14765 «həll olunan özü itir»), so a row equals the module read the same mock serves and solving the
// cause drops the row and the summary count.

const v1 = `${env.apiBaseUrl}/v1`;
type Row = Record<string, unknown> & { code: string; farmId: string; severity: string };
type Json = { data?: unknown; error?: { code: string } };

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, json: (await response.json()) as Json };
}
const get = async <T,>(path: string, email = 'sahib@shoomla.az') =>
  (await send(email, 'GET', path)).json.data as T;
const alerts = (farmId = 'f1', email = 'sahib@shoomla.az') =>
  get<Row[]>(`/alerts?farmId=${farmId}&limit=100`, email);
const total = async (farmId = 'f1') =>
  (await get<{ total: number }>(`/alerts/summary?farmId=${farmId}`)).total;
const of = (rows: Row[], ...codes: string[]) => rows.filter((row) => codes.includes(row.code));
const today = () => todayIso();

/** The rows card read of every live parcel of a farm: parcel → empty rows (`/parcels/:id/row-list`, AN-19). */
async function emptyRows(farmId: string, email = 'sahib@shoomla.az') {
  const out: Record<string, number> = {};
  for (const parcel of db.parcels.filter(
    (item) => item.farmId === farmId && item.status === 'ACTIVE',
  )) {
    const list = await get<{ emptyRowCount: number }>(
      `/parcels/${parcel.id}/row-list?farmId=${farmId}`,
      email,
    );
    if (list.emptyRowCount > 0) out[parcel.id] = list.emptyRowCount;
  }
  return out;
}
const unplanted = (rows: Row[]) =>
  Object.fromEntries(
    of(rows, 'rows_unplanted').map((row) => [row.parcelId as string, row.rowsUnplanted]),
  );

describe('G-15: «N cərgə sortsuz» per kvartal from the rows card read (P:14758-14759)', () => {
  test('f1, f2: a row per parcel with empty rows, its count the read’s `emptyRowCount` (f1k4 none, f2k4 20)', async () => {
    for (const farmId of ['f1', 'f2']) {
      const read = await emptyRows(farmId);
      expect(unplanted(await alerts(farmId))).toEqual(read);
    }
    expect(unplanted(await alerts('f1')).f1k4).toBeUndefined();
    expect(unplanted(await alerts('f2')).f2k4).toBe(20);
  });

  test('sezon@ «Sezon Bağı» (f4): every kvartal with empty rows has its row', async () => {
    const read = await emptyRows('f4', 'sezon@shoomla.az');
    expect(Object.keys(read).length).toBeGreaterThan(0);
    expect(unplanted(await alerts('f4', 'sezon@shoomla.az'))).toEqual(read);
  });

  test('planting the empty rows drops the row and the summary count', async () => {
    const rows = await get<{ rows: { row: number; state: string }[] }>(
      '/parcels/f2k4/row-list?farmId=f2',
    );
    const empty = rows.rows.filter((row) => row.state === 'EMPTY').map((row) => row.row);
    const before = await total('f2');
    const base = db.plantings.find((item) => item.parcelId === 'f2k4') ?? db.plantings[0]!;
    db.plantings.push({
      ...base,
      id: 'planting-gate-g15',
      parcelId: 'f2k4',
      sectionIndex: null,
      rowRanges: empty.map((row) => ({ ...base.rowRanges[0]!, fromRow: row, toRow: row })),
    });
    expect(
      (await get<{ emptyRowCount: number }>('/parcels/f2k4/row-list?farmId=f2')).emptyRowCount,
    ).toBe(0);
    expect(unplanted(await alerts('f2')).f2k4).toBeUndefined();
    expect(await total('f2')).toBe(before - 1);
  });
});

describe('G-16: the attendance rows from the attendance records (P:14648-14650, P:14672-14673)', () => {
  test('attendance_pending: the PENDING records of `/attendance-days`, the oldest day and its writer', async () => {
    const days = await get<{ day: string; status: string }[]>(
      '/attendance-days?farmId=f1&limit=100',
    );
    const pending = days
      .filter((item) => item.status === 'PENDING')
      .toSorted((a, b) => a.day.localeCompare(b.day));
    expect(pending.map((item) => item.day)).toEqual(['2026-10-26']);
    expect(of(await alerts(), 'attendance_pending')).toEqual([
      expect.objectContaining({
        businessDate: pending[0]!.day,
        count: pending.length,
        userName: db.attendanceDays.find(
          (item) => item.farmId === 'f1' && item.status === 'PENDING',
        )!.updatedByName,
      }),
    ]);
  });

  test('approving the pending day drops attendance_pending and the summary count', async () => {
    const before = await total();
    const approved = await send('sahib@shoomla.az', 'POST', '/attendance-days/2026-10-26/approve', {
      farmId: 'f1',
      updatedAt: db.attendanceDays.find(
        (item) => item.farmId === 'f1' && item.day === '2026-10-26',
      )!.updatedAt,
    });
    expect(approved.status).toBe(200);
    expect(of(await alerts(), 'attendance_pending')).toEqual([]);
    expect(await total()).toBe(before - 1);
  });

  test('attendance_unassigned_today: today’s `unassignedStaffIds` of the attendance sheet', async () => {
    const sheet = await get<{ days: { date: string; unassignedStaffIds: string[] }[] }>(
      `/work-entries/attendance?farmId=f1&month=${today().slice(0, 7)}`,
    );
    const ids = sheet.days.find((item) => item.date === today())!.unassignedStaffIds;
    expect(ids.length).toBe(4);
    expect(of(await alerts(), 'attendance_unassigned_today')).toEqual([
      expect.objectContaining({ businessDate: today(), employeeIds: ids }),
    ]);
  });

  test('a completed work of today with them drops attendance_unassigned_today', async () => {
    const sheet = await get<{ days: { date: string; unassignedStaffIds: string[] }[] }>(
      `/work-entries/attendance?farmId=f1&month=${today().slice(0, 7)}`,
    );
    const ids = sheet.days.find((item) => item.date === today())!.unassignedStaffIds;
    const before = await total();
    const base = db.workEntries.find(
      (item) => item.farmId === 'f1' && item.status === 'COMPLETED',
    )!;
    db.workEntries.push({
      ...base,
      id: 'we-gate-g16',
      businessDate: today(),
      attendeeIds: ids,
      belowNorm: null,
      doseDeviation: null,
      // No owed wage: on f1's pay weekday (Friday, `payDay` 5) a wage line of today adds wage_payday_today.
      wageStatus: null,
    });
    expect(of(await alerts(), 'attendance_unassigned_today')).toEqual([]);
    expect(await total()).toBe(before - 1);
  });
});

/** A completed copy of Sİ-019 (1 L Topaz 100 EC on f1k3, a TANK parcel) on `date`. */
function spray(date: string) {
  const base = db.workEntries.find((item) => item.docNo === 'Sİ-019')!;
  const copy = {
    ...base,
    id: 'we-gate-g17',
    docNo: 'Sİ-900',
    businessDate: date,
    doseDeviation: null,
    belowNorm: null,
    // No owed wage: on f1's pay weekday (Friday, `payDay` 5) a wage line of today adds wage_payday_today.
    wageStatus: null,
  };
  db.workEntries.push(copy);
  return copy;
}
const WINDOWS = ['phi_window', 'rei_hand_window', 'rei_machine_window', 'wash_window'];

describe('G-17: PHI, re-entry and wash windows from the completed sprays (P:14680-14698)', () => {
  test('the seed: no spray window is open on f1 (the last Topaz on 21.10), no phi_sold', async () => {
    expect(of(await alerts(), ...WINDOWS, 'phi_sold')).toEqual([]);
  });

  test('a spray today: one row per kind, safe from the spray day + the preparation’s days', async () => {
    const before = await total();
    spray(today());
    const topaz = materialOf('mat-f1-topaz')!;
    const rows = of(await alerts(), ...WINDOWS);
    const expected = {
      phi_window: addDaysIso(today(), topaz.phiDays!),
      rei_hand_window: addDaysIso(today(), topaz.reEntryHandDays!),
      rei_machine_window: addDaysIso(today(), topaz.reEntryMachineDays!),
      wash_window: addDaysIso(today(), Math.max(1, Math.ceil(topaz.washHours! / 24))),
    };
    expect(Object.fromEntries(rows.map((row) => [row.code, row.safeOn]))).toEqual(expected);
    for (const row of rows) {
      expect(row).toMatchObject({ parcelId: 'f1k3', materialId: 'mat-f1-topaz' });
    }
    expect(await total()).toBe(before + 4);
  });

  test('a window that has ended drops its row; a cancelled spray drops every row', async () => {
    const entry = spray(addDaysIso(today(), -5));
    // Hand 7 days and PHI 14 still run; machine 3 days and wash 1 day are over.
    expect(of(await alerts(), ...WINDOWS).map((row) => row.code)).toEqual([
      'phi_window',
      'rei_hand_window',
    ]);
    entry.status = 'CANCELLED';
    expect(of(await alerts(), ...WINDOWS)).toEqual([]);
  });

  test('a DRIP kvartal has no wash wait (P:14694)', async () => {
    const parcel = db.parcels.find((item) => item.id === 'f1k3')!;
    parcel.irrigation = 'DRIP';
    spray(today());
    expect(of(await alerts(), 'wash_window')).toEqual([]);
  });
});

describe('gate BF G-23: an archived kvartal keeps its field and lease signals, not «cərgə sortsuz» (vault 3.13 #15, #22)', () => {
  test('a spray on a kvartal archived later still raises its four windows', async () => {
    spray(today());
    db.parcels.find((item) => item.id === 'f1k3')!.status = 'ARCHIVED';
    expect(of(await alerts(), ...WINDOWS).map((row) => row.parcelId)).toEqual([
      'f1k3',
      'f1k3',
      'f1k3',
      'f1k3',
    ]);
  });

  test('an archived kvartal keeps its lease row and drops its «cərgə sortsuz» row', async () => {
    const lease = of(await alerts('f2'), 'lease_expired', 'lease_expiring')[0]!;
    expect(lease).toBeDefined();
    const rows = Object.keys(unplanted(await alerts('f2')));
    expect(rows.length).toBeGreaterThan(0);
    const parcels = new Set([lease.parcelId as string, rows[0]!]);
    for (const parcel of db.parcels.filter((item) => parcels.has(item.id))) {
      parcel.status = 'ARCHIVED';
    }
    const after = await alerts('f2');
    expect(of(after, lease.code).map((row) => row.parcelId)).toContain(lease.parcelId);
    expect(unplanted(after)[rows[0]!]).toBeUndefined();
  });
});

describe('G-18: a dose row only while the work’s season is open (P:14677-14678)', () => {
  test('closing the f1 Alma season drops Sİ-019 «doza kənarı» and the summary count', async () => {
    const dose = async () => of(await alerts(), 'dose_deviation').map((row) => row.docNo);
    expect(await dose()).toContain('Sİ-019');
    const before = await total();
    const closed = await send('sahib@shoomla.az', 'POST', '/seasons/sz-f1-alma/close', {
      farmId: 'f1',
      endOn: today(),
      reason: 'Mövsüm bitdi',
    });
    expect(closed.status).toBe(200);
    expect(await dose()).not.toContain('Sİ-019');
    expect(await total()).toBeLessThan(before);
  });
});

describe('G-19: «tara N gündür kənarda» from the tara balances (P:14739-14750)', () => {
  type Balance = {
    typeName: string;
    partyId: string | null;
    partyName: string | null;
    balanceMilli: number;
    placeAgeDays?: number | null;
    placeIsWarn?: boolean;
  };
  const balances = () => get<Balance[]>('/tara/balances?farmId=f1&limit=100');

  test('one row per party flagged by the read, its oldest age and what it holds', async () => {
    const warn = (await balances()).filter((row) => row.partyId && row.placeIsWarn);
    const parties = [...new Set(warn.map((row) => row.partyId))];
    expect(parties.length).toBe(2);
    const rows = of(await alerts(), 'tara_out_long');
    expect(
      rows
        .map((row) => ({
          partyId: row.partyId,
          partyName: row.partyName,
          age: row.ageDays,
          names: row.names,
        }))
        .toSorted((a, b) => String(a.partyName).localeCompare(String(b.partyName))),
    ).toEqual(
      parties
        .map((partyId) => {
          const own = warn.filter((row) => row.partyId === partyId);
          return {
            partyId,
            partyName: own[0]!.partyName,
            age: own[0]!.placeAgeDays,
            names: own
              .filter((row) => row.balanceMilli > 4)
              .map((row) => `${String(row.balanceMilli / 1000)} ${row.typeName}`),
          };
        })
        .toSorted((a, b) => String(a.partyName).localeCompare(String(b.partyName))),
    );
  });

  test('a «onlarda qaldı» receipt for a party drops its row and the summary count', async () => {
    const warn = (await balances()).filter(
      (row) => row.partyName === 'Fermer Kooperativi' && row.placeIsWarn,
    );
    expect(warn.length).toBeGreaterThan(0);
    const before = await total();
    const base = db.taraMoves.find((move) => move.kind === 'qaldi')!;
    for (const [index, row] of warn.entries()) {
      db.taraMoves.push({
        ...base,
        id: `TA-${String(900 + index)}`,
        kind: 'qaldi',
        typeId: db.taraTypes.find((type) => type.farmId === 'f1' && type.name === row.typeName)!.id,
        qtyMilli: row.balanceMilli,
        date: today(),
        from: 'p:Fermer Kooperativi',
        to: null,
        depozit: null,
      });
    }
    expect(
      of(await alerts(), 'tara_out_long').some((row) => row.partyName === 'Fermer Kooperativi'),
    ).toBe(false);
    expect(await total()).toBe(before - 1);
  });

  test('a longer warning setting drops every tara row', async () => {
    FARM_SETTINGS.f1!.taraWarnDays = 365;
    expect(of(await alerts(), 'tara_out_long')).toEqual([]);
  });
});

describe('G-20: «yanacaq minimum həddən aşağıdır» from the tank balance (P:14725)', () => {
  const tanks = () =>
    get<{ id: string; leftMilli: number }[]>('/fuel-tanks/options?farmId=f1&limit=100');

  test('the seed: «Ehtiyat çən» holds 1 780 L, over its 100 L minimum: no row', async () => {
    expect((await tanks()).find((tank) => tank.id === 'tk-f1-reserve')?.leftMilli).toBe(1_780_000);
    expect(of(await alerts(), 'fuel_tank_low')).toEqual([]);
  });

  test('issues that take it under the minimum raise the row with the read’s balance; a purchase-back drops it', async () => {
    const before = await total();
    const issue = writeMove(db, {
      farmId: 'f1',
      tankId: 'tk-f1-reserve',
      kind: 'ISSUE',
      businessDate: '2026-11-20',
      litresMilli: 1_700_000,
      target: 'MACHINE',
      machineId: 'mc-f1-mtz82',
      createdByName: '',
    })!;
    const left = (await tanks()).find((tank) => tank.id === 'tk-f1-reserve')!.leftMilli;
    expect(left).toBe(80_000);
    expect(of(await alerts(), 'fuel_tank_low')).toEqual([
      expect.objectContaining({ tankId: 'tk-f1-reserve', leftMilli: left, minMilli: 100_000 }),
    ]);
    expect(await total()).toBe(before + 1);
    db.fuelMoves = db.fuelMoves.filter((move) => move.id !== issue.id);
    db.fuelTakes = db.fuelTakes.filter((take) => take.moveId !== issue.id);
    expect(of(await alerts(), 'fuel_tank_low')).toEqual([]);
  });
});
