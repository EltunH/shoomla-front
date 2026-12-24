import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// AV4 (docs/inventory/drafts/av4-finance-part2.md): audit F2-04, F2-08, F2-11, F2-12 (F2-16 lives in finance.test.tsx,
// «a load closed meanwhile»). Mock seed, Quba Bağı: Belarus MTZ-82 (Traktor, model Trl-45, alış 45 000 ₼), lots LT-001.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');

async function openWriteOffs() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  await screen.findAllByText('Quruma');
  return view;
}

async function openMachineryRecord() {
  const view = await openWriteOffs();
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
  );
  fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
    target: { value: 'MACHINERY' },
  });
  const machine = await dialog.findByRole('combobox', { name: /^Texnika/ });
  return { ...view, dialog, machine };
}

const optionTexts = (select: HTMLElement) =>
  within(select)
    .getAllByRole('option')
    .map((option) => plain(option.textContent));

test('F2-04: the machine options name the model and the purchase price; a pick fills the text and the price hint', async () => {
  const { dialog, machine } = await openMachineryRecord();
  // P:13843: «{name} — {type}[ {model}][ · alış {price}]».
  await waitFor(() =>
    expect(optionTexts(machine)).toContain('Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼'),
  );
  fireEvent.change(machine, { target: { value: 'mc-f1-mtz82' } });
  // P:13845: the description takes the model too.
  expect(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ })).toHaveValue(
    'Belarus MTZ-82 — Traktor Trl-45',
  );
  // P:13847: the hint names the machine's purchase price.
  expect(
    dialog.getByText(
      (_, element) =>
        element?.tagName === 'P' &&
        plain(element.textContent) ===
          '«Dəyər» = zərərin/təmirin məbləği — maşının tam qiyməti DEYİL (tam sıradan çıxıbsa tam qiyməti yazın). Bu maşının alış qiyməti: 45 000 ₼. Reyestr toxunulmur — qeyd jurnala düşür.',
    ),
  ).toBeVisible();
});

test('F2-04: without the register read (no price) the options and the hint stay without «alış»', async () => {
  server.use(http.get(`${v1}/machines`, () => apiError(403, 'FORBIDDEN_SCOPE', 'stop')));
  const { dialog, machine } = await openMachineryRecord();
  await waitFor(() => expect(optionTexts(machine)).toContain('Belarus MTZ-82 — Traktor'));
  expect(optionTexts(machine).some((text) => text.includes('alış'))).toBe(false);
  fireEvent.change(machine, { target: { value: 'mc-f1-mtz82' } });
  expect(dialog.getByText(t('finance.writeOffForm.machineHint'))).toBeVisible();
});

test('F2-08: a purchase lot starts with the signed-in user as «Ödəyən»', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
  );
  const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
  await view.user.click(form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
  const payer = await form.findByRole('combobox', {
    name: new RegExp(`^${t('finance.lotForm.paidBy')}`),
  });
  await waitFor(() => expect(payer).toHaveValue('Elçin Şəfa (siz)'));
});

test('F2-11: the «İtkinin ₼ dəyəri» card is 360 px wide at most (P:6785)', async () => {
  const { user } = await openWriteOffs();
  await user.click(screen.getAllByRole('button', { name: t('finance.writeOffs.addValue') })[0]!);
  const card = await screen.findByRole('dialog', { name: t('finance.writeOffs.valueTitle') });
  expect(card).toHaveClass('max-w-[360px]');
  expect(card).not.toHaveClass('max-w-[420px]');
  // 22px at the sides below 960 px (`b-proto-390.txt` ZYVAL padding 0px 22px), as the AV3 pay / void cards.
  expect(card).toHaveClass('max-lg:px-[22px]');
});

test('F2-12: the lot card is capped at 85vh (P:4339)', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
  );
  const card = await screen.findByRole('dialog', { name: /^LT-001 · / });
  expect(card).toHaveClass('max-h-[85vh]');
  expect(card).not.toHaveClass('max-h-[calc(100vh-40px)]');
});
