import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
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

const startsWith = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

/** The option texts of the host's person picker `label` (opened, then closed with Escape). */
async function optionsOf(user: UserEvent, host: HTMLElement, label: RegExp) {
  await user.click(within(host).getByRole('combobox', { name: label }));
  const list = await screen.findByRole('listbox');
  const texts = within(list)
    .getAllByRole('option')
    .map((item) => item.textContent);
  await user.keyboard('{Escape}');
  return texts;
}

async function openCashOperation() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  await user.click(screen.getByRole('button', { name: t('finance.tabs.cash.action') }));
  return { user, host: await screen.findByRole('dialog', { name: t('finance.cashOp.title') }) };
}

// Quba Bağı seed (src/mocks/fieldWork.ts): Elşən Quliyev pays and takes in, Rauf Hüseynov pays, Elnur Məmmədov and
// Kamran Əliyev neither. R-53: a person without the kassa permission is not offered (P:15427-15428).
test('RSX-2: «Kassa əməliyyatı» offers as «Ödəyən» only people who may pay, as «Qəbul edən» only who may take in (P:16178-16179)', async () => {
  const { user, host } = await openCashOperation();
  // BW8j1: the farm's cash list (`/v1/employees?cashDirection` + `/v1/users/cash-persons`): the employees with the
  // grant and the system users (the owner, the accountant with the f1 grant); a transfer's sender is a user only.
  // The signed-in person is first, marked «(siz)».
  await user.selectOptions(
    within(host).getByRole('combobox', { name: t('finance.cashOp.kind') }),
    'CASH_OUT',
  );
  expect(await optionsOf(user, host, startsWith(t('finance.payment.paidBy')))).toEqual([
    'Elçin Şəfa (siz)',
    'Elşən Quliyev',
    'Rauf Hüseynov',
    'Leyla Məmmədova',
  ]);
  expect(await optionsOf(user, host, startsWith(t('finance.cashOp.assignedBy')))).toEqual(
    expect.arrayContaining(['Elnur Məmmədov', 'Kamran Əliyev']),
  );
  await user.selectOptions(
    within(host).getByRole('combobox', { name: t('finance.cashOp.kind') }),
    'CASH_IN',
  );
  expect(await optionsOf(user, host, startsWith(t('finance.payment.receivedBy')))).toEqual([
    'Elçin Şəfa (siz)',
    'Elşən Quliyev',
    'Leyla Məmmədova',
  ]);
});

test('RSX-2: the payment dialog «Ödəyən» lists only people who may pay (P:16182)', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  await user.click(
    await screen.findByRole('button', { name: startsWith(t('finance.balances.payableExternal')) }),
  );
  const title = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
  await user.click(await screen.findByRole('button', { name: title }));
  const host = await screen.findByRole('dialog', { name: title });
  // BW8j2: the same cash list as the kassa drawer (the employees with the grant, then the system users).
  expect(await optionsOf(user, host, startsWith(t('finance.payment.paidBy')))).toEqual([
    'Elçin Şəfa (siz)',
    'Elşən Quliyev',
    'Rauf Hüseynov',
    'Leyla Məmmədova',
  ]);
  expect(await optionsOf(user, host, startsWith(t('finance.payment.assignedBy')))).toContain(
    'Kamran Əliyev',
  );
});

test('RSX-1: the attendance sheet keeps a leaver and a switched-off person, drops a deleted one (P:14533-14540)', async () => {
  // Nərmin Testova left on 17.10 (seed); Tural Həsənov is switched off; Vasif Məmmədov is deleted (soft, B3).
  EMPLOYEES.find((item) => item.id === 'emp-f2-2')!.active = false;
  softDelete(EMPLOYEES.find((item) => item.id === 'emp-f2-1')!);
  const card = await staffCardOf('f2', /Nərmin Testova/);
  expect(within(card).getByRole('button', { name: /Tural Həsənov/ })).toBeInTheDocument();
  expect(within(card).queryByRole('button', { name: /Vasif Məmmədov/ })).toBeNull();
});

test('RSX-3: «Tamamla» lists as the wage «Ödəyən» only people who may pay, the signed-in Sahib first (P:16186, P:15427)', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const row = (await screen.findByText('Sİ-011')).closest('tr')!;
  await user.click(within(row).getByRole('button', { name: t('fieldWork.journal.complete') }));
  const host = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  const me = t('fieldWork.me', { name: 'Elçin Şəfa' });
  expect(await optionsOf(user, host, startsWith(t('fieldWork.complete.paidBy')))).toEqual([
    me,
    'Elşən Quliyev',
    'Rauf Hüseynov',
    // The accountant with the f1 grant (BE `GET /v1/users/cash-persons`, user.repo.ts:245).
    'Leyla Məmmədova',
  ]);
  // «Tapşırıq verən» is an employee: the backend refuses a system user (3.10.5-fk).
  const orderers = await optionsOf(user, host, startsWith(t('fieldWork.complete.assignedBy')));
  expect(orderers).toContain('Kamran Əliyev');
  expect(orderers).not.toContain(me);
});
