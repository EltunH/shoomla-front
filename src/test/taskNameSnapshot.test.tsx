// Vault fix A2 (R-25, backend vault 3.10-registry.md:73 «tarixi jurnal sətirləri yazılma anındakı adı saxlayır», with
// references by id; owner Q249 a): a work line keeps the task type's name of the moment it was written. A later rename
// in «Reyestr › Əməliyyatlar» changes the pickers and the new lines, never the journal, its detail, the attendance
// report, the parcel timeline or the journal file. The unit lock and the pickers still go by id (RC5).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const OLD = 'Budama';
const NEW = 'Budama (yeni ad)';
const budama = () => TASK_TYPES.find((item) => item.farmId === 'f1' && item.name === OLD)!;
const byDoc = (docNo: string) => db.workEntries.find((entry) => entry.docNo === docNo)!;

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${issueSession(owner.id).accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  expect(response.status).toBeLessThan(300);
  return ((await response.json()) as { data: T }).data;
}

/** The registry rename of the task type (what the PATCH of «Reyestr › Əməliyyatlar» stores). */
function renameBudama() {
  const record = budama();
  record.name = NEW;
  return record.id;
}

describe('the backend keeps the written name (R-25, Q249 a)', () => {
  test('the journal list and one line keep «Budama» after the rename', async () => {
    const id = renameBudama();
    const rows = await call<{ taskTypeId: string; taskName: string; docNo: string }[]>(
      '/work-entries?farmId=f1&limit=100',
    );
    const lines = rows.filter((row) => row.taskTypeId === id);
    expect(lines.length).toBeGreaterThan(0);
    expect(new Set(lines.map((row) => row.taskName))).toEqual(new Set([OLD]));
    const one = await call<{ taskName: string }>(`/work-entries/${byDoc('Sİ-001').id}?farmId=f1`);
    expect(one.taskName).toBe(OLD);
  });

  test('a line written after the rename stores the new name', async () => {
    const id = renameBudama();
    // The plan body and its 201 `WorkPlanResponseDTO` (BW8g2); tomorrow by the local day.
    const created = await call<{ entries: { taskName: string }[] }>('/work-entries', {
      method: 'POST',
      body: JSON.stringify({
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        businessDate: addDaysIso(todayIso(), 1),
        responsibleId: 'u-owner',
        payMode: 'DAILY',
        workers: [],
        staffIds: ['emp-f1-1'],
        entries: [{ parcelId: 'f1k1', taskTypeId: id, planText: 'x' }],
      }),
    });
    expect(created.entries.map((entry) => entry.taskName)).toEqual([NEW]);
  });

  test('the attendance report keeps the written name of a staff line', async () => {
    // The staff line list is the mock's BR-47 extra `lines` (BW8g5).
    type Report = {
      staff: { lines: { id: string; taskTypeId: string; taskName: string }[] }[];
    };
    const path = '/work-entries/attendance?farmId=f1&month=2026-10';
    const before = (await call<Report>(path)).staff.flatMap((person) => person.lines);
    const sample = before[0]!;
    const record = TASK_TYPES.find((item) => item.id === sample.taskTypeId)!;
    const written = record.name;
    record.name = `${written} (yeni ad)`;
    const after = (await call<Report>(path)).staff.flatMap((person) => person.lines);
    expect(after.find((entry) => entry.id === sample.id)?.taskName).toBe(written);
  });

  test('the parcel timeline and the journal file keep «Budama»', async () => {
    renameBudama();
    const timeline = await call<{ items: { item: { docNo?: string; workType?: string } }[] }>(
      '/parcels/f1k4/timeline?farmId=f1&group=ALL&limit=100',
    );
    const work = JSON.stringify(timeline);
    expect(work).toContain(`"workType":"${OLD}"`);
    expect(work).not.toContain(NEW);

    const file = await call<{ content: string }>('/exports?type=fw&farmId=f1');
    const line = file.content.split('\r\n').find((row) => row.includes('Sİ-001'));
    expect(line).toContain(OLD);
    expect(line).not.toContain(NEW);
  });
});

describe('the journal shows the written name', () => {
  test('a renamed task type: the journal row and the entry detail say «Budama»', async () => {
    renameBudama();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) await user.click(clear);
    const row = (await screen.findByText('Sİ-001')).closest('tr')!;
    await waitFor(() => expect(within(row).getByText(OLD)).toBeInTheDocument());
    expect(within(row).queryByText(NEW)).toBeNull();
    await user.click(
      within(row).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-001' }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: /Sİ-001/ });
    expect(within(dialog).getByText(new RegExp(`Sİ-001 · .* · ${OLD}$`))).toBeInTheDocument();
  });
});
