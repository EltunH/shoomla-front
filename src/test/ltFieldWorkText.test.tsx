import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Sahə işləri» (owner 2026-12-20, docs/inventory/drafts/lt-fieldwork.md FW-1 .. FW-9): the page, journal, drawer and
// dialog subtitles go, the rules under the journal and the tabel cards move into the «i» beside their title.
const t = i18n.t.bind(i18n);

async function openJournal(email = 'sahib@shoomla.az') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  const title = await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  // Wait for the rows before asserting an absence.
  await screen.findByText(/^\d+ \/ \d+ qeyd$/);
  return { ...app, title };
}

async function openTip(
  user: Awaited<ReturnType<typeof openJournal>>['user'],
  element: HTMLElement,
) {
  await user.click(
    within(element.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return within(await screen.findByRole('dialog'));
}

async function closeTip(user: Awaited<ReturnType<typeof openJournal>>['user']) {
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

test('FW-1, FW-2, FW-3: no page or journal subtitle, the footer rule sits in the «i» of the journal title', async () => {
  const { user, title } = await openJournal();
  expect(screen.queryByText(/plan→fakt; tamamlanan iş aqronomik jurnala düşür/)).toBeNull();
  expect(screen.queryByText(/briqadir səhər \(plan\) → axşam \(fakt\)/)).toBeNull();
  expect(screen.queryByText(t('fieldWork.journal.footer'))).toBeNull();
  const tip = await openTip(user, title);
  expect(tip.getByText(t('fieldWork.journal.footer'))).toBeInTheDocument();
});

test('FW-4, FW-5, FW-6: the tabel rules sit in the «i» of the month field and the card titles', async () => {
  const { user } = await openJournal();
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-10' },
  });
  const staff = await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') });
  await within(staff.closest('section')!).findByText(
    t('fieldWork.attendance.cameDays', { count: 2 }),
  );
  for (const key of ['monthNote', 'staffNote', 'crewNote'] as const)
    expect(screen.queryByText(t(`fieldWork.attendance.${key}`))).toBeNull();

  const monthTip = await openTip(user, screen.getByLabelText(t('fieldWork.attendance.month')));
  expect(monthTip.getByText(t('fieldWork.attendance.monthNote'))).toBeInTheDocument();
  await closeTip(user);
  const staffTip = await openTip(user, staff);
  expect(staffTip.getByText(t('fieldWork.attendance.staffNote'))).toBeInTheDocument();
  await closeTip(user);
  const crew = screen.getByRole('heading', { name: t('fieldWork.attendance.crewTitle') });
  const crewTip = await openTip(user, crew);
  expect(crewTip.getByText(t('fieldWork.attendance.crewNote'))).toBeInTheDocument();
  await closeTip(user);

  // FW-7: the staff month dialog has no description line.
  await user.click(
    within(staff.closest('section')!).getAllByRole('button', { name: /gün işdə/ })[0]!,
  );
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).queryByText(/sətrə klik qeydi ətraflı açır/)).toBeNull();
});

test('FW-8: the attendance dialog has no description line', async () => {
  const { user } = await openJournal();
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  expect(within(dialog).queryByText(/qol çəkmənin rəqəmsalı/)).toBeNull();
  expect(within(dialog).getByText(/yazıla bilən pəncərə/)).toBeInTheDocument();
});

test('FW-9: the plan drawer has no description line', async () => {
  const { user } = await openJournal();
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  expect(within(drawer).queryByText(/işçilər ayrı-ayrı qiymətlə/)).toBeNull();
});
