import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import type { WorkEntry } from '@/features/field-work';
import type { AttendanceSheet } from '@/mocks/attendance';
import { db, softDelete } from '@/mocks/db';
import { EMPLOYEES, TASK_TYPES, WORKER_CATEGORIES, staffNameOf } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

// S3 BW2a (owner Q450 a, AN-280; draft docs/inventory/drafts/bw2-names.md): the field-work records carry the names of
// the catalogue rows they point at, so the app no longer asks for deleted rows (`includeDeleted`, which the backend
// answers 422). Pickers keep reading the live lists.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

async function read<T>(path: string): Promise<T> {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(owner.id).accessToken}` },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

const byDoc = (docNo: string) => db.workEntries.find((entry) => entry.docNo === docNo)!;
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

async function openEntry(docNo: string) {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await user.click(clear);
  await screen.findByText(docNo);
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
}

test('N-1: the three field-work catalogue reads send no includeDeleted', async () => {
  const seen = recordRequests('GET', /\/(task-types|worker-categories|employees)$/);
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await waitFor(() => expect(seen.length).toBeGreaterThanOrEqual(3));
  for (const url of seen) expect(new URL(url).searchParams.has('includeDeleted')).toBe(false);
});

test('N-2: a work line carries its task unit and the names of its crew categories and staff', async () => {
  const rows = await read<WorkEntry[]>('/work-entries?farmId=f1&from=2026-10-01&to=2026-10-31');
  const crewLine = rows.find((entry) => entry.docNo === 'Sİ-007')!;
  for (const line of crewLine.crew ?? [])
    expect(crewLine.names[line.categoryId]).toBe(
      WORKER_CATEGORIES.find((item) => item.id === line.categoryId)!.name,
    );
  const staffLine = rows.find((entry) => entry.docNo === 'Sİ-008')!;
  expect(staffLine.staffIds.map((id) => staffLine.names[id])).toEqual(
    staffLine.staffIds.map((id) => staffNameOf(id)),
  );
  expect(staffLine.taskUnit).toBe('metr');
});

test('N-3: a deleted crew category keeps its name in the entry detail (Sİ-007)', async () => {
  const lineCategory = byDoc('Sİ-007').crew[0]!.categoryId;
  const category = WORKER_CATEGORIES.find((item) => item.id === lineCategory)!;
  softDelete(category);
  const dialog = await openEntry('Sİ-007');
  expect(within(dialog).getByText(category.name)).toBeInTheDocument();
});

test('N-4: deleted staff and a deleted task keep their names and unit in the entry detail (Sİ-008)', async () => {
  const entry = byDoc('Sİ-008');
  const names = entry.staffIds.map((id) => staffNameOf(id)!);
  for (const id of entry.staffIds) softDelete(EMPLOYEES.find((item) => item.id === id)!);
  softDelete(TASK_TYPES.find((item) => item.id === entry.taskTypeId)!);
  const dialog = await openEntry('Sİ-008');
  expect(within(dialog).getByText(names.join(', '))).toBeInTheDocument();
  // The fact keeps the unit of the line's task (420 metr), not a bare figure.
  expect(within(dialog).getAllByText(/420\s*metr/).length).toBeGreaterThan(0);
});

test('N-5: the attendance report names a deleted category and deleted staff from its own names', async () => {
  // The mock's sheet (openapi `AttendanceResponseDTO` + the `names` extra, BW8g5).
  const report = await read<AttendanceSheet>('/work-entries/attendance?farmId=f1&month=2026-10');
  const categoryIds = new Set(report.dayWage.map((row) => row.categoryId));
  for (const id of categoryIds) expect(report.names[id]).toBeTruthy();
  const over = WORKER_CATEGORIES.find((item) => item.name === 'Həmyəlidən gələnlər')!;
  softDelete(over);
  const elsen = EMPLOYEES.find((item) => staffNameOf(item.id) === 'Elşən Quliyev');
  if (elsen) softDelete(elsen);

  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-10' },
  });
  expect(
    await screen.findByText(
      t('fieldWork.attendance.over', {
        list: t('fieldWork.attendance.overLine', {
          name: 'Həmyəlidən gələnlər',
          came: 6,
          worked: 8,
          difference: 2,
        }),
      }),
    ),
  ).toBeInTheDocument();
  await waitFor(() => expect(screen.queryAllByText(/Elşən Quliyev/).length).toBeGreaterThan(0));
});
