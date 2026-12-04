// TX8 fuel write mock spec (docs/inventory/drafts/tx8-fuel-issue-count-return.md «MSW mock the build needs», test 12): the
// issue, the count and the return as backend `src/modules/machinery/` answers them (fuel-issue.service.ts:72-300,
// fuel-count.service.ts:50-92, fuel-return.service.ts:45-95; probe scripts/parity/tx/out/tx0-backend.txt :59-79), the
// mock-only count preview (AN-376) and the machine card's fuel figures over every issue (TX6 leftover).
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { proportionalValue } from '@/mocks/fuel';
import { issueSession } from '@/mocks/session';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';

type Answer = {
  status: number;
  data?: Record<string, unknown>;
  code?: string;
  message?: string;
  rule?: string;
  details?: unknown;
};

async function send(
  method: string,
  path: string,
  body?: Record<string, unknown>,
  email = 'sahib@shoomla.az',
): Promise<Answer> {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = (await response.json()) as { data?: Answer['data']; error?: Omit<Answer, 'status'> };
  return { status: response.status, data: json.data, ...json.error };
}

const today = todayIso();
const issue = (over: Record<string, unknown> = {}) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  tankId: 'tk-f1-reserve',
  businessDate: today,
  litresMilli: 5_000,
  target: 'MACHINE',
  machineId: 'mc-f1-mtz82',
  ...over,
});

test('issue: the target shapes, an implement, another machine’s work row, the stock, the roles', async () => {
  const shape = (body: Record<string, unknown>) => send('POST', '/fuel-moves/issues', issue(body));
  expect(await shape({ machineId: undefined })).toMatchObject({
    status: 422,
    rule: '3.12.5-target',
    details: { field: 'machineId' },
  });
  expect(await shape({ target: 'OBJECT', machineId: undefined, objectName: 'A' })).toMatchObject({
    status: 422,
    rule: '3.12.5-target',
    details: { field: 'objectName' },
  });
  expect(await shape({ target: 'EXTERNAL', partyId: 'pty-c-01' })).toMatchObject({
    status: 422,
    rule: '3.12.5-target',
    details: { field: 'machineId' },
  });
  expect(await shape({ machineId: 'mc-f1-sprayer' })).toMatchObject({
    status: 422,
    rule: '3.10.5-fk',
    details: { field: 'machineId' },
  });
  const other = db.workEntries.find(
    (entry) => entry.farmId === 'f1' && entry.machineId !== 'mc-f1-mtz80',
  )!;
  expect(await shape({ machineId: 'mc-f1-mtz80', workEntryId: other.id })).toMatchObject({
    status: 422,
    rule: '3.12.5-target',
    details: { field: 'workEntryId' },
  });
  expect(await shape({ litresMilli: 1_780_001 })).toMatchObject({
    status: 409,
    code: 'STOCK_INSUFFICIENT',
    details: { tankId: 'tk-f1-reserve', requestedMilli: 1_780_001, availableMilli: 1_780_000 },
  });
  expect(await shape({ businessDate: '2099-01-01' })).toMatchObject({ status: 422 });
  expect(await shape({ driverId: 'x', unknown: 1 })).toMatchObject({ status: 422 });
  expect((await send('POST', '/fuel-moves/issues', issue(), 'operator@shoomla.az')).status).toBe(
    403,
  );
  expect(db.fuelMoves.filter((move) => move.businessDate === today)).toHaveLength(0);
});

test('issue: 201 with the card’s driver, the FIFO value, the journal row; a retried key answers the same move', async () => {
  const body = issue();
  const created = await send('POST', '/fuel-moves/issues', body, 'menecer@shoomla.az');
  expect(created.status).toBe(201);
  // The reserve's oldest batch: 1 000 L at 1,15 ₼ with 20 L taken.
  expect(created.data).toMatchObject({
    kind: 'ISSUE',
    docNo: 'YN-014',
    target: 'MACHINE',
    driverId: 'emp-f1-3',
    takenMilli: 5_000,
    takenValue:
      proportionalValue(115_000, 1_000_000, 25_000) - proportionalValue(115_000, 1_000_000, 20_000),
  });
  const again = await send('POST', '/fuel-moves/issues', body, 'menecer@shoomla.az');
  expect(again.data?.id).toBe(created.data?.id);
  expect(db.auditLog.filter((row) => row.operation === 'fuel_issue_recorded')).toHaveLength(1);
  const outside = await send(
    'POST',
    '/fuel-moves/issues',
    issue({ target: 'EXTERNAL', machineId: undefined, partyId: 'pty-c-01', litresMilli: 2_000 }),
  );
  expect(outside.status).toBe(201);
  const debts = await send('GET', '/fuel/external-debts?farmId=f1');
  expect(JSON.stringify(debts.data)).toContain('pty-c-01');
});

