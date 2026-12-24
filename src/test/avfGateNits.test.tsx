import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { MACHINES } from '@/mocks/machinery';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// AVF (docs/inventory/drafts/avf-gate-nits.md): the AV group gate nits G-1 (audit F2-06), G-3 and G-6 (F2-08).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');

function openLots() {
  signInAs('sahib@shoomla.az');
  return renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
}

test('AVF-1 (F2-06): the lot card widens to min(880px, 92vw) from 960 px and keeps 700 below (P:56-59)', async () => {
  const { user } = openLots();
  await user.click(
    await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
  );
  const card = await screen.findByRole('dialog', { name: /^LT-001 · / });
  expect(card).toHaveClass('lg:w-[min(880px,92vw)]', 'lg:max-w-[min(880px,92vw)]', 'max-w-[700px]');
});

test('AVF-2 (G-3): every seed machine has a purchase price; the Ziyan options never read «0,01 ₼»', async () => {
  expect(MACHINES.filter((machine) => machine.buyPrice < 100).map((machine) => machine.id)).toEqual(
    [],
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findAllByText('Quruma');
  await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
  );
  fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
    target: { value: 'MACHINERY' },
  });
  const machine = await dialog.findByRole('combobox', { name: /^Texnika/ });
  const texts = () =>
    within(machine)
      .getAllByRole('option')
      .map((option) => plain(option.textContent));
  // The mirror of the owner data's «dwadwwq — Traktor sdawd · alış 12 500 ₼» (avf-proto-1280.txt ZYTEX).
  await waitFor(() => expect(texts()).toContain('MTZ-80 — Traktor · alış 12 500 ₼'));
  expect(texts().filter((text) => text.includes('0,01'))).toEqual([]);
});

test('AVF-3 (G-6): «Ödəyən» falls back to the option named as the signed-in user (P:12322)', async () => {
  // Sahib «Elçin Şəfa» is also on the Quba staff with the cash grant: the list keeps the employee, drops the user row.
  const staff = EMPLOYEES.find((person) => person.id === 'emp-f1-2')!;
  staff.name = 'Elçin';
  staff.surname = 'Şəfa';
  const { user } = openLots();
  await user.click(
    await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
  );
  const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
  await user.click(form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
  const payer = await form.findByRole('combobox', {
    name: new RegExp(`^${t('finance.lotForm.paidBy')}`),
  });
  await waitFor(() => expect(payer).toHaveValue('Elçin Şəfa (siz)'));
});
