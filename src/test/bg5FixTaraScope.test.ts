import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// Gate BG5 G-25 (bw8h-materials-tara.md §15 F-25): the tara mock scope of an Owner over the whole organisation (an empty
// `farmIds`) is the orchards that user holds (`user.farms`, as the other modules), not the demo farms f1 / f2.

type Answer = { data?: { docNo?: string }[]; error?: { code: string } };
async function get(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, body: (await response.json()) as Answer };
}

test('F-25: teskilat@ reads the journal of its own «Sezon Bağı» (no 403)', async () => {
  const { status } = await get('teskilat@shoomla.az', '/tara-moves?farmId=f4&page=1&limit=30');
  expect(status).toBe(200);
});

test('F-25: bos@ reads the journal of its own «Test Bağı» (no 403)', async () => {
  const { status } = await get('bos@shoomla.az', '/tara-moves?farmId=f3&page=1&limit=30');
  expect(status).toBe(200);
});

test('F-25: bos@ «Bütün bağlar» lists no receipt of the demo organisation', async () => {
  const { status, body } = await get('bos@shoomla.az', '/tara-moves?farmId=all&page=1&limit=30');
  expect(status).toBe(200);
  expect(body.data).toEqual([]);
});

test('F-25: teskilat@ is still refused a demo farm it does not hold', async () => {
  const { status, body } = await get(
    'teskilat@shoomla.az',
    '/tara-moves?farmId=f1&page=1&limit=30',
  );
  expect(status).toBe(403);
  expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
});

test('F-25 regression: sahib@ keeps Quba Bağı', async () => {
  const { status, body } = await get('sahib@shoomla.az', '/tara-moves?farmId=f1&page=1&limit=30');
  expect(status).toBe(200);
  expect(body.data!.length).toBeGreaterThan(0);
});
