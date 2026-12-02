// FINAL-2026-12 «Frontend fixes before handoff», field-work items FF-d-1 .. FF-d-4
// (docs/inventory/drafts/ff-frontend-fixes.md FF-d1 .. FF-d4).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

async function openJournal() {
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

async function openComplete(docNo: string) {
  const app = await openJournal();
  await app.user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  return { ...app, dialog };
}

/** The JSON bodies of the POSTs to `pathEnd`, in order. */
function postBodies(pathEnd: string) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== 'POST' || !new URL(request.url).pathname.endsWith(pathEnd)) return;
    void request
      .clone()
      .json()
      .then((body: Record<string, unknown>) => seen.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

describe('FF-d-3 the plan preview leaves an unset parcel / task out', () => {
  test('the default line without a task: the preview entry has no `taskTypeId` key', async () => {
    const bodies = postBodies('/v1/work-entries/preview');
    const { user } = await openJournal();
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0));
    const entries = bodies.at(-1)!.entries as Record<string, unknown>[];
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry).not.toHaveProperty('taskTypeId');
      expect(entry.parcelId).not.toBe('');
    }
  });
});

describe('FF-d-4 the complete dialog treats a 0 solution / tank count as not given', () => {
  test('«0» L and «0» tanks: neither key goes to the preview', async () => {
    const bodies = postBodies('/complete-preview');
    const { dialog, user } = await openComplete('Sİ-014');
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '44');
    // The solution and the tanks go with the material lines: the seeded batch line gets a quantity.
    await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '0,5');
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.dose.solution'), { exact: false }),
      '0',
    );
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.dose.tanks'), { exact: false }),
      '0',
    );
    await waitFor(() => expect(bodies.length).toBeGreaterThan(1));
    await new Promise((resolve) => setTimeout(resolve, 600));
    const last = bodies.at(-1)!;
    expect(last).not.toHaveProperty('solutionMilli');
    expect(last).not.toHaveProperty('tankCount');
  });
});

describe('FF-d-1, FF-d-2 the complete preview piece pay', () => {
  test('a rate of 3,5 qepik (`rateE4` 350) on a task-unit line (`TASK`) prints «0,035»', async () => {
    const entry = db.workEntries.find((item) => item.docNo === 'Sİ-015')!;
    entry.pieceRate = 3.5;
    entry.pieceUnit = 'WORK';
    const { dialog, user } = await openComplete('Sİ-015');
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
    // The preview's line «Fakt 30 … × 0,035 ₼ = 1,05 ₼» (30 × 3,5 qepik = 105 qepik).
    await waitFor(() => expect(dialog.textContent).toMatch(/×\s0,035\s₼\s=\s1,05\s₼/));
  });
});
