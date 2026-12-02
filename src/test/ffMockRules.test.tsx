// FINAL-2026-12 FF-c-4 (docs/inventory/drafts/ff-frontend-fixes.md FF-c4): the mock follows the document where the app
// does not read the difference (DELETE parcel 409, the loss void reason, `lifePercent`, the late sales).
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

async function send(method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: { code?: string; rule?: string; details?: unknown };
  };
  return { status: response.status, data: json.data, error: json.error };
}

test('DELETE of a kvartal with records: 409 STALE_UPDATE rule 3.3.5-linked with the counts', async () => {
  const answer = await send('DELETE', '/parcels/f1k2?farmId=f1');
  expect([answer.status, answer.error?.code, answer.error?.rule]).toEqual([
    409,
    'STALE_UPDATE',
    '3.3.5-linked',
  ]);
  const counts = answer.error?.details as { plantings: number } | undefined;
  expect(counts?.plantings).toBeGreaterThan(0);
});

test('the loss void needs a reason of 5 .. 200: without one 422 `details.field: reason`', async () => {
  const loss = db.losses[0]!;
  const planting = db.plantings.find((item) => item.id === loss.plantingId)!;
  const farmId = db.parcels.find((parcel) => parcel.id === planting.parcelId)!.farmId;
  const path = `/plantings/${planting.id}/losses/${loss.id}?farmId=${farmId}`;
  const bare = await send('DELETE', path);
  expect([bare.status, bare.error?.code, bare.error?.details]).toEqual([
    422,
    'VALIDATION',
    { field: 'reason' },
  ]);
  expect((await send('DELETE', path, { reason: 'x'.repeat(201) })).status).toBe(422);
});

test('`lifePercent` is null without a lifespan', async () => {
  const record = db.plantings.find((item) => item.parcelId.startsWith('f1'))!;
  record.lifespanYears = null;
  record.lifespanDefault = null;
  const rows = (await send('GET', '/plantings?farmId=f1&page=1&limit=100')).data as {
    id: string;
    lifePercent: number | null;
  }[];
  expect(rows.find((row) => row.id === record.id)?.lifePercent).toBeNull();
});

test('late sales count the lot-free sales only', async () => {
  const path = '/seasons/sz-f1-alma/close-checks?farmId=f1&endOn=2026-01-02';
  const before = (await send('GET', path)).data as { lateSales: { count: number } };
  expect(before.lateSales.count).toBeGreaterThan(0);
  const sale = db.financeEvents.find(
    (event) =>
      event.kind === 'INCOME' &&
      event.status === 'CONFIRMED' &&
      event.farmId === 'f1' &&
      (event.quantityGram ?? 0) > 0 &&
      event.businessDate > '2026-01-02',
  )!;
  sale.lotTake = [{ lotId: 'lot-x', varietyName: 'Golden', quantityGram: sale.quantityGram ?? 0 }];
  const after = (await send('GET', path)).data as { lateSales: { count: number } };
  expect(after.lateSales.count).toBe(before.lateSales.count - 1);
});
