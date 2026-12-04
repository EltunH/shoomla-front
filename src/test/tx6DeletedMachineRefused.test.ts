// TX5 finding fixed in TX6: a deleted machine (M-5 soft delete) is no longer a machine a write may name. The backend
// holds the card with `lockUsable` (machine.repo.ts:180, `deleted_at IS NULL`) and refuses: a work row 422 3.10.5-fk
// (work-plan.service.ts:534-541), an expense 422 3.8.5-machine (fin-event.service.ts:123-124), a damage record 422
// 3.8.5-damage (damage-entry.controller.ts:32 «names a live machine»).
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { MACHINES } from '@/mocks/machinery';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

async function post(path: string, body: Record<string, unknown>) {
  const response = await fetch(`${v1}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession('u-owner').accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ clientUuid: crypto.randomUUID(), ...body }),
  });
  const json = (await response.json()) as {
    error?: { code: string; rule?: string; details?: { field?: string } };
  };
  return { status: response.status, error: json.error };
}

const DELETED = 'mc-f1-mtz80';
const deleteIt = () => {
  MACHINES.find((machine) => machine.id === DELETED)!.deletedAt = '2026-12-01T10:00:00.000Z';
};

const plan = (machineId: string) => ({
  farmId: 'f1',
  businessDate: addDaysIso(todayIso(), 1),
  payMode: 'DAILY',
  workers: [],
  staffIds: ['emp-f1-1'],
  entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-mow', machineId }],
});
const expense = (machineId: string) => ({
  kind: 'EXPENSE',
  farmId: 'f1',
  businessDate: '2026-10-20',
  categoryId: 'fc-f1-operations',
  amount: 10_000,
  payment: 'PAID',
  assignedById: 'emp-f1-1',
  paidById: 'emp-f1-2',
  machineId,
});
const damage = (machineId: string) => ({
  farmId: 'f1',
  businessDate: todayIso(),
  category: 'MACHINERY',
  machineId,
  description: 'Şin partladı',
});

test('a work row naming a deleted machine: 422 3.10.5-fk on its machineId; a live one passes the check', async () => {
  const live = await post('/work-entries', plan(DELETED));
  expect(live.error?.details?.field).not.toBe('entries[0].machineId');
  deleteIt();
  const refused = await post('/work-entries', plan(DELETED));
  expect(refused.status).toBe(422);
  expect(refused.error).toMatchObject({
    code: 'VALIDATION',
    rule: '3.10.5-fk',
    details: { field: 'entries[0].machineId' },
  });
});

test('an expense naming a deleted machine: 422 3.8.5-machine', async () => {
  const live = await post('/finance/events', expense(DELETED));
  expect(live.status).toBe(201);
  deleteIt();
  const refused = await post('/finance/events', expense(DELETED));
  expect(refused.status).toBe(422);
  expect(refused.error).toMatchObject({ code: 'VALIDATION', rule: '3.8.5-machine' });
});

test('a machinery damage record naming a deleted machine: 422 3.8.5-damage', async () => {
  const live = await post('/finance/damage-entries', damage(DELETED));
  expect(live.status).toBe(201);
  deleteIt();
  const refused = await post('/finance/damage-entries', damage(DELETED));
  expect(refused.status).toBe(422);
  expect(refused.error).toMatchObject({ code: 'VALIDATION', rule: '3.8.5-damage' });
});
