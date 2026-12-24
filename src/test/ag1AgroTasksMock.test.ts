import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';

// Slice AG1 (docs/inventory/drafts/ag1-agronomy-shell.md «MSW mock the build needs»): the shared `/v1/agro-tasks` mock as
// the real backend answers it (backend `src/modules/agronomy/`, live scripts/parity/ag/out/ag0-backend.txt): rights,
// validation, order, the 409, the journal rows; and the mock-only extensions (`docNo`, `dueDate`, the derived `state`,
// `isLate`, `meta.openCount`, `meta.lateCount`) derived from the mock's own records.

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';

type Row = {
  id: string;
  farmId: string;
  parcelId: string | null;
  text: string;
  status: string;
  taskDate: string;
  createdAt: string;
  docNo?: string;
  dueDate?: string | null;
  state?: string;
  isLate?: boolean;
  lateDays?: number | null;
  doneNote?: string | null;
  doneByName?: string | null;
  authorName?: string | null;
};
type Answer = {
  status: number;
  data?: Row | Row[];
  meta?: { total: number; openCount?: number; lateCount?: number };
  error?: { code: string; rule?: string; details?: unknown };
};

async function send(email: string, method: string, path: string, body?: unknown): Promise<Answer> {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, ...((await response.json()) as Omit<Answer, 'status'>) };
}

const list = async (email: string, query: string) => {
  const answer = await send(email, 'GET', `/agro-tasks?${query}`);
  return { ...answer, rows: (answer.data ?? []) as Row[] };
};
const uuid = () => crypto.randomUUID();
const activeParcel = (farmId: string) =>
  db.parcels.find((parcel) => parcel.farmId === farmId && parcel.status === 'ACTIVE')!;

