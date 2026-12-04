// TX7 fuel write mock spec (docs/inventory/drafts/tx7-fuel-tank-purchase.md «MSW mock the build needs», test 12): the tank
// create / edit / delete and the fuel purchase as backend `src/modules/machinery/` answers them (fuel-tank.service.ts,
// fuel-purchase.service.ts, purchase-shape.helper.ts; probe scripts/parity/tx/out/tx0-backend.txt :50-58, :73-74).
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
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

const tankBody = (over: Record<string, unknown> = {}) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  name: 'Yeni çən',
  ...over,
});

test('tank create: 201 with the audit row; a retried key answers the same tank; name clash and capacity 0 422; Mühasib 403', async () => {
  const body = tankBody({ name: '  Yeni çən ', capacityMilli: 1_000_000 });
  const created = await send('POST', '/fuel-tanks', body, 'menecer@shoomla.az');
  expect(created.status).toBe(201);
  expect(created.data).toMatchObject({
    name: 'Yeni çən',
    capacityMilli: 1_000_000,
    minMilli: null,
  });
  const again = await send('POST', '/fuel-tanks', body, 'menecer@shoomla.az');
  expect(again.data?.id).toBe(created.data?.id);
  expect(db.fuelTanks.filter((tank) => tank.name === 'Yeni çən')).toHaveLength(1);
  expect(db.auditLog.filter((row) => row.operation === 'fuel_tank_created')).toHaveLength(1);
  const clash = await send('POST', '/fuel-tanks', tankBody({ name: 'Əsas çən' }));
  expect(clash).toMatchObject({ status: 422, rule: '3.10.5-unique', details: { field: 'name' } });
  expect(
    (await send('POST', '/fuel-tanks', tankBody({ name: 'B', capacityMilli: 0 }))).status,
  ).toBe(422);
  expect((await send('POST', '/fuel-tanks', tankBody({ name: 'C', extra: 1 }))).status).toBe(422);
  const denied = await send('POST', '/fuel-tanks', tankBody({ name: 'D' }), 'muhasib@shoomla.az');
  expect(denied).toMatchObject({ status: 403 });
});

test('tank edit: changed keys, null clears; a stale updatedAt 409; a used name 422', async () => {
  const tank = db.fuelTanks.find((item) => item.id === 'tk-f1-main')!;
  const updated = await send('PATCH', '/fuel-tanks/tk-f1-main', {
    farmId: 'f1',
    updatedAt: tank.updatedAt,
    name: 'Əsas çən 2',
    minMilli: null,
  });
  expect(updated.status).toBe(200);
  expect(updated.data).toMatchObject({
    name: 'Əsas çən 2',
    capacityMilli: 2_000_000,
    minMilli: null,
  });
  const row = db.auditLog.find((item) => item.operation === 'fuel_tank_updated')!;
  expect(row.diff).toEqual([
    { field: 'name', old: 'Əsas çən', new: 'Əsas çən 2' },
    { field: 'minMilli', old: 200_000, new: null },
  ]);
  const stale = await send('PATCH', '/fuel-tanks/tk-f1-main', {
    farmId: 'f1',
    updatedAt: '2026-08-01T08:00:00.000Z',
    name: 'X',
  });
  expect(stale).toMatchObject({ status: 409, code: 'STALE_UPDATE' });
  const reserve = db.fuelTanks.find((item) => item.id === 'tk-f1-reserve')!;
  const clash = await send('PATCH', '/fuel-tanks/tk-f1-reserve', {
    farmId: 'f1',
    updatedAt: reserve.updatedAt,
    name: 'Əsas çən 2',
  });
  expect(clash).toMatchObject({ status: 422, details: { field: 'name' } });
});

test('tank delete: Sahib only, reason 3+, a tank with moves 422 tank-used; an empty one goes', async () => {
  const fresh = await send('POST', '/fuel-tanks', tankBody({ name: 'Boş çən' }));
  const id = String(fresh.data?.id);
  expect(
    (
      await send(
        'DELETE',
        `/fuel-tanks/${id}?farmId=f1&reason=səhv`,
        undefined,
        'menecer@shoomla.az',
      )
    ).status,
  ).toBe(403);
  expect((await send('DELETE', `/fuel-tanks/${id}?farmId=f1&reason=ab`)).status).toBe(422);
  const used = await send('DELETE', '/fuel-tanks/tk-f1-main?farmId=f1&reason=səhv');
  expect(used).toMatchObject({ status: 422, rule: '3.12.5-tank-used' });
  expect((await send('DELETE', `/fuel-tanks/${id}?farmId=f1&reason=səhv`)).status).toBe(200);
  expect(db.fuelTanks.find((tank) => tank.id === id)?.deletedAt).not.toBeNull();
  expect(db.auditLog.find((row) => row.operation === 'fuel_tank_deleted')?.reason).toBe('səhv');
});

const purchase = (over: Record<string, unknown> = {}) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  tankId: 'tk-f1-main',
  businessDate: '2026-11-20',
  litresMilli: 10_000,
  unitPrice: 120,
  payMethod: 'CASH',
  partyId: 'pty-s-02',
  assignedById: 'emp-f1-1',
  paidById: 'emp-f1-2',
  ...over,
});

