// RCV unit 3 (vault conformance, task_plan Step 3b): a catalogue name clash is 422 `VALIDATION` rule `3.10.5-unique`,
// not 409 `DUPLICATE` (3.10-registry.md:93, PLAN-registry R-e; owner Q207 .. Q264 «Tövsiyəm»), on a create and on a
// rename; a write the system rows refuse is 422 too (3.10-registry.md:94-95). Product categories keep their own rule
// (:93 «422 yox — mövcuda yönəlir», MORNING_QUESTIONS). The readers' field errors stay covered by the RC1 .. RC7
// dialog tests (I-54 and the like), which read the new answer.
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

type Answer = {
  status: number;
  data: unknown;
  error?: {
    code: string;
    rule?: string;
    details?: { field?: string; existing?: { name: string } };
  };
};

async function owner(method: string, path: string, body?: unknown): Promise<Answer> {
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
  const json = text ? (JSON.parse(text) as Omit<Answer, 'status'>) : { data: null };
  return { status: response.status, data: json.data, error: json.error };
}

type Row = { id: string; name: string; updatedAt: string; systemKey?: string | null };
const rows = async (path: string) => (await owner('GET', path)).data as Row[];
const userRow = async (path: string) => (await rows(path)).find((row) => !row.systemKey)!;
const baseRow = async (path: string) => (await rows(path)).find((row) => row.systemKey)!;

function expectUnique(answer: Answer, existing: string) {
  expect(answer.status).toBe(422);
  expect(answer.error?.code).toBe('VALIDATION');
  expect(answer.error?.rule).toBe('3.10.5-unique');
  expect(answer.error?.details?.field).toBe('name');
  expect(answer.error?.details?.existing?.name).toBe(existing);
}

describe('RCV-3 a name clash is 422 rule 3.10.5-unique (3.10-registry.md:93)', () => {
  test('U-1 create: units, loss reasons, products, varieties, task types, materials, finance categories', async () => {
    // BW8b1: units answer as the backend's `nameTaken()`, no `details` (BR-26); the body is `CreateUnitRequestDTO`.
    const unit = (await rows('/units'))[0]!;
    const unitClash = await owner('POST', '/units', {
      clientUuid: crypto.randomUUID(),
      name: unit.name,
      shortName: 'zz',
    });
    expect(unitClash.status).toBe(422);
    expect(unitClash.error?.rule).toBe('3.10.5-unique');
    expect(unitClash.error?.details).toBeUndefined();

    // BW8b2: loss reasons and products take the openapi bodies (`clientUuid`; a product's category by id).
    const reason = (await rows('/loss-reasons?farmId=f1'))[0]!;
    expectUnique(
      await owner('POST', '/loss-reasons', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: reason.name,
      }),
      reason.name,
    );

    const product = (await rows('/products?farmId=f1'))[0] as Row & { categoryId: string };
    expectUnique(
      await owner('POST', '/products', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: product.name,
        categoryId: product.categoryId,
      }),
      product.name,
    );

    const variety = (await rows('/varieties?farmId=f1'))[0] as Row & { productId: string };
    // BW8b3: the body is `CreateVarietyRequestDTO`.
    const clash = await owner('POST', '/varieties', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      productId: variety.productId,
      name: variety.name,
    });
    expect(clash.status).toBe(422);
    expect(clash.error?.rule).toBe('3.10.5-unique');

    const task = (await rows('/task-types?farmId=f1'))[0]!;
    expectUnique(
      // BW8b4: the body is `CreateTaskTypeRequestDTO`; a base row clashes by its stored (English) name.
      await owner('POST', '/task-types', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: task.name,
        unitId: null,
        workGroup: 'GENERAL',
        needsMaterial: false,
      }),
      task.name,
    );

    const material = (await rows('/materials/catalog?farmId=f1'))[0]!;
    expectUnique(
      // BW8b5: the body is `CreateMaterialRequestDTO`; a base row clashes by its stored (English) name.
      await owner('POST', '/materials/catalog', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: material.name,
        unitId: 'unit-piece',
      }),
      material.name,
    );

    // BW8b3: the body is `CreateFinCategoryRequestDTO`; a user row (a base row is answered by its English name).
    const category = await userRow('/fin-categories?farmId=f1');
    expectUnique(
      await owner('POST', '/fin-categories', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        type: 'EXPENSE',
        name: category.name,
      }),
      category.name,
    );
  });

  test('U-2 rename: a user row renamed to another row name is the same 422', async () => {
    const created = await owner('POST', '/loss-reasons', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      name: 'RCV səbəb',
    });
    const fresh = created.data as Row;
    const other = (await rows('/loss-reasons?farmId=f1'))[0]!;
    expectUnique(
      await owner('PATCH', `/loss-reasons/${fresh.id}`, {
        farmId: 'f1',
        name: other.name,
        updatedAt: fresh.updatedAt,
      }),
      other.name,
    );
    // BW8b3: the PATCH carries its `farmId`; the clash is another user row (any tip), «dwawd».
    const category = await userRow('/fin-categories?farmId=f1');
    expectUnique(
      await owner('PATCH', `/fin-categories/${category.id}`, {
        farmId: 'f1',
        name: 'DWAWD',
        updatedAt: category.updatedAt,
      }),
      'dwawd',
    );
  });

  test('U-3 a base / system row refuses a rename or a delete with 422 VALIDATION (3.10-registry.md:94-95)', async () => {
    const unit = await baseRow('/units');
    for (const answer of [
      await owner('PATCH', `/units/${unit.id}`, { name: 'Başqa', updatedAt: unit.updatedAt }),
      await owner('DELETE', `/units/${unit.id}`),
    ]) {
      expect(answer.status).toBe(422);
      expect(answer.error?.code).toBe('VALIDATION');
    }
    for (const path of ['/products', '/task-types', '/fin-categories', '/loss-reasons']) {
      const base = await baseRow(`${path}?farmId=f1`);
      // BW8b1: the DELETE carries its `farmId` (openapi), so this is the mock's own refusal, not the guard's.
      const removed = await owner('DELETE', `${path}/${base.id}?farmId=f1`);
      expect(removed.status, path).toBe(422);
      expect(removed.error?.code, path).toBe('VALIDATION');
    }
    const kommunal = (await rows('/fin-categories?farmId=f1')).find(
      (row) => row.systemKey === 'UTILITIES',
    )!;
    const renamed = await owner('PATCH', `/fin-categories/${kommunal.id}`, {
      farmId: 'f1',
      name: 'Kommunal 2',
      updatedAt: kommunal.updatedAt,
    });
    expect(renamed.status).toBe(422);
  });
});