describe('AG1 mock: the list as the backend reads it', () => {
  test('M1: every state on f1, late first, then the open ones by the newest day; the counts derive from the rows', async () => {
    const { status, rows, meta } = await list(SAHIB, 'farmId=f1&limit=100');
    expect(status).toBe(200);
    expect(new Set(rows.map((row) => row.state))).toEqual(
      new Set(['OPEN', 'IN_WORK', 'EXECUTED', 'DONE']),
    );
    expect(rows[0]?.isLate).toBe(true);
    const open = rows.filter(
      (row) => !row.isLate && (row.state === 'OPEN' || row.state === 'IN_WORK'),
    );
    expect(rows.slice(1, open.length + 1)).toEqual(open);
    expect(open.map((row) => row.taskDate)).toEqual(
      [...open.map((row) => row.taskDate)].sort().reverse(),
    );
    expect(meta?.total).toBe(rows.length);
    expect(meta?.openCount).toBe(
      rows.filter((row) => row.state === 'OPEN' || row.state === 'IN_WORK').length,
    );
    expect(meta?.lateCount).toBe(rows.filter((row) => row.isLate).length);
    expect(meta?.lateCount).toBe(1);
    expect(rows.some((row) => row.parcelId === null && row.status === 'OPEN')).toBe(true);
    expect(rows.every((row) => /^AQ-\d{3}$/.test(row.docNo ?? ''))).toBe(true);
  });

  test('M2: late only with a due day before today; a due of today is not late; the pill cause goes with «Görülüb»', async () => {
    const { rows } = await list(SAHIB, 'farmId=f1&limit=100');
    const late = rows.find((row) => row.isLate)!;
    expect(late.dueDate! < todayIso()).toBe(true);
    expect(late.lateDays).toBeGreaterThan(0);
    const dueToday = rows.find((row) => row.status === 'OPEN' && !row.isLate)!;
    const record = db.agroTasks.find((item) => item.id === dueToday.id)!;
    record.dueDate = todayIso();
    const again = await list(SAHIB, 'farmId=f1&limit=100');
    expect(again.rows.find((row) => row.id === dueToday.id)?.isLate).toBe(false);
    expect(again.meta?.lateCount).toBe(1);
    record.dueDate = addDaysIso(todayIso(), -1);
    expect((await list(SAHIB, 'farmId=f1&limit=100')).meta?.lateCount).toBe(2);
    const closed = await send(SAHIB, 'POST', `/agro-tasks/${late.id}/done`, { farmId: 'f1' });
    expect(closed.status).toBe(200);
    expect((await list(SAHIB, 'farmId=f1&limit=100')).meta?.lateCount).toBe(1);
  });

  test('M3: f4 holds more than the default page of 20, f5 a few, f2 and f3 none; status and priority filter', async () => {
    const f4 = await list('sezon@shoomla.az', 'farmId=f4');
    expect(f4.meta?.total).toBeGreaterThan(20);
    expect(f4.rows).toHaveLength(20);
    expect((await list('sezon@shoomla.az', 'farmId=f5')).meta?.total).toBeGreaterThan(0);
    expect((await list(SAHIB, 'farmId=f2')).meta?.total).toBe(0);
    expect((await list('yeni@shoomla.az', 'farmId=f3')).meta?.total).toBe(0);
    const open = await list(SAHIB, 'farmId=f1&status=OPEN&limit=100');
    expect(open.rows.every((row) => row.status === 'OPEN')).toBe(true);
    const all = await list(SAHIB, 'farmId=f1&limit=100');
    expect(open.meta?.total).toBe(all.rows.filter((row) => row.status === 'OPEN').length);
    const urgent = await list(SAHIB, 'farmId=f1&priority=URGENT&limit=100');
    expect(urgent.rows.length).toBeLessThan(all.rows.length);
  });

  test('M4: the reads of the backend’s rights: Mühasib and Operator 403 FORBIDDEN_SCOPE; status / priority 422', async () => {
    for (const email of ['muhasib@shoomla.az', 'operator@shoomla.az']) {
      const answer = await list(email, 'farmId=f1');
      expect(answer.status).toBe(403);
      expect(answer.error?.code).toBe('FORBIDDEN_SCOPE');
    }
    for (const email of ['menecer@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
      expect((await list(email, 'farmId=f1')).status).toBe(200);
    }
    expect((await list(SAHIB, 'farmId=f1&status=a%C3%A7%C4%B1q')).status).toBe(422);
    expect((await list(SAHIB, 'farmId=f1&priority=HIGH')).status).toBe(422);
  });
});

describe('AG1 mock: create and «Görülüb»', () => {
  test('M5: create as the backend: Sahib and Aqronom; Menecer and Viewer 403; the farm day, the author, OPEN', async () => {
    for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
      const refused = await send(email, 'POST', '/agro-tasks', {
        clientUuid: uuid(),
        farmId: 'f1',
        text: 'Monilioz əlaməti var',
      });
      expect(refused.status).toBe(403);
      expect(refused.error?.code).toBe('FORBIDDEN_SCOPE');
    }
    const clientUuid = uuid();
    const body = {
      clientUuid,
      farmId: 'f1',
      parcelId: activeParcel('f1').id,
      text: '  Monilioz əlaməti var  ',
      priority: 'URGENT',
    };
    const made = await send('aqronom@shoomla.az', 'POST', '/agro-tasks', body);
    expect(made.status).toBe(201);
    const row = made.data as Row;
    expect(row).toMatchObject({
      text: 'Monilioz əlaməti var',
      status: 'OPEN',
      state: 'OPEN',
      taskDate: todayIso(),
      authorName: 'Zaur Əliyev',
    });
    const { rows } = await list(SAHIB, 'farmId=f1&limit=100');
    const numbers = rows.map((item) => Number(item.docNo?.slice(3)));
    expect(Number(row.docNo?.slice(3))).toBe(Math.max(...numbers));
    const replay = await send('aqronom@shoomla.az', 'POST', '/agro-tasks', body);
    expect(replay.status).toBe(201);
    expect((replay.data as Row).id).toBe(row.id);
  });

  test('M6: create refusals: text under 5 or over 200, a parcel of another farm, an unknown priority', async () => {
    const post = (extra: object) =>
      send(SAHIB, 'POST', '/agro-tasks', { clientUuid: uuid(), farmId: 'f1', ...extra });
    expect((await post({ text: ' abcd ' })).status).toBe(422);
    expect((await post({ text: 'x'.repeat(201) })).status).toBe(422);
    expect((await post({ text: 'Monilioz', priority: 'HIGH' })).status).toBe(422);
    const parcel = await post({ text: 'Monilioz', parcelId: activeParcel('f2').id });
    expect(parcel.status).toBe(422);
    expect(parcel.error).toMatchObject({ rule: '3.10.5-fk', details: { field: 'parcelId' } });
  });

  test('M7: «Görülüb» as the backend: Aqronom 403; 200 with the closer and the note; again 409; another farm 404; note over 200 422; blank note null', async () => {
    const { rows } = await list(SAHIB, 'farmId=f1&status=OPEN&limit=100');
    const [first, second] = rows;
    const refused = await send('aqronom@shoomla.az', 'POST', `/agro-tasks/${first!.id}/done`, {
      farmId: 'f1',
    });
    expect(refused.status).toBe(403);
    expect(
      (await send(SAHIB, 'POST', `/agro-tasks/${first!.id}/done`, { farmId: 'f2' })).status,
    ).toBe(404);
    expect(
      (
        await send(SAHIB, 'POST', `/agro-tasks/${first!.id}/done`, {
          farmId: 'f1',
          doneNote: 'x'.repeat(201),
        })
      ).status,
    ).toBe(422);
    const done = await send('menecer@shoomla.az', 'POST', `/agro-tasks/${first!.id}/done`, {
      farmId: 'f1',
      doneNote: ' Sİ-0042 ilə görüldü ',
    });
    expect(done.status).toBe(200);
    expect(done.data).toMatchObject({
      status: 'DONE',
      state: 'DONE',
      doneByName: 'Tural Quliyev',
      doneNote: 'Sİ-0042 ilə görüldü',
    });
    const again = await send(SAHIB, 'POST', `/agro-tasks/${first!.id}/done`, { farmId: 'f1' });
    expect(again.status).toBe(409);
    expect(again.error).toMatchObject({ code: 'STALE_UPDATE', rule: '3.0.4-2' });
    const blank = await send(SAHIB, 'POST', `/agro-tasks/${second!.id}/done`, {
      farmId: 'f1',
      doneNote: '   ',
    });
    expect((blank.data as Row).doneNote).toBeNull();
  });

  test('M8: the journal rows: agronomy agro_task_created and agro_task_done with the record and its number', async () => {
    const made = await send(SAHIB, 'POST', '/agro-tasks', {
      clientUuid: uuid(),
      farmId: 'f1',
      text: 'Monilioz əlaməti var',
    });
    const row = made.data as Row;
    await send(SAHIB, 'POST', `/agro-tasks/${row.id}/done`, { farmId: 'f1', doneNote: 'Görüldü' });
    const written = db.auditLog.filter((item) => item.sourceEntityId === row.id);
    expect(written.map((item) => [item.sourceModule, item.operation, item.farmId])).toEqual([
      ['agronomy', 'agro_task_created', 'f1'],
      ['agronomy', 'agro_task_done', 'f1'],
    ]);
    expect(written[0]?.docNo).toBe(row.docNo);
    expect(written[0]?.diff).toEqual(
      expect.arrayContaining([{ field: 'text', old: null, new: 'Monilioz əlaməti var' }]),
    );
  });
});
