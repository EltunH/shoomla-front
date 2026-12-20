import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { todayIso } from '@/features/plantings';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// S3 B1 (audit F-1): «+ İlkin qalıq», the party debt from before the system (inventory
// docs/inventory/drafts/finance-opening-balance.md, map wiki/prototype/Finance Kassa Logic.md §7).
const t = i18n.t.bind(i18n);
const o = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`finance.opening.${key}` as never, options as never) as unknown as string;
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');

async function openSection(
  card: 'receivableExternal' | 'payableExternal',
  email = 'sahib@shoomla.az',
) {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  await view.user.click(
    await screen.findByRole('button', { name: new RegExp(`^${t(`finance.balances.${card}`)}`) }),
  );
  return view;
}
async function openModal(card: 'receivableExternal' | 'payableExternal' = 'receivableExternal') {
  const view = await openSection(card);
  await view.user.click(await screen.findByRole('button', { name: o('button') }));
  const dialog = await screen.findByRole('dialog', { name: o('title', { farm: 'Quba Bağı' }) });
  return { ...view, dialog };
}
const party = (dialog: HTMLElement) => within(dialog).getByRole('combobox');
const amount = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(o('amount'), { exact: false });
const date = (dialog: HTMLElement) => within(dialog).getByLabelText(o('date'), { exact: false });
const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: o('save') });
const optionsOf = (dialog: HTMLElement) =>
  within(party(dialog))
    .getAllByRole('option')
    .map((option) => option.textContent);

test('I-1, I-2: «+ İlkin qalıq» in the Alacaq and Verəcək headers with the prototype title (P:2115, P:2134)', async () => {
  const { user } = await openSection('receivableExternal');
  const button = await screen.findByRole('button', { name: o('button') });
  expect(button).toHaveAttribute('title', o('buttonTitle'));
  await user.click(
    screen.getByRole('button', { name: new RegExp(`^${t('finance.balances.payableExternal')}`) }),
  );
  expect(await screen.findByRole('button', { name: o('button') })).toHaveAttribute(
    'title',
    o('buttonTitle'),
  );
});

test('I-3: no button for a reader (Menecer) or under «Bütün bağlar» (P:15891 obCan)', async () => {
  await openSection('receivableExternal', 'menecer@shoomla.az');
  await screen.findByRole('heading', { name: t('finance.balances.receivableTitle') });
  expect(screen.queryByRole('button', { name: o('button') })).toBeNull();
});

