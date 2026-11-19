import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { softDelete } from '@/mocks/db';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Group RS pre-gate reader checks (scripts/parity/s3-rs/rsx-*.mjs): readers outside the registry of what İşçilər writes.
const t = i18n.t.bind(i18n);

/** «Sahə işləri › Davamiyyət tabeli» of the orchard; its staff card once `listed` shows. */
async function staffCardOf(farmId: string, listed: RegExp) {
  useFarmScopeStore.setState({ selection: farmId });
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  const card = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
  await within(card).findByRole('button', { name: listed });
  return card;
}

test('RSX-1: the attendance sheet keeps a leaver and a switched-off person, drops a deleted one (P:14533-14540)', async () => {
  // Nərmin Testova left on 17.10 (seed); Tural Həsənov is switched off; Vasif Məmmədov is deleted (soft, B3).
  EMPLOYEES.find((item) => item.id === 'emp-f2-2')!.active = false;
  softDelete(EMPLOYEES.find((item) => item.id === 'emp-f2-1')!);
  const card = await staffCardOf('f2', /Nərmin Testova/);
  expect(within(card).getByRole('button', { name: /Tural Həsənov/ })).toBeInTheDocument();
  expect(within(card).queryByRole('button', { name: /Vasif Məmmədov/ })).toBeNull();
});
