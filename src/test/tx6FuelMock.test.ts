// TX6 fuel mock spec (docs/inventory/drafts/tx6-fuel-layout.md «MSW mock the build needs»): the reads as backend
// `src/modules/machinery/` answers them (fuel-tank / fuel-move / fuel-debt controllers), the ledger's figures (F-2, F-4,
// F-9, F-12) derived from the mock's own movements, rights and validation (probe scripts/parity/tx/out/tx0-backend.txt).
import { db } from '@/mocks/db';
import { writeMove } from '@/mocks/fuel';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

type Answer = {
  status: number;
  data?: unknown;
  meta?: { total: number; limit: number };
  error?: { code: string; message: string; details?: unknown };
};

async function read(path: string, email = 'sahib@shoomla.az'): Promise<Answer> {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, ...((await response.json()) as Omit<Answer, 'status'>) };
}

type Tank = {
  id: string;
  name: string;
  leftMilli: number;
  leftValue: number;
  fillPct: number | null;
  low: boolean;
  batches: { businessDate: string; docNo: string; litresLeftMilli: number; unitPrice: number }[];
  batchCount: number;
};
type Move = {
  id: string;
  docNo: string;
  kind: string;
  businessDate: string;
  takenMilli: number;
  takenValue: number;
  createdByName: string;
};

test('tanks: the ledger figures, fill share, low, the open batches oldest first', async () => {
  const answer = await read('/fuel-tanks?farmId=f1');
  expect(answer.status).toBe(200);
  const tanks = answer.data as Tank[];
  // By the catalogue name key (fuel-tank.repo.ts:37).
  expect(tanks.map((tank) => tank.name)).toEqual(['Ehtiyat çən', 'Əsas çən']);
  const main = tanks.find((tank) => tank.id === 'tk-f1-main')!;
  expect(main).toMatchObject({ leftMilli: 500_000, leftValue: 59_075, fillPct: 25, low: false });
  expect(main.batchCount).toBe(6);
  expect(main.batches).toEqual([
    { businessDate: '2026-08-27', docNo: 'YN-003', litresLeftMilli: 150_000, unitPrice: 110 },
    { businessDate: '2026-09-05', docNo: 'YN-004', litresLeftMilli: 200_000, unitPrice: 120 },
    { businessDate: '2026-10-01', docNo: 'YN-008', litresLeftMilli: 20_000, unitPrice: 110 },
    { businessDate: '2026-10-22', docNo: 'YN-011', litresLeftMilli: 100_000, unitPrice: 125 },
  ]);
  const reserve = tanks.find((tank) => tank.id === 'tk-f1-reserve')!;
  expect(reserve).toMatchObject({ leftMilli: 1_780_000, fillPct: null, low: false });
  expect((await read('/fuel-tanks?farmId=f3', 'yeni@shoomla.az')).meta?.total).toBe(0);
});

test('an issue takes FIFO, each part V(c + q) − V(c); the detail lists the split', async () => {
  const issue = writeMove(db, {
    farmId: 'f1',
    tankId: 'tk-f1-main',
    kind: 'ISSUE',
    businessDate: '2026-11-20',
    litresMilli: 160_000,
    target: 'OBJECT',
    objectName: 'Nasos',
    createdByName: 'Elçin Şəfa',
  })!;
  const detail = await read(`/fuel-moves/${issue.id}?farmId=f1`);
  expect(detail.data).toMatchObject({
    docNo: 'YN-014',
    takenMilli: 160_000,
    takenValue: 16_500 + 1_200,
    takes: [
      { batchDocNo: 'YN-003', litresMilli: 150_000, value: 16_500 },
      { batchDocNo: 'YN-004', litresMilli: 10_000, value: 1_200 },
    ],
  });
  const main = ((await read('/fuel-tanks?farmId=f1')).data as Tank[]).find(
    (tank) => tank.id === 'tk-f1-main',
  )!;
  expect(main).toMatchObject({ leftMilli: 340_000, leftValue: 59_075 - 17_700, batchCount: 5 });
  // More than the tank holds: no movement.
  expect(
    writeMove(db, {
      farmId: 'f1',
      tankId: 'tk-f1-main',
      kind: 'ISSUE',
      businessDate: '2026-11-21',
      litresMilli: 999_000,
      createdByName: '',
    }),
  ).toBeNull();
  expect((await read(`/fuel-moves/nope?farmId=f1`)).error).toMatchObject({
    code: 'NOT_FOUND',
    message: 'Fuel movement not found',
  });
});

