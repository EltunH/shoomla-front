// Gate BG6 G-1 / G-35 (finance-date-fix-fc1.md L-7, finance-nits-fc5.md N-13 / N-14): a prototype modal card widens to
// 880px from 960px up only with five or more direct children (P:59 `.agri-modal-card:has(> *:nth-child(5))`). The
// record detail (P:3444, max 700) has title, lines and buttons plus its shown blocks (date fix box or the no-edit note,
// workers, load card, payments, FIFO note, P:3454-3510): 700 with fewer than two blocks, 880 with two or more. The
// salary modal (P:4050, max 640) has more than five children: 880.
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
/** The Modal's `grows` width (`src/shared/ui/Modal.tsx` GROWS). */
const GROWS = 'lg:w-[min(880px,92vw)]';

async function openDetail(docNo: string, email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  await view.user.type(
    screen.getByRole('textbox', { name: t('finance.expenses.searchLabel') }),
    docNo,
  );
  await view.user.click(
    (await screen.findAllByRole('button', { name: t('finance.expenses.viewOf', { docNo }) }))[0]!,
  );
  const dialog = await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) });
  await within(dialog).findByText(t('finance.expenseDetail.party'));
  return dialog;
}

test('G-1: a record with one block (paid, the date fix box only) stays 700', async () => {
  const dialog = await openDetail('MS-001');
  expect(within(dialog).queryByText(t('finance.expenseDetail.workersTitle'))).toBeNull();
  expect(within(dialog).queryByText(t('finance.expenseDetail.paymentsTitle'))).toBeNull();
  expect(dialog.className).not.toContain(GROWS);
  expect(dialog.className).toContain('max-w-[700px]');
});

test('G-1: a record with two or more blocks (a debt: date fix box and the FIFO note) grows to 880', async () => {
  const dialog = await openDetail('MS-002');
  expect(within(dialog).getByText(t('finance.expenseDetail.fifoNote'))).toBeVisible();
  expect(dialog.className).toContain(GROWS);
});

test('G-47: Baxış gets the no-edit note in place of the box, so the debt record MS-002 grows to 880 too', async () => {
  const dialog = await openDetail('MS-002', 'baxis@shoomla.az');
  expect(within(dialog).getByText(t('finance.expenseDetail.noEdit'))).toBeVisible();
  expect(dialog.className).toContain(GROWS);
});

test('G-35: the salary modal grows to 880 from 960px up', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
  );
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByLabelText(t('finance.salary.month'));
  expect(dialog.className).toContain(GROWS);
});
