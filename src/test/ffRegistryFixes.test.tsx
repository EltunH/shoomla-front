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