test('external debts per farm: issues less returns, by name; none listed for a farm without', async () => {
  const debts = await read('/fuel/external-debts?farmId=f1');
  expect(debts.data).toEqual([
    { partyId: 'pty-c-02', partyName: 'Aaf Meyvə MMC', openMilli: 40_000, openValue: 4_400 },
  ]);
  expect((await read('/fuel/external-debts?farmId=f4', 'sezon@shoomla.az')).data).toEqual([]);
});

test('moves: newest first, filters, paging; the author is a mock-only extension', async () => {
  const all = await read('/fuel-moves?farmId=f1&page=1&limit=60');
  const rows = all.data as Move[];
  expect(all.meta).toMatchObject({ total: 13, limit: 60 });
  expect(rows.map((row) => row.docNo)).toEqual(
    Array.from({ length: 13 }, (_, index) => `YN-${String(13 - index).padStart(3, '0')}`),
  );
  expect(rows[0]!.createdByName).toBe('Elçin Şəfa');
  const counts = (await read('/fuel-moves?farmId=f1&kind=COUNT')).data as Move[];
  expect(counts.map((row) => row.docNo)).toEqual(['YN-012', 'YN-009']);
  expect(counts[1]).toMatchObject({ takenMilli: 10_000, takenValue: 1_100 });
  const machine = (await read('/fuel-moves?farmId=f1&machineId=mc-f1-mtz82')).data as Move[];
  expect(machine.map((row) => row.docNo)).toEqual(['YN-010', 'YN-005']);
  const window = (await read('/fuel-moves?farmId=f1&from=2026-10-01&to=2026-10-20')).data as Move[];
  expect(window.map((row) => row.docNo)).toEqual(['YN-010', 'YN-009', 'YN-008']);
  const tank = (await read('/fuel-moves?farmId=f1&tankId=tk-f1-reserve')).data as Move[];
  expect(tank.map((row) => row.docNo)).toEqual(['YN-010', 'YN-002', 'YN-001']);
});

test('validation: kind and from as the pipe words them; limit over 100', async () => {
  expect(await read('/fuel-moves?farmId=f1&kind=SALE')).toMatchObject({
    status: 422,
    error: {
      code: 'VALIDATION',
      details: [
        {
          field: 'kind',
          constraints: ['kind must be one of the following values: PURCHASE, ISSUE, COUNT, RETURN'],
        },
      ],
    },
  });
  expect(await read('/fuel-moves?farmId=f1&from=2026-13-01')).toMatchObject({
    status: 422,
    error: {
      details: [{ field: 'from', constraints: ['from must be a valid ISO 8601 date string'] }],
    },
  });
  expect((await read('/fuel-tanks?farmId=f1&limit=101')).status).toBe(422);
});

test('rights: MACHINERY READ; the Agronomist and the Operator 403 (the options stay the Operator’s); another farm 403', async () => {
  for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
    expect((await read('/fuel-tanks?farmId=f1', email)).status).toBe(200);
    expect((await read('/fuel-moves?farmId=f1', email)).status).toBe(200);
  }
  for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
    for (const path of ['/fuel-tanks', '/fuel-moves', '/fuel/external-debts']) {
      const answer = await read(`${path}?farmId=f1`, email);
      expect(answer.status).toBe(403);
      expect(answer.error?.code).toBe('FORBIDDEN_SCOPE');
    }
  }
  expect((await read('/fuel-tanks/options?farmId=f1', 'operator@shoomla.az')).status).toBe(200);
  expect((await read('/fuel-tanks?farmId=f4')).error).toMatchObject({ code: 'FORBIDDEN_SCOPE' });
});
