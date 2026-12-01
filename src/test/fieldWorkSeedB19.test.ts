import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// Group B19 prep: the MSW seed reaches the states the slices B19a (authors, linked finance records) and B19b (norm and
// dose figures) build on (drafts docs/inventory/drafts/fieldwork-detail-authors-b19a.md «Seed needs»,
// fieldwork-norm-dose-b19b.md «Seed needs»). The shapes are the drafts' inferred AN-162 / AN-163 ones.

const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
async function read<T>(path: string): Promise<T> {
  const { accessToken } = issueSession(owner.id);
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}
const byDoc = (docNo: string) => db.workEntries.find((entry) => entry.docNo === docNo)!;

test('S-1 (B19a): planner and completer on the read; a legacy line has neither', async () => {
  const entry = await read<Record<string, unknown>>(
    `/work-entries/${byDoc('Sİ-007').id}?farmId=f1`,
  );
  expect(entry.createdBy).toEqual({ name: 'Rəşad Hüseynov', at: '2026-10-20T07:00:00.000Z' });
  expect(entry.completedBy).toEqual({ name: 'Elçin Şəfa', at: '2026-10-20T08:00:00.000Z' });
  const pending = await read<Record<string, unknown>>(
    `/work-entries/${byDoc('Sİ-011').id}?farmId=f1`,
  );
  expect(pending.createdBy).toMatchObject({ name: 'Rəşad Hüseynov' });
  expect(pending.completedBy).toBeNull();
  const legacy = await read<Record<string, unknown>>(
    `/work-entries/${byDoc('Sİ-008').id}?farmId=f1`,
  );
  expect(legacy.createdBy).toBeNull();
  expect(legacy.completedBy).toBeNull();
});

test('B-9 (B19a, Q130 a): a completed observation names its completer', () => {
  const scout = byDoc('Sİ-032');
  expect(scout.status).toBe('COMPLETED');
  expect(scout.taskTypeId).toBe('tt-f1-scout');
  expect(scout.crew).toEqual([]);
  expect(scout.createdBy?.name).toBe('Elçin Şəfa');
  expect(scout.completedBy?.name).toBe('Rəşad Hüseynov');
});

type Row = { docNo: string; source: string; sourceId: string | null; state: string };
test('S-2 (B19a): linked finance records: wage + driver, and a cancelled duplicate listed as void (Q129 a)', async () => {
  // Pages of 100 (openapi `limit` ≤ 100, BW8j3); `source` and `state` are the mock's extras on the DTO.
  const items = [
    ...(await read<Row[]>('/finance/events?farmId=f1&kind=EXPENSE&page=1&limit=100')),
    ...(await read<Row[]>('/finance/events?farmId=f1&kind=EXPENSE&page=2&limit=100')),
  ];
  const linked = (docNo: string) =>
    items.filter((row) => row.source === 'FIELD_WORK' && row.sourceId === byDoc(docNo).id);
  expect(linked('Sİ-007').map((row) => row.docNo)).toEqual(
    expect.arrayContaining(['MS-027', 'MS-060']),
  );
  expect(
    linked('Sİ-017')
      .map((row) => `${row.docNo} ${row.state}`)
      .toSorted(),
  ).toEqual(['MS-037 OWED', 'MS-061 VOID']);
});

test('S-1, S-2 (B19b): below-norm and dose figures on completed lines', () => {
  expect(byDoc('Sİ-007').belowNorm).toMatchObject({
    isHarvest: true,
    heads: 8,
    source: 'MANUAL',
    shortfallPct: 17,
  });
  expect(byDoc('Sİ-009').belowNorm).toMatchObject({
    isHarvest: false,
    source: 'MEDIAN',
    sampleCount: 5,
  });
  expect(byDoc('Sİ-018').belowNorm).toEqual({ reason: '' });
  expect(byDoc('Sİ-019').solutionMilli).toBe(250_000);
  expect(byDoc('Sİ-019').doseDeviation).toMatchObject({
    limitPct: 20,
    tankCount: 3,
    items: [{ materialName: 'Topaz 100 EC', deviationPct: 900 }],
  });
});
