import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// Slice AG5 (docs/inventory/drafts/ag5-agronomy-save-done.md «MSW mock»): the create with the structured
// keys, the text optional when they are sent (Q689 a), a duplicate preparation refused (BR-137), the target added to
// the organisation's list once under the name fold (Q699 a, BR-135) with its journal row.

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';

type Answer = {
  status: number;
  data?: Record<string, unknown>;
  error?: { code: string; details?: unknown };
};

async function create(body: object, email = SAHIB): Promise<Answer> {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}/agro-tasks`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ clientUuid: crypto.randomUUID(), farmId: 'f1', ...body }),
  });
  return { status: response.status, ...((await response.json()) as Omit<Answer, 'status'>) };
}

const topaz = { materialId: 'mat-f1-topaz', doseMilli: 1_500, doseUnit: 'L_PER_HA' };

describe('AG5 agro-tasks mock: the structured create', () => {
  test('M1: structured keys stored and answered; text may be empty then; a text-only create still needs 5', async () => {
    const made = await create({
      parcelId: 'f1k1',
      text: '',
      target: 'Unlu şeh',
      materials: [topaz, { materialId: 'mat-f1-bordo', doseUnit: 'KG_PER_HA' }],
      method: 'SPRAY',
      dueDate: todayIso(),
      varietyIds: ['var-f1-golden'],
    });
    expect(made.status).toBe(201);
    expect(made.data).toMatchObject({
      text: '',
      target: 'Unlu şeh',
      method: 'SPRAY',
      dueDate: todayIso(),
      materials: [
        {
          materialId: 'mat-f1-topaz',
          name: 'Topaz 100 EC',
          doseMilli: 1_500,
          doseUnit: 'L_PER_HA',
        },
        { materialId: 'mat-f1-bordo', doseMilli: null, doseUnit: 'KG_PER_HA' },
      ],
      varieties: [{ id: 'var-f1-golden' }],
    });
    expect((await create({ text: '' })).status).toBe(422);
  });

  test('M2: the same preparation twice is refused on `materials`', async () => {
    const refused = await create({ text: '', target: 'Gənə', materials: [topaz, topaz] });
    expect(refused.status).toBe(422);
    expect(refused.error).toMatchObject({ code: 'VALIDATION', details: [{ field: 'materials' }] });
  });

  test('M3: a new target is added once with its journal row; a list name in another case takes the list name', async () => {
    const listed = await create({ text: '', target: ' MONİLİOZ ', materials: [topaz] });
    expect(listed.data?.target).toBe('Monilioz');
    expect(db.agroTargets).toHaveLength(0);
    const added = await create({ text: '', target: ' Yeni zərərverici ', materials: [topaz] });
    expect(added.data?.target).toBe('Yeni zərərverici');
    await create({ text: '', target: 'yeni ZƏRƏRVERİCİ', materials: [topaz] });
    expect(db.agroTargets).toEqual([{ name: 'Yeni zərərverici', farmId: 'f1' }]);
    const rows = db.auditLog.filter((row) => row.operation === 'agro_target_created');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      sourceModule: 'agronomy',
      farmId: 'f1',
      diff: [{ field: 'name', old: null, new: 'Yeni zərərverici' }],
    });
  });
});
