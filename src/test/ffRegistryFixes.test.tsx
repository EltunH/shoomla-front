// FINAL-2026-12 «Frontend fixes before handoff», registry items (docs/inventory/drafts/ff-frontend-fixes.md FF-b2 ..).
import { finCategoryDuplicateSchema } from '@/features/registry/schemas';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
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
    error?: { rule?: string; details?: unknown };
  };
  return { status: response.status, data: json.data, error: json.error };
}

describe('FF-b-5 staff and day-labour balances carry the backend sign (positive = the farm owes)', () => {
  test('a booked salary not paid: the employee row and its delete refusal say +80 000', async () => {
    const booked = await send('sahib@shoomla.az', 'POST', '/finance/salaries/calculate', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      month: '2026-10',
      assignedById: 'emp-f1-1',
      rows: [{ employeeId: 'emp-f1-2', amount: 80_000, note: 'test məbləği' }],
    });
    expect(booked.status).toBe(201);
    const rows = (await send('sahib@shoomla.az', 'GET', '/employees?farmId=f1')).data as {
      id: string;
      balance: number | null;
    }[];
    expect(rows.find((row) => row.id === 'emp-f1-2')?.balance).toBe(80_000);
    const refused = await send('sahib@shoomla.az', 'DELETE', '/employees/emp-f1-2?farmId=f1');
    expect([refused.status, refused.error?.rule, refused.error?.details]).toEqual([
      422,
      '3.10.5-balance',
      { balance: 80_000 },
    ]);
  });

  test('an unpaid day-wage category is positive', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/worker-categories?farmId=f1')).data as {
      balance?: number | null;
    }[];
    const open = rows.filter((row) => (row.balance ?? 0) !== 0);
    expect(open.length).toBeGreaterThan(0);
    expect(open.every((row) => row.balance! > 0)).toBe(true);
  });
});

describe('FF-b-2 finance category clash names the row by its type', () => {
  test('a clash with the system «Monthly salary» row: 422 3.10.5-unique, `existing.kind` EXPENSE', async () => {
    const answer = await send('sahib@shoomla.az', 'POST', '/fin-categories', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'Monthly salary',
      type: 'EXPENSE',
    });
    expect([answer.status, answer.error?.rule]).toEqual([422, '3.10.5-unique']);
    expect(finCategoryDuplicateSchema.parse(answer.error?.details).existing.kind).toBe('EXPENSE');
  });

  test('the schema takes the backend types only (no SYSTEM)', () => {
    const existing = { id: 'x', name: 'A', active: true };
    expect(
      finCategoryDuplicateSchema.safeParse({ existing: { ...existing, kind: 'SYSTEM' } }).success,
    ).toBe(false);
    for (const kind of ['INCOME', 'EXPENSE', 'CAPEX', 'CHANNEL'])
      expect(
        finCategoryDuplicateSchema.safeParse({ existing: { ...existing, kind } }).success,
      ).toBe(true);
  });
});
