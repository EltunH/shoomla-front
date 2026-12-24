// TX1 mock spec (docs/inventory/drafts/tx1-machinery-shell.md «MSW mock the build needs»): `GET /v1/machines` as the
// backend answers it (machine.controller.ts:36-48): per class, `meta.total`, order by the catalogue name key, figures
// derived from the mock's own records (1790384000000-SplitMachineCounters.ts), rights, validation.
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';

type Item = ApiSchemas['MachineListItemResponseDTO'];
type Answer = {
  status: number;
  data?: Item[];
  meta?: { total: number };
  error?: { code: string; message: string };
};

async function list(email: string, query: string): Promise<Answer> {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1/machines?${query}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, ...((await response.json()) as Omit<Answer, 'status'>) };
}

const SAHIB = 'sahib@shoomla.az';

test('a class read: its machines only, `meta.total`, name order', async () => {
  const self = await list(SAHIB, 'farmId=f1&machineClass=SELF_PROPELLED&limit=100');
  expect(self.status).toBe(200);
  const names = self.data!.map((item) => item.name);
  expect(names).toEqual([...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())));
  expect(self.meta!.total).toBe(names.length);
  expect(self.data!.every((item) => item.machineClass === 'SELF_PROPELLED')).toBe(true);
  const implementsOf = await list(SAHIB, 'farmId=f1&machineClass=IMPLEMENT&limit=1');
  expect(implementsOf.meta!.total).toBe(1);
  expect(implementsOf.data![0]!.figures.counterMilli).toBeNull();
});

test('figures: counter = base + hours of completed and partial rows; cost an hour over the hours used', async () => {
  const { data } = await list(SAHIB, 'farmId=f1&machineClass=SELF_PROPELLED');
  const mtz = data!.find((item) => item.id === 'mc-f1-mtz82')!;
  const used = db.workEntries
    .filter(
      (entry) =>
        entry.machineId === mtz.id && (entry.status === 'COMPLETED' || entry.status === 'PARTIAL'),
    )
    .reduce((sum, entry) => sum + (entry.machineHoursMilli ?? 0), 0);
  expect(used).toBeGreaterThan(0);
  expect(mtz.figures.usedMilli).toBe(used);
  expect(mtz.figures.counterMilli).toBe(mtz.baseHoursMilli + used);
  const { fuelValue, repairValue, otherValue } = mtz.figures;
  expect(mtz.figures.costPerHour).toBe(
    Math.round(((fuelValue! + repairValue! + otherValue!) * 1000) / used),
  );
  const idle = data!.find((item) => item.figures.usedMilli === 0)!;
  expect(idle.figures.costPerHour).toBeNull();
});

test('depreciation from July of the buy year by month, never above the price; null without a year', async () => {
  const { data } = await list(SAHIB, 'farmId=f1&machineClass=SELF_PROPELLED');
  const mtz = data!.find((item) => item.id === 'mc-f1-mtz82')!;
  const now = new Date();
  const months = (now.getFullYear() - mtz.buyYear!) * 12 + (now.getMonth() + 1 - 7);
  const yearly = Math.round(mtz.buyPrice! / mtz.lifeYears);
  const accumulated = Math.min(mtz.buyPrice!, Math.max(0, Math.round((yearly * months) / 12)));
  expect(mtz.figures.depreciation).toEqual({
    yearly,
    accumulated,
    residual: mtz.buyPrice! - accumulated,
  });
  expect(data!.find((item) => item.buyYear === null)!.figures.depreciation).toBeNull();
});

test('due: a target set and the counter at it; a past inspection day is negative', async () => {
  const { data } = await list('sezon@shoomla.az', 'farmId=f4&machineClass=SELF_PROPELLED');
  const due = data!.filter((item) => item.figures.serviceDue);
  expect(due).toHaveLength(1);
  expect(due[0]!.figures.counterMilli).toBeGreaterThanOrEqual(due[0]!.nextServiceMilli!);
  expect(data!.some((item) => (item.figures.inspectionDays ?? 0) < 0)).toBe(true);
});

test('rights: the Agronomist and the Operator 403 FORBIDDEN_SCOPE; another farm 403; Viewer and Mühasib read', async () => {
  for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
    const answer = await list(email, 'farmId=f1');
    expect(answer.status).toBe(403);
    expect(answer.error!.code).toBe('FORBIDDEN_SCOPE');
  }
  expect((await list('yeni@shoomla.az', 'farmId=f1')).status).toBe(403);
  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az']) {
    expect((await list(email, 'farmId=f1')).status).toBe(200);
  }
});

test('validation: an unknown class or a limit above 100 is 422 VALIDATION', async () => {
  const wrongClass = await list(SAHIB, 'farmId=f1&machineClass=TRACTOR');
  expect(wrongClass.status).toBe(422);
  expect(wrongClass.error!.code).toBe('VALIDATION');
  expect((await list(SAHIB, 'farmId=f1&limit=101')).status).toBe(422);
});
