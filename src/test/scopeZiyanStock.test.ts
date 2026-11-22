import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// S3 F1c (inventory docs/inventory/drafts/scope-ziyan-stock-f1c.md, findings 2026-11-15): the Ziyan journal and the
// materials stock reads cover the orchards the user holds (`user.farms`, as the export files), not only Quba and
// Şamaxı. Seed: Sezon Bağı f4 has the tree loss ls-s2-1 (120 Fuji trees) and, seed S-1, one stock batch of «Karbamid»;
// teskilat@ holds f4 + f5 under «Bütün bağlar»; sezon@ holds f4 + f5; sahib@ holds Quba + Şamaxı.

type Row = { farmId?: string; farmName?: string; name?: string; inStockMilli?: number };
type Answer = {
  data?: { stats?: { rowCount: number; treeTotal: number } } & Row[];
  error?: { code: string };
};
async function get(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, body: (await response.json()) as Answer };
}

test('I-1: sezon@ on Sezon Bağı reads its own Ziyan rows (the 120-tree loss)', async () => {
  const { status, body } = await get('sezon@shoomla.az', '/finance/write-offs?farmId=f4');
  expect(status).toBe(200);
  expect(body.data!.stats!.rowCount).toBe(1);
  expect(body.data!.stats!.treeTotal).toBe(120);
});

test('I-1: teskilat@ «Bütün bağlar» reads only Sezon Bağı and Böyük Bağ rows', async () => {
  const { status, body } = await get('teskilat@shoomla.az', '/finance/write-offs');
  expect(status).toBe(200);
  expect(body.data!.stats!.rowCount).toBe(1);
  expect(body.data!.stats!.treeTotal).toBe(120);
});

test('I-1 regression: sahib@ «Bütün bağlar» keeps Quba and Şamaxı (4 rows)', async () => {
  const { body } = await get('sahib@shoomla.az', '/finance/write-offs');
  expect(body.data!.stats!.rowCount).toBe(4);
});

test('I-5: an orchard the user does not hold answers 403 FORBIDDEN_SCOPE', async () => {
  const { status, body } = await get('sezon@shoomla.az', '/finance/write-offs?farmId=f1');
  expect(status).toBe(403);
  expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
});

test('I-3, I-6: sezon@ on Sezon Bağı reads its seeded stock row', async () => {
  const { status, body } = await get('sezon@shoomla.az', '/materials/stock?farmId=f4&limit=100');
  expect(status).toBe(200);
  const live = body.data!.filter((row) => (row.inStockMilli ?? 0) > 0);
  // BW8h1: the DTO's `name`.
  expect(live.map((row) => row.name)).toEqual(['Karbamid']);
});

test('I-3: teskilat@ «Bütün bağlar» stock names only its own orchards', async () => {
  // BW8h1: «Bütün bağlar» is `farmId=all` on the wire (owner Q446 a; drift #4 removed).
  const { body } = await get('teskilat@shoomla.az', '/materials/stock?farmId=all&limit=100');
  const names = [...new Set(body.data!.map((row) => row.farmName))];
  expect(names).toEqual(['Sezon Bağı']);
});

test('I-3: the field records of «Bütün bağlar» hold no Quba / Şamaxı row for teskilat@', async () => {
  const { body } = await get('teskilat@shoomla.az', '/materials/field?limit=100');
  expect(body.data!.filter((row) => row.farmId === 'f1' || row.farmId === 'f2')).toEqual([]);
});

test('I-5: materials of an orchard the user does not hold read empty', async () => {
  const { body } = await get('sezon@shoomla.az', '/materials/stock?farmId=f1&limit=100');
  expect(body.data).toEqual([]);
});

test('I-3 regression: sahib@ «Bütün bağlar» stock keeps Quba and Şamaxı', async () => {
  const { body } = await get('sahib@shoomla.az', '/materials/stock?farmId=all&limit=100');
  expect([...new Set(body.data!.map((row) => row.farmName))]).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
});
