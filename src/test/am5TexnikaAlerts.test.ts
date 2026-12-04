// AM5 T2 / T3 (inventory docs/inventory/drafts/am5-texnika-alerts-tolerance.md AM5-7 .. AM5-16, B5-4 .. B5-12): the
// Texnika alert kinds of `GET /v1/alerts` derive from the machinery and fuel mocks with the rules of the backend's
// `machinery_signals` (migration 1790383000000-AddMachineFuelFigures.ts:134-200) and the farm's `fuelTolPct`; the
// fixed demo set is gone (BF gate G-21 residual closed).
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { leftOf, takenOf, writeMove } from '@/mocks/fuel';
import { MACHINES } from '@/mocks/machinery';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

type Row = Record<string, unknown> & { code: string; severity: string; farmId: string };

async function read(path: string, email: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: unknown }).data;
}
const texnika = async (farmId: string | null, email = 'sahib@shoomla.az') =>
  (await read(`/alerts?farmId=${farmId ?? 'all'}&category=MACHINERY&limit=100`, email)) as Row[];
const codes = (rows: Row[]) => rows.map((row) => `${row.code}|${row.severity}`);

/** A tank count as the fuel service writes it (YN-, FIFO shortfall or surplus batch). */
const count = (farmId: string, tankId: string, day: string, countedMilli: number) =>
  writeMove(db, {
    farmId,
    tankId,
    kind: 'COUNT',
    businessDate: day,
    expectedMilli: leftOf(db, tankId),
    countedMilli,
    reason: 'Sayım',
    createdByName: 'Elçin Şəfa',
  })!;
const machine = (id: string) => MACHINES.find((item) => item.id === id)!;

describe('AM5 T2: count variance and streak from the fuel mock and the tolerance (B5-4 .. B5-7)', () => {
  test('the seed: f1 has no count signal (its last count +5 L of 470 L, 1,06 % ≤ 2 %); f4 has both', async () => {
    expect(codes(await texnika('f1'))).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^fuel_count/)]),
    );
    const f4 = await texnika('f4', 'sezon@shoomla.az');
    expect(f4.filter((row) => row.code.startsWith('fuel_count')).map((row) => row.code)).toEqual([
      'fuel_count_shortage_streak',
      'fuel_count_variance',
    ]);
  });

  test('B5-4: a short count beyond the tolerance is an AMBER variance row with its figures', async () => {
    const move = count('f1', 'tk-f1-main', '2026-11-20', 473_000);
    const rows = (await texnika('f1')).filter((row) => row.code === 'fuel_count_variance');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      severity: 'AMBER',
      category: 'MACHINERY',
      tankId: 'tk-f1-main',
      tankName: 'Əsas çən',
      expectedMilli: 500_000,
      countedMilli: 473_000,
      diffMilli: -27_000,
      pctE1: 54,
      tolPct: 2,
      lossAmount: takenOf(db, move.id).takenValue,
      docNo: move.docNo,
    });
    // One short count after a surplus one: no streak.
    expect((await texnika('f1')).some((row) => row.code === 'fuel_count_shortage_streak')).toBe(
      false,
    );
  });

  test('B5-5: the same count under a tolerance of 50 has no variance row', async () => {
    count('f1', 'tk-f1-main', '2026-11-20', 473_000);
    FARM_SETTINGS.f1!.fuelTolPct = 50;
    expect((await texnika('f1')).some((row) => row.code === 'fuel_count_variance')).toBe(false);
  });

  test('B5-6: a surplus beyond the tolerance signals too (backend :193 abs), no loss value', async () => {
    count('f1', 'tk-f1-main', '2026-11-20', 550_000);
    const row = (await texnika('f1')).find((item) => item.code === 'fuel_count_variance');
    expect(row).toMatchObject({ diffMilli: 50_000, pctE1: 100, lossAmount: null });
  });

  test('B5-7: the latest two counts both short is a RED streak row, also inside the tolerance', async () => {
    count('f1', 'tk-f1-main', '2026-11-20', 495_000);
    count('f1', 'tk-f1-main', '2026-11-21', 492_000);
    const rows = await texnika('f1');
    expect(rows.find((row) => row.code === 'fuel_count_shortage_streak')).toMatchObject({
      severity: 'RED',
      tankId: 'tk-f1-main',
      expectedMilli: 495_000,
      countedMilli: 492_000,
    });
    // 3 L of 495 L is 0,6 %: inside 2 %.
    expect(rows.some((row) => row.code === 'fuel_count_variance')).toBe(false);
    // A count that holds ends the streak.
    count('f1', 'tk-f1-main', '2026-11-22', 492_000);
    expect((await texnika('f1')).some((row) => row.code.startsWith('fuel_count'))).toBe(false);
  });
});