test('issue: a closed season asks the late reason (R-07f); a locked day 423 first', async () => {
  const parcel = db.parcels.find((item) => item.farmId === 'f1' && item.status === 'ACTIVE')!;
  const season = db.seasons.find((item) => item.farmId === 'f1')!;
  db.seasons.push({
    ...season,
    id: 'tx8-closed',
    productId: parcel.productId,
    status: 'CLOSED',
    startOn: '2025-01-01',
    endOn: '2025-12-31',
  });
  const late = issue({
    businessDate: '2025-06-01',
    target: 'OBJECT',
    machineId: undefined,
    objectName: 'Nasos',
    parcelId: parcel.id,
  });
  expect(await send('POST', '/fuel-moves/issues', late)).toMatchObject({
    status: 422,
    rule: 'R-07f',
    details: { field: 'lateReason' },
  });
  expect(
    (await send('POST', '/fuel-moves/issues', { ...late, lateReason: 'Gec yazılıb' })).status,
  ).toBe(201);
  const before = FARM_SETTINGS.f1!.lockDate;
  FARM_SETTINGS.f1!.lockDate = today;
  try {
    expect(await send('POST', '/fuel-moves/issues', issue({ machineId: undefined }))).toMatchObject(
      {
        status: 423,
        rule: 'R-52',
      },
    );
  } finally {
    FARM_SETTINGS.f1!.lockDate = before;
  }
});

const count = (over: Record<string, unknown> = {}) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  tankId: 'tk-f1-reserve',
  businessDate: today,
  expectedMilli: 1_780_000,
  countedMilli: 1_780_000,
  ...over,
});

test('count: R-12, negative, stale 409, cutoff; a shortfall takes, a surplus is a batch; the preview', async () => {
  const preview = await send('POST', '/fuel-moves/counts/preview', {
    farmId: 'f1',
    tankId: 'tk-f1-reserve',
    countedMilli: 1_775_000,
  });
  expect(preview).toMatchObject({
    status: 200,
    data: { expectedMilli: 1_780_000, differenceMilli: -5_000 },
  });
  expect(
    await send('POST', '/fuel-moves/counts', count({ countedMilli: 1_775_000 })),
  ).toMatchObject({
    status: 422,
    rule: 'R-12',
    details: { field: 'reason', differenceMilli: -5_000 },
  });
  expect((await send('POST', '/fuel-moves/counts', count({ countedMilli: -1 }))).status).toBe(422);
  expect(
    await send('POST', '/fuel-moves/counts', count({ expectedMilli: 1_000, reason: 'Fərq var' })),
  ).toMatchObject({ status: 409, code: 'STALE_UPDATE' });
  expect(
    await send(
      'POST',
      '/fuel-moves/counts',
      count({
        tankId: 'tk-f1-main',
        expectedMilli: 500_000,
        countedMilli: 500_000,
        businessDate: '2026-11-01',
      }),
    ),
  ).toMatchObject({
    status: 422,
    rule: 'R-47-cutoff',
    details: { field: 'businessDate', lastOn: '2026-11-05' },
  });
  const short = await send(
    'POST',
    '/fuel-moves/counts',
    count({ countedMilli: 1_775_000, reason: 'Buxarlanma' }),
  );
  expect(short).toMatchObject({ status: 201, data: { kind: 'COUNT', takenMilli: 5_000 } });
  const surplus = await send(
    'POST',
    '/fuel-moves/counts',
    count({ expectedMilli: 1_775_000, countedMilli: 1_777_000, reason: 'Ölçü xətası' }),
  );
  expect(surplus).toMatchObject({ status: 201, data: { batchMilli: 2_000 } });
  expect(db.auditLog.filter((row) => row.operation === 'fuel_count_recorded')).toHaveLength(2);
});

test('return: over the debt 409, the value at the debt’s share, the debt row closes; a locked day 423', async () => {
  const body = {
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    tankId: 'tk-f1-reserve',
    partyId: 'pty-c-02',
    businessDate: today,
    litresMilli: 40_001,
  };
  expect(await send('POST', '/fuel-moves/returns', body)).toMatchObject({
    status: 409,
    code: 'STOCK_INSUFFICIENT',
    rule: 'R-48',
    details: { requestedMilli: 40_001, availableMilli: 40_000 },
  });
  const debt = (await send('GET', '/fuel/external-debts?farmId=f1')).data as unknown as {
    openValue: number;
  }[];
  const openValue = debt[0]!.openValue;
  const back = await send('POST', '/fuel-moves/returns', { ...body, litresMilli: 40_000 });
  expect(back).toMatchObject({ status: 201, data: { kind: 'RETURN', batchMilli: 40_000 } });
  expect(db.fuelMoves.find((move) => move.id === back.data?.id)?.batchCost).toBe(openValue);
  expect((await send('GET', '/fuel/external-debts?farmId=f1')).data).toEqual([]);
  expect(db.auditLog.filter((row) => row.operation === 'fuel_return_recorded')).toHaveLength(1);
  const before = FARM_SETTINGS.f1!.lockDate;
  FARM_SETTINGS.f1!.lockDate = today;
  try {
    expect(
      await send('POST', '/fuel-moves/returns', {
        ...body,
        clientUuid: crypto.randomUUID(),
        litresMilli: 1,
      }),
    ).toMatchObject({ status: 423, rule: 'R-52' });
  } finally {
    FARM_SETTINGS.f1!.lockDate = before;
  }
});

test('TX6 leftover: the machine card counts an issue made straight to the machine', async () => {
  const card = await send('GET', '/machines/mc-f1-mtz82?farmId=f1');
  const issues = db.fuelMoves.filter(
    (move) => move.kind === 'ISSUE' && move.machineId === 'mc-f1-mtz82',
  );
  expect(issues.some((move) => move.workEntryId === null)).toBe(true);
  const figures = (card.data as { figures: { fuelMilli: number } }).figures;
  expect(figures.fuelMilli).toBe(
    issues.reduce((total, move) => total + (move.litresMilli ?? 0), 0),
  );
});
