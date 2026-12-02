import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// Gate BG6 G-18 (bw7-all-farms-finance.md A-21 / A-24): the finance mock scope of an Owner over the whole organisation
// (an empty `farmIds`) is the orchards that user holds (`user.farms`), not the demo farms f1 / f2. bos@ holds only the
// empty Test Bağı (f3), teskilat@ Sezon Bağı and Böyük Bağ (f4 / f5).

type Answer = { data?: unknown; error?: { code: string } };
async function get(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, body: (await response.json()) as Answer };
}

const LISTS = [
  '/finance/events?farmId=all&kind=INCOME&page=1&limit=100',
  '/finance/events?farmId=all&kind=EXPENSE&group=PAYABLE&page=1&limit=100',
  '/finance/events?farmId=all&kind=EXPENSE&group=REST&page=1&limit=100',
  '/finance/events?farmId=all&kind=CAPEX&page=1&limit=100',
  '/finance/shipments?farmId=all&page=1&limit=100',
  '/finance/storage-lots?farmId=all&page=1&limit=100',
  '/finance/damage-journal?farmId=all&page=1&limit=100',
  '/accounts/cashbook?farmId=all&page=1&limit=100',
  '/balances?farmId=all&side=PAYABLE&page=1&limit=100',
  '/balances/nisye?farmId=all&page=1&limit=100',
];

/** The rows of a page answer or of a `{ rows }` answer (shipments, storage lots), each as JSON. */
const rowsOf = (body: Answer) =>
  (Array.isArray(body.data) ? body.data : (body.data as { rows: unknown[] }).rows).map((row) =>
    JSON.stringify(row),
  );

describe.each(['bos@shoomla.az', 'teskilat@shoomla.az'])('G-18 %s «Bütün bağlar»', (email) => {
  test.each(LISTS)('%s lists no record of the demo farms', async (path) => {
    const { status, body } = await get(email, path);
    expect(status).toBe(200);
    const sahib = new Set(rowsOf((await get('sahib@shoomla.az', path)).body));
    const rows = rowsOf(body);
    expect(rows.filter((row) => sahib.has(row))).toEqual([]);
    if (email === 'bos@shoomla.az') expect(rows).toEqual([]);
  });

  test('the income summary counts no sale of the demo farms', async () => {
    const { status, body } = await get(email, '/finance/income-summary?farmId=all');
    expect(status).toBe(200);
    expect(JSON.stringify(body)).not.toMatch(/612000|Quba|Şamaxı/);
  });
});

test('G-18: teskilat@ is still refused a demo farm it does not hold', async () => {
  const { status, body } = await get(
    'teskilat@shoomla.az',
    '/finance/events?farmId=f1&kind=INCOME&page=1&limit=100',
  );
  expect(status).toBe(403);
  expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
});

test('G-18 regression: sahib@ «Bütün bağlar» keeps the demo farms', async () => {
  for (const path of LISTS) {
    const { status, body } = await get('sahib@shoomla.az', path);
    expect(status).toBe(200);
    expect(rowsOf(body).length, path).toBeGreaterThan(0);
  }
});