describe('AM5 T3: service, inspection, norm from the machinery mock; no fixed rows (B5-8 .. B5-12)', () => {
  test('B5-8: the counter at the service target is an AMBER row; a new target drops it; the dashboard counts it', async () => {
    const due = (await texnika('f4', 'sezon@shoomla.az')).find(
      (row) => row.code === 'machine_service_due',
    );
    expect(due).toMatchObject({
      severity: 'AMBER',
      machineId: 'mc-f4-deere',
      machineName: 'QA-Traktor',
      counterMilli: 106_000,
      targetMilli: 105_000,
    });
    const signals = (await read('/dashboard/signals?farmId=f4', 'sezon@shoomla.az')) as {
      serviceDue: { on: boolean; machineCount: number };
    };
    expect(signals.serviceDue).toEqual({ on: true, machineCount: 1 });
    machine('mc-f4-deere').nextServiceMilli = 200_000;
    expect(
      (await texnika('f4', 'sezon@shoomla.az')).some((row) => row.code === 'machine_service_due'),
    ).toBe(false);
  });

  test('B5-9: inspection 10 days past RED, 10 days ahead AMBER, 20 days ahead none; a deleted card none', async () => {
    const inspection = async () =>
      (await texnika('f4', 'sezon@shoomla.az')).filter(
        (row) => row.code === 'machine_inspection_due',
      );
    expect(await inspection()).toEqual([
      expect.objectContaining({
        severity: 'RED',
        machineId: 'mc-f4-kamaz',
        machineName: 'Kamaz 5511',
        inspectionDays: -10,
        dueDate: addDaysIso(todayIso(), -10),
      }),
    ]);
    machine('mc-f4-kamaz').inspectionDueOn = addDaysIso(todayIso(), 10);
    expect(await inspection()).toEqual([
      expect.objectContaining({ severity: 'AMBER', inspectionDays: 10 }),
    ]);
    machine('mc-f4-kamaz').inspectionDueOn = addDaysIso(todayIso(), 14);
    expect(await inspection()).toHaveLength(1);
    machine('mc-f4-kamaz').inspectionDueOn = addDaysIso(todayIso(), 20);
    expect(await inspection()).toEqual([]);
    machine('mc-f4-kamaz').inspectionDueOn = addDaysIso(todayIso(), -3);
    machine('mc-f4-kamaz').deletedAt = '2026-12-01T08:00:00.000Z';
    expect(await inspection()).toEqual([]);
  });

  test('B5-10: L/h over the norm on completed work rows is an AMBER norm row with the card figures', async () => {
    const card = () =>
      read('/machines?farmId=f1&limit=100', 'sahib@shoomla.az').then(
        (rows) =>
          (rows as { id: string; figures: Record<string, number | null> }[]).find(
            (item) => item.id === 'mc-f1-mtz82',
          )!.figures,
      );
    const norm = async () =>
      (await texnika('f1')).filter((row) => row.code === 'fuel_norm_exceeded');
    expect(await norm()).toEqual([]);
    machine('mc-f1-mtz82').fuelNormMilli = 3_000;
    const figures = await card();
    expect(figures.fuelPerHourMilli).toBeGreaterThan(3_000);
    expect(await norm()).toEqual([
      expect.objectContaining({
        severity: 'AMBER',
        machineId: 'mc-f1-mtz82',
        machineName: 'Belarus MTZ-82',
        litresMilli: figures.fuelRateLitresMilli,
        hoursMilli: figures.fuelRateHoursMilli,
        normMilli: 3_000,
        lphMilli: figures.fuelPerHourMilli,
      }),
    ]);
  });

  test('AM5-16: no fixed demo rows: f1 only what its cards say (the sprayer 12 days past); f2 and the empty orchard none', async () => {
    const f1 = await texnika('f1');
    expect(codes(f1)).toEqual(['machine_inspection_due|RED']);
    expect(f1[0]).toMatchObject({ machineId: 'mc-f1-sprayer', inspectionDays: -12 });
    // The card's day moved beyond 14 days: the row goes (derived on read).
    machine('mc-f1-sprayer').inspectionDueOn = addDaysIso(todayIso(), 30);
    expect(await texnika('f1')).toEqual([]);
    expect(await texnika('f2')).toEqual([]);
    expect(await texnika('f3', 'yeni@shoomla.az')).toEqual([]);
  });

  test('B5-12: «Bütün bağlar» lists each farm with its own tolerance', async () => {
    const all = await texnika(null, 'teskilat@shoomla.az');
    expect(
      all.filter((row) => row.code === 'fuel_count_variance').map((row) => row.farmId),
    ).toEqual(['f4']);
    FARM_SETTINGS.f4!.fuelTolPct = 50;
    const after = await texnika(null, 'teskilat@shoomla.az');
    expect(after.some((row) => row.code === 'fuel_count_variance')).toBe(false);
    expect(after.some((row) => row.code === 'fuel_count_shortage_streak')).toBe(true);
  });
});