test('I-4, I-5, I-12, I-14: the modal opens with «Bizə borcludur», today, «Tərəfi seçin» and a grey «Yaz»', async () => {
  const { dialog } = await openModal();
  expect(within(dialog).getByRole('button', { name: o('in') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(within(dialog).getByRole('button', { name: o('out') })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(date(dialog)).toHaveValue(todayIso());
  expect(date(dialog)).toHaveAttribute('max', todayIso());
  expect(within(dialog).getByText(o('errors.party'))).toBeVisible();
  expect(save(dialog)).toBeDisabled();
  expect(within(dialog).getByText(o('text'))).toBeVisible();
});

test('I-4, I-8: from Verəcək it opens on «Biz borcluyuq» with suppliers and landowners', async () => {
  const { dialog } = await openModal('payableExternal');
  expect(within(dialog).getByRole('button', { name: o('out') })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(within(dialog).getByText(o('partyOut'), { exact: false })).toBeVisible();
  const options = optionsOf(dialog);
  expect(options[0]).toBe(o('partyPlaceholder'));
  expect(options).toContain('AgroKimya MMC');
  expect(options).not.toContain('Bakı Marketləri ASC');
});

test('I-7, I-8: the direction switch lists customers or suppliers and clears the party', async () => {
  const { user, dialog } = await openModal();
  expect(optionsOf(dialog)).toContain('Bakı Marketləri ASC');
  expect(optionsOf(dialog)).not.toContain('AgroKimya MMC');
  await user.selectOptions(party(dialog), 'Bakı Marketləri ASC');
  await user.click(within(dialog).getByRole('button', { name: o('out') }));
  expect(party(dialog)).toHaveValue('');
  expect(optionsOf(dialog)).toContain('AgroKimya MMC');
});

test('I-9, I-10, I-12: each error in order, live, and «Yaz» green only without one', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Bakı Marketləri ASC');
  for (const bad of ['0', '-5', 'abc']) {
    fireEvent.change(amount(dialog), { target: { value: bad } });
    expect(within(dialog).getByText(o('errors.amount'))).toBeVisible();
    expect(save(dialog)).toBeDisabled();
  }
  fireEvent.change(amount(dialog), { target: { value: '' } });
  expect(within(dialog).getByText(o('errors.amount'))).toBeVisible();
  fireEvent.change(amount(dialog), { target: { value: '1 250,50' } });
  expect(save(dialog)).toBeEnabled();
  fireEvent.change(date(dialog), { target: { value: '' } });
  expect(within(dialog).getByText(o('errors.dateEmpty'))).toBeVisible();
  fireEvent.change(date(dialog), { target: { value: '2099-01-01' } });
  expect(within(dialog).getByText(o('errors.dateFuture'))).toBeVisible();
  expect(save(dialog)).toBeDisabled();
});

test('I-9 (gate G-2, G-3): the amount reads like `_pnum` (P:8379-8381); a junk tail is refused (app decision)', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Bakı Marketləri ASC');
  for (const good of ['1,250.50', '1.250,50', '1.234.567', '5.', '.5', '1 250,50', '12,345']) {
    fireEvent.change(amount(dialog), { target: { value: good } });
    expect(within(dialog).queryByText(o('errors.amount'))).toBeNull();
    expect(save(dialog)).toBeEnabled();
  }
  for (const junk of ['12abc', '+5', '1e3', '0,001']) {
    fireEvent.change(amount(dialog), { target: { value: junk } });
    expect(within(dialog).getByText(o('errors.amount'))).toBeVisible();
  }
  fireEvent.change(amount(dialog), { target: { value: '1.234.567' } });
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  const list = within(within(dialog).getByRole('list', { name: o('listTitle') }));
  expect(list.getByText(money(123_456_700))).toBeVisible();
});

test('I-24 (gate G-4): a failed list read shows the error and keeps «Yaz» off', async () => {
  server.use(
    http.get('*/v1/finance/opening-balances', () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
    ),
  );
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Bakı Marketləri ASC');
  fireEvent.change(amount(dialog), { target: { value: '10' } });
  expect(
    await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
  ).toBeVisible();
  expect(save(dialog)).toBeDisabled();
});

test('I-24 (gate R2-1): a failed re-read after a save keeps «Yaz» off (no stale duplicate check)', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  server.use(
    http.get('*/v1/finance/opening-balances', () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
    ),
  );
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  expect(
    await within(dialog).findByRole('button', { name: t('common.actions.retry') }),
  ).toBeVisible();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '10' } });
  expect(save(dialog)).toBeDisabled();
});

test('I-18 (gate G-1): «Ləğv et» is the red action once the reason has 3 letters (P:17123)', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  await user.click(within(dialog).getByRole('button', { name: o('cancel') }));
  await user.type(within(dialog).getByLabelText(o('reason')), 'Səhv');
  expect(within(dialog).getByRole('button', { name: o('cancelConfirm') })).toHaveClass('bg-danger');
});

test('I-12: a date in the closed period says so (P:15903)', async () => {
  const settings = FARM_SETTINGS.f1!;
  const before = settings.lockDate;
  settings.lockDate = '2026-03-31';
  try {
    const { user, dialog } = await openModal();
    await user.selectOptions(party(dialog), 'Bakı Marketləri ASC');
    fireEvent.change(amount(dialog), { target: { value: '100' } });
    fireEvent.change(date(dialog), { target: { value: '2026-03-01' } });
    expect(await within(dialog).findByText(o('errors.locked'))).toBeVisible();
    expect(save(dialog)).toBeDisabled();
  } finally {
    settings.lockDate = before;
  }
});

test('I-15, I-16, I-20: a save writes the opening, says so, lists it, clears the form and raises the balance', async () => {
  const bodies: unknown[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/opening-balances')) {
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
    }
  };
  server.events.on('request:start', on);
  try {
    const { user, dialog } = await openModal();
    await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
    fireEvent.change(amount(dialog), { target: { value: '12,345' } });
    fireEvent.change(date(dialog), { target: { value: '2026-03-01' } });
    await user.type(within(dialog).getByLabelText(o('note')), 'Payız satışından');
    await user.click(save(dialog));
    expect(await screen.findByText(o('saved'))).toBeVisible();
    // The form clears the party, amount and note; the direction and date stay (P:15908).
    await waitFor(() => expect(party(dialog)).toHaveValue(''));
    expect(amount(dialog)).toHaveValue('');
    expect(date(dialog)).toHaveValue('2026-03-01');
    const list = within(within(dialog).getByRole('list', { name: o('listTitle') }));
    expect(list.getByText('Aaf Meyvə MMC')).toBeVisible();
    expect(list.getByText(`${o('rowIn')} · 01.03.2026 · Payız satışından`)).toBeVisible();
    expect(list.getByText(money(1_235))).toBeVisible();
    await user.click(
      within(dialog)
        .getAllByRole('button', { name: o('close') })
        .at(-1)!,
    );
    // The backend balance: 8 200 ₼ + 12,35 ₼.
    expect(
      await screen.findByRole('button', {
        name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
      }),
    ).toBeVisible();
    expect(await screen.findByText(money(821_235))).toBeVisible();
  } finally {
    server.events.removeListener('request:start', on);
  }
  expect(bodies).toEqual([
    expect.objectContaining({
      farmId: 'f1',
      partyId: 'pty-c-02',
      direction: 'RECEIVABLE',
      amount: 1_235,
      businessDate: '2026-03-01',
      note: 'Payız satışından',
    }),
  ]);
});