test('purchase: the YN move and its FUEL expense under the same number; cash leaves the kassa, credit owes', async () => {
  const before = db.fuelMoves.length;
  const cash = await send('POST', '/fuel-moves/purchases', purchase(), 'menecer@shoomla.az');
  expect(cash.status).toBe(201);
  expect(cash.data).toMatchObject({
    docNo: 'YN-014',
    kind: 'PURCHASE',
    amount: 1_200,
    payMethod: 'CASH',
  });
  expect(db.fuelMoves).toHaveLength(before + 1);
  expect(db.financeEvents.find((event) => event.docNo === 'YN-014')).toMatchObject({
    farmId: 'f1',
    kind: 'EXPENSE',
    categoryId: 'fc-f1-fuel',
    amount: 1_200,
    payment: 'PAID',
    partyId: 'pty-s-02',
    paidById: 'emp-f1-2',
  });
  const body = purchase({ payMethod: 'CREDIT', paidById: undefined });
  const credit = await send('POST', '/fuel-moves/purchases', body);
  expect(credit.data).toMatchObject({ docNo: 'YN-015', payMethod: 'CREDIT', paidById: null });
  expect(db.financeEvents.find((event) => event.docNo === 'YN-015')?.payment).toBe('OWED');
  // A retried key writes nothing new.
  expect((await send('POST', '/fuel-moves/purchases', body)).data?.docNo).toBe('YN-015');
  expect(db.auditLog.filter((row) => row.operation === 'fuel_purchase_recorded')).toHaveLength(2);
});

test.each([
  ['no pay method', { payMethod: undefined }, 422, null],
  ['price 0', { unitPrice: 0 }, 422, null],
  ['future day', { businessDate: '2099-01-01' }, 422, null],
  ['no assignedById', { assignedById: undefined }, 422, null],
  ['credit with a payer', { payMethod: 'CREDIT' }, 422, null],
  [
    'credit without a supplier',
    { payMethod: 'CREDIT', paidById: undefined, partyId: undefined },
    422,
    null,
  ],
  ['cash without a payer', { paidById: undefined }, 422, null],
  ['a customer as supplier', { partyId: 'pty-c-01' }, 422, null],
  ['before the latest count', { businessDate: '2026-10-31' }, 422, 'R-47-cutoff'],
  ['over the kassa', { litresMilli: 1_000_000_000, unitPrice: 200 }, 409, 'OVERDRAFT'],
] as const)('purchase refusal: %s', async (_name, over, status, mark) => {
  const answer = await send('POST', '/fuel-moves/purchases', purchase(over));
  expect(answer.status).toBe(status);
  if (mark === 'R-47-cutoff')
    expect(answer).toMatchObject({
      rule: mark,
      details: { field: 'businessDate', lastOn: '2026-11-01' },
    });
  if (mark === 'OVERDRAFT') expect(answer.code).toBe('OVERDRAFT');
  expect(db.fuelMoves.some((move) => move.docNo === 'YN-014')).toBe(false);
});

test('purchase: a locked period 423 R-52 first; Baxış 403; the preview answers amount, kassa, overdraft', async () => {
  const settings = FARM_SETTINGS.f1!;
  const kept = settings.lockDate;
  settings.lockDate = '2026-11-30';
  try {
    // Before the purchase shape (no orderer), after the DTO pipe.
    const lockedAnswer = await send(
      'POST',
      '/fuel-moves/purchases',
      purchase({ assignedById: undefined }),
    );
    expect(lockedAnswer).toMatchObject({ status: 423, rule: 'R-52' });
  } finally {
    settings.lockDate = kept;
  }
  expect((await send('POST', '/fuel-moves/purchases', purchase(), 'baxis@shoomla.az')).status).toBe(
    403,
  );
  const preview = await send('POST', '/fuel-moves/purchases/preview', {
    farmId: 'f1',
    litresMilli: 500,
    unitPrice: 111,
    payMethod: 'CASH',
  });
  expect(preview.status).toBe(200);
  expect(preview.data).toMatchObject({ amount: 56, overdraft: null });
  expect(typeof preview.data?.kassaBalance).toBe('number');
  const over = await send('POST', '/fuel-moves/purchases/preview', {
    farmId: 'f1',
    litresMilli: 1_000_000_000,
    unitPrice: 200,
    payMethod: 'CASH',
  });
  expect(over.data?.overdraft).toEqual({ kind: 'BALANCE', balance: over.data?.kassaBalance });
  const credit = await send('POST', '/fuel-moves/purchases/preview', {
    farmId: 'f1',
    litresMilli: 1_000_000_000,
    unitPrice: 200,
    payMethod: 'CREDIT',
  });
  expect(credit.data?.overdraft).toBeNull();
  expect(
    (await send('POST', '/fuel-moves/purchases/preview', { farmId: 'f1' })).data,
  ).toMatchObject({
    amount: null,
  });
});
