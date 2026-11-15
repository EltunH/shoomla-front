import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// Export scope (found in S3 B20c): the `fw`, `tabel`, `anbar` and `ziyan` files read the orchards the user holds, like
// `kvartal` and the journal / tabel reads, not only Quba and Şamaxı. The seed has no work line, attendance day, stock
// batch or Ziyan record on the season orchards (f4 / f5), so each test copies one Quba record of each there.

type Answer = {
  data?: { rowCount: number; content?: string };
  error?: { code: string };
};
async function get(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, body: (await response.json()) as Answer };
}
async function file(email: string, query: string) {
  const { status, body } = await get(email, `/exports?${query}`);
  expect(status).toBe(200);
  return body.data!.content!.slice(1).split('\r\n').slice(1);
}

/** Copies of one Quba record of each export type onto the given orchards. */
function seedOn(...farmIds: string[]) {
  const entry = db.workEntries.find((item) => item.farmId === 'f1')!;
  const day = db.attendanceDays.find((item) => item.farmId === 'f1')!;
  const batch = db.stockBatches.find((item) => item.farmId === 'f1' && item.inStockMilli > 0)!;
  const disposal = db.disposals.find(
    (item) => item.farmId === 'f1' && !item.id.startsWith('dsp-wo-'),
  )!;
  for (const farmId of farmIds) {
    db.workEntries = [...db.workEntries, { ...entry, id: `we-${farmId}`, farmId }];
    db.attendanceDays = [...db.attendanceDays, { ...day, farmId }];
    db.stockBatches = [...db.stockBatches, { ...batch, id: `sb-${farmId}`, farmId }];
    db.disposals = [...db.disposals, { ...disposal, id: `dsp-${farmId}`, farmId }];
  }
  return day.day.slice(0, 7);
}

/** `ziyan` has no «Bağ» column (P:14248); the other three name the orchard on every row. */
const NAMED = ['fw', 'tabel', 'anbar'];

test('sezon@ on Sezon Bağı: fw, tabel, anbar and ziyan count and write its own rows', async () => {
  const month = seedOn('f4');
  for (const type of [...NAMED, 'ziyan']) {
    const query = `type=${type}&farmId=f4&month=${month}`;
    const preview = await get('sezon@shoomla.az', `/exports/preview?${query}`);
    expect([type, preview.status]).toEqual([type, 200]);
    const count = preview.body.data!.rowCount;
    expect([type, count > 0]).toEqual([type, true]);
    const rows = await file('sezon@shoomla.az', query);
    expect(rows).toHaveLength(count);
    if (NAMED.includes(type)) {
      expect([type, rows.every((line) => line.includes('"Sezon Bağı"'))]).toEqual([type, true]);
    }
  }
});

test('teskilat@ «Bütün bağlar»: the files cover Sezon Bağı and Böyük Bağ, not Quba or Şamaxı', async () => {
  const month = seedOn('f4', 'f5');
  for (const type of NAMED) {
    const body = (await file('teskilat@shoomla.az', `type=${type}&month=${month}`)).join('\n');
    expect([type, body.includes('"Sezon Bağı"'), body.includes('"Böyük Bağ"')]).toEqual([
      type,
      true,
      true,
    ]);
    expect([type, /Quba Bağı|Şamaxı Bağı/.test(body)]).toEqual([type, false]);
  }
  // Sezon Bağı's seeded tree loss (ls-s2-1, 120 trees of e-s2) and the two copied disposals; Quba's and Şamaxı's Ziyan
  // rows are outside the scope.
  const ziyan = await file('teskilat@shoomla.az', 'type=ziyan');
  expect(ziyan).toHaveLength(3);
  expect(ziyan[0]).toContain(
    '"Ağac itkisi";"Fuji — Alma bağı · 1-ci kvartal · cərgə 13–16";"";"120 ağac"',
  );
});

test('an orchard outside the user scope is refused for every type', async () => {
  for (const type of [...NAMED, 'ziyan', 'kvartal']) {
    const preview = await get('sezon@shoomla.az', `/exports/preview?type=${type}&farmId=f1`);
    expect([type, preview.status, preview.body.error?.code]).toEqual([
      type,
      403,
      'FORBIDDEN_SCOPE',
    ]);
  }
});