test('I-13: a second active opening of the same party is refused before the save (P:15901)', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '10' } });
  expect(
    await within(dialog).findByText(o('errors.duplicate', { amount: money(5_000) })),
  ).toBeVisible();
  expect(save(dialog)).toBeDisabled();
});

test('I-17, I-18, I-19: «Ləğv» asks a reason of 3 letters, then voids the row', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  await user.click(within(dialog).getByRole('button', { name: o('cancel') }));
  expect(
    within(dialog).getByText(o('cancelTitle', { party: 'Aaf Meyvə MMC', amount: money(5_000) })),
  ).toBeVisible();
  expect(within(dialog).getByText(o('cancelWarn'))).toBeVisible();
  const confirm = within(dialog).getByRole('button', { name: o('cancelConfirm') });
  expect(confirm).toBeDisabled();
  await user.type(within(dialog).getByLabelText(o('reason')), 'Sə');
  expect(confirm).toBeDisabled();
  await user.type(within(dialog).getByLabelText(o('reason')), 'hv');
  await user.click(confirm);
  expect(await screen.findByText(o('cancelled'))).toBeVisible();
  const list = within(within(dialog).getByRole('list', { name: o('listTitle') }));
  expect(list.getByText(new RegExp(`${o('voided', { reason: 'Səhv' })}$`))).toBeVisible();
  expect(list.queryByRole('button', { name: o('cancel') })).toBeNull();
  // Back to the form.
  expect(party(dialog)).toBeVisible();
});

test('I-14, I-16, I-18: «Bağla» / «Yaz» sit above the list, the reason is one line (P:3352-3356, P:3367)', async () => {
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  const list = within(dialog).getByRole('list', { name: o('listTitle') });
  const before = (node: Node) =>
    Boolean(node.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING);
  expect(before(save(dialog))).toBe(true);
  await user.click(within(dialog).getByRole('button', { name: o('cancel') }));
  expect(before(within(dialog).getByRole('button', { name: o('cancelConfirm') }))).toBe(true);
  expect(within(dialog).getByLabelText(o('reason')).tagName).toBe('INPUT');
});

test('I-18: «Geri» leaves the cancel view without a request', async () => {
  const posts = recordRequests('POST', /\/cancel$/);
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  await user.click(save(dialog));
  await screen.findByText(o('saved'));
  await user.click(within(dialog).getByRole('button', { name: o('cancel') }));
  await user.click(within(dialog).getByRole('button', { name: o('back') }));
  expect(party(dialog)).toBeVisible();
  expect(posts).toHaveLength(0);
});

test('I-6 (owner Q717 a, OB7): Escape closes the untouched modal', async () => {
  const { dialog } = await openModal();
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: o('title', { farm: 'Quba Bağı' }) })).toBeNull(),
  );
});

test('I-21: «Yaz» sends one request on a slow double click, busy, «Bağla» locked meanwhile', async () => {
  const posts = recordRequests('POST', /\/opening-balances$/);
  const { user, dialog } = await openModal();
  await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
  fireEvent.change(amount(dialog), { target: { value: '50' } });
  const release = holdRequests('post', '/v1/finance/opening-balances');
  await slowDoubleClick(save(dialog));
  expect(save(dialog)).toHaveAttribute('aria-busy', 'true');
  expect(
    within(dialog)
      .getAllByRole('button', { name: o('close') })
      .at(-1)!,
  ).toBeDisabled();
  // Owner Q717 a (OB7): nothing closes while the save runs.
  fireEvent.keyDown(dialog, { key: 'Escape' });
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  expect(dialog).toBeInTheDocument();
  release();
  expect(await screen.findByText(o('saved'))).toBeVisible();
  expect(posts).toHaveLength(1);
});
