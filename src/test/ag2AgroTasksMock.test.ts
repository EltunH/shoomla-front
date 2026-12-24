import { agronomyOf } from '@/mocks/agronomy';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';

// Slice AG2 (docs/inventory/drafts/ag2-agronomy-cards.md «MSW mock»): the card's mock-only keys on `/v1/agro-tasks`
// (BR-128, BR-129, BR-131 .. BR-133), derived from the mock's own records: the linked work entries without the
// cancelled ones, the fact from their material lines, the evaluation with the repeat's number, the evaluation due days,
// and the field-work completion's recommendation diff reading the same store.

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';

type Row = {
  id: string;
  docNo?: string;
  status: string;
  state?: string;
  parcelId: string | null;
  authorName: string | null;
  doneNote: string | null;
  target?: string | null;
  method?: string | null;
  materials?: { materialId: string; name: string; doseMilli: number | null; doseUnit: string }[];
  varieties?: { id: string; name: string }[];
  links?: { workEntryId: string; docNo: string; workDate: string; status: string }[];
  fact?: {
    workEntryId: string;
    docNo: string;
    materials: {
      name: string;
      usedMilli: number;
      unit: string;
      actualDoseMilli: number | null;
      doseUnit: string | null;
      deviationPct: number | null;
    }[];
    diffReason: string | null;
    doseReason: string | null;
  }[];
  evaluation?: {
    result: string;
    byName: string | null;
    at: string;
    repeatDocNo: string | null;
  } | null;
  evaluationDueDays?: number;
};

async function rowsOf(farmId: string) {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const response = await fetch(`${v1}/agro-tasks?farmId=${farmId}&limit=100`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: Row[] }).data;
}

const byState = (rows: Row[], state: string) => rows.filter((row) => row.state === state);

describe('AG2 mock: the card keys', () => {
  test('M1: links leave out cancelled entries; the in-work row is the AQ-001 Topaz spray Sİ-031', async () => {
    const rows = await rowsOf('f1');
    const inWork = byState(rows, 'IN_WORK')[0]!;
    expect(inWork.docNo).toBe('AQ-001');
    expect(inWork.links).toEqual([
      { workEntryId: 'we-26', docNo: 'Sİ-031', workDate: '2026-10-26', status: 'PENDING' },
    ]);
    // The record also names the cancelled Sİ-006: it is neither listed nor counted.
    const record = db.agroTasks.find((item) => item.id === inWork.id)!;
    expect(record.entryIds).toContain('we-1');
    expect(inWork.materials?.map((line) => line.name)).toEqual(['Topaz 100 EC']);
    // Every structured shape the card shows is in the seed.
    expect(rows.some((row) => row.parcelId === null && !row.target && !row.materials?.length)).toBe(
      true,
    );
    const twoMaterials = rows.find((row) => (row.materials?.length ?? 0) === 2)!;
    expect(twoMaterials.target).toBeNull();
    expect(twoMaterials.materials?.some((line) => line.doseMilli === null)).toBe(true);
    expect(rows.some((row) => row.varieties?.some((item) => item.name === 'Golden'))).toBe(true);
    expect(rows.some((row) => row.method === 'SPRAY')).toBe(true);
    const done = byState(rows, 'DONE');
    expect(done.some((row) => row.doneNote !== null)).toBe(true);
    expect(done.some((row) => row.doneNote === null && row.authorName === null)).toBe(true);
  });

  test('M2: the fact of a completed link carries the use, the dose off the norm and its reason', async () => {
    const executed = byState(await rowsOf('f1'), 'EXECUTED');
    const withDose = executed.find((row) => row.fact?.some((item) => item.docNo === 'Sİ-019'))!;
    expect(withDose.links?.map((link) => link.docNo)).toEqual(['Sİ-027', 'Sİ-019']);
    const fact = withDose.fact!.find((item) => item.docNo === 'Sİ-019')!;
    expect(fact.materials).toEqual([
      {
        materialId: 'mat-f1-topaz',
        name: 'Topaz 100 EC',
        usedMilli: 1_000,
        unit: 'L',
        unitKey: 'LITRE',
        actualDoseMilli: 400_000,
        doseUnit: 'ML_PER_100L',
        deviationPct: 900,
      },
    ]);
    expect(fact.doseReason).toBe('Zərərverici sıxlığına görə güclü doza');
    expect(fact.diffReason).toBeNull();
  });

  test('M3: the evaluation answers who and the repeat number; the due days count from the latest done link', async () => {
    const rows = await rowsOf('f1');
    const effective = rows.find((row) => row.evaluation?.result === 'EFFECTIVE')!;
    expect(effective.evaluation).toMatchObject({ byName: 'Elçin Şəfa', repeatDocNo: null });
    expect(effective.evaluationDueDays).toBe(0);
    const repeat = rows.find((row) => row.evaluation?.result === 'REPEAT')!;
    const repeated = rows.find((row) => row.docNo === repeat.evaluation?.repeatDocNo);
    expect(repeated?.state).toBe('OPEN');
    const due = rows.find((row) => row.state === 'EXECUTED' && !row.evaluation)!;
    const latest = due
      .links!.map((link) => link.workDate)
      .sort()
      .at(-1)!;
    expect(due.evaluationDueDays).toBe(
      Math.round((Date.parse(todayIso()) - Date.parse(latest)) / 86_400_000),
    );
    expect(
      rows.filter((row) => row.state !== 'EXECUTED').every((row) => row.evaluationDueDays === 0),
    ).toBe(true);
    // A partial line of yesterday is the latest: under five days, no due line.
    const entry = db.workEntries.find((item) => item.id === due.links![0]!.workEntryId)!;
    const record = db.agroTasks.find((item) => item.id === due.id)!;
    db.workEntries.push({
      ...entry,
      id: 'we-ag2',
      docNo: 'Sİ-990',
      status: 'PARTIAL',
      businessDate: addDaysIso(todayIso(), -1),
    });
    record.entryIds.push('we-ag2');
    const again = (await rowsOf('f1')).find((row) => row.id === due.id)!;
    expect(again.state).toBe('EXECUTED');
    expect(again.evaluationDueDays).toBe(0);
  });

  test('M4: the field-work completion diff reads the recommendation store', () => {
    const entry = db.workEntries.find((item) => item.id === 'we-26')!;
    expect(agronomyOf(entry, [{ materialId: 'mat-f1-topaz' }])).toBeNull();
    const record = db.agroTasks.find((item) => item.entryIds.includes('we-26'))!;
    record.materials = [
      {
        materialId: 'mat-f1-bordo',
        name: 'Bordo qarışığı',
        doseMilli: 3_000,
        doseUnit: 'KG_PER_HA',
      },
    ];
    expect(agronomyOf(entry, [{ materialId: 'mat-f1-topaz' }])).toEqual({
      kind: 'DIFF',
      recommendationNo: record.docNo,
      missing: ['Bordo qarışığı'],
      extra: ['Topaz 100 EC'],
    });
  });
});
