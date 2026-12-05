import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { vi } from 'vitest';
import { financeApi } from '@/features/finance/api/financeApi';
import { incomePreviewSchema } from '@/features/finance/schemas';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

// AV2 (docs/inventory/drafts/av2-finance-income-expense.md): audit F-10, D-11, D-12, D-14 .. D-17. Mock seed, Quba
// Bağı: Golden harvest Sİ-027 with a PHI flag (Topaz 100 EC sprayed 21.10.2026, safe from 04.11.2026), closed season
// Alma 2025, open lots LT-001 / LT-002, load GS-002.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const startsWith = (prefix: string) => (name: string) => name.startsWith(prefix);

async function openIncomeDrawer() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const box = await screen.findByRole('dialog', { name: t('finance.incomeForm.title') });
  const drawer = within(box);
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), query);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  /** Golden 50 kq: the sale's FIFO range reaches the PHI harvest Sİ-027. */
  const golden = async () => {
    await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '50');
  };
  return { ...view, box, drawer, pick, golden };
}

async function openExpenseDrawer() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.opex.action') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  return { ...view, drawer };
}
const saveButton = (drawer: Pick<typeof screen, 'getByRole'>) =>
  drawer.getByRole('button', { name: t('finance.expenseForm.save') });
const farmSelect = (drawer: Pick<typeof screen, 'getByRole'>) =>
  drawer.getByRole('combobox', { name: startsWith(t('finance.expenseForm.farm')) });

test('F-10: the «Ziyan — bu il» chip is an inline-flex box (radius 9, padding 7px 12px, mt 9), not a full row', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  const chip = await screen.findByRole('button', { name: /Ziyan — bu il/ });
  expect(chip).toHaveClass('inline-flex', 'mt-[9px]', 'rounded-[9px]', 'py-[7px]', 'px-3');
  expect(chip).not.toHaveClass('w-full');
  expect(chip).not.toHaveClass('block');
});

test('D-11, D-12: «Xidmət / Digər gəlir» keeps the half-width grid; the channel segment is 13px, radius 9, padding 0', async () => {
  const { user, drawer } = await openIncomeDrawer();
  const local = drawer.getByRole('button', { name: t('finance.income.channel.LOCAL') });
  const exported = drawer.getByRole('button', { name: t('finance.income.channel.EXPORT') });
  for (const segment of [local, exported]) {
    expect(segment).toHaveClass('text-body', 'rounded-control', 'p-0', 'font-semibold');
  }
  expect(local).toHaveAttribute('aria-pressed', 'true');
  expect(exported).toHaveClass('text-ink-3');
  expect(exported).not.toHaveClass('text-muted');

  await user.click(drawer.getByRole('button', { name: /^Xidmət \/ Digər gəlir$/ }));
  const customer = drawer.getByRole('combobox', { name: /^Müştəri/ });
  expect(customer.closest('.grid.gap-3')).toHaveClass('grid-cols-2');
});

test('D-14: a closed-season date keeps Save on and the note optional; Save without a reason toasts and writes nothing', async () => {
  const writes = recordRequests('POST', /\/finance\/events$/);
  const { user, drawer } = await openExpenseDrawer();
  const date = drawer.getByLabelText(new RegExp(`^${t('finance.expenseForm.date')}`));
  await user.clear(date);
  await user.type(date, '2025-06-10');
  await user.type(
    drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.amount')) }),
    '20',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  expect(await drawer.findByText(/^Bu tarix BAĞLI sezona düşür/)).toBeVisible();
  const note = drawer.getByPlaceholderText(t('finance.expenseForm.notePlaceholder'));
  expect(note).not.toHaveAttribute('aria-required', 'true');
  expect(drawer.getByText(t('finance.expenseForm.noteHint'))).toBeVisible();
  expect(drawer.queryByText(t('finance.expenseForm.lateNeeded'))).toBeNull();
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());

  await user.click(saveButton(drawer));
  expect(await screen.findByText(t('finance.expenseForm.lateNeeded'))).toBeVisible();
  await user.type(note, 'ab');
  await user.click(saveButton(drawer));
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(writes).toHaveLength(0);
  expect(screen.getByRole('dialog', { name: t('finance.expenseForm.title') })).toBeVisible();

  await user.type(note, 'c faktura');
  await user.click(saveButton(drawer));
  await waitFor(() => expect(writes).toHaveLength(1));
});

test("D-15: a farm change keeps the lot link; the other farm's lot shows red and blocks the save, back to its farm it is fine", async () => {
  const { user, drawer } = await openExpenseDrawer();
  await user.selectOptions(
    await drawer.findByRole('combobox', { name: startsWith(t('finance.expenseForm.lotEntry')) }),
    'lot-002',
  );
  const chip = 'LT-002 · 05.10.2026 · Alma · 1,5 t';
  expect(
    plain(
      (
        await drawer.findByText(
          (_, el) => plain(el?.textContent) === chip && el?.tagName === 'SPAN',
        )
      ).textContent,
    ),
  ).toBe(chip);
  await user.type(
    drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.amount')) }),
    '40',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  await waitFor(() => expect(saveButton(drawer)).toBeEnabled());

  await user.selectOptions(farmSelect(drawer), 'f2');
  expect(drawer.getByText(t('finance.expenseForm.lotTitle'))).toBeVisible();
  expect(await drawer.findByRole('alert')).toHaveTextContent(t('finance.expenseForm.lotClosed'));
  expect(drawer.getByText(t('finance.expenseForm.lotBadHint'))).toBeVisible();
  expect(
    drawer.getByText((_, el) => plain(el?.textContent) === chip && el?.tagName === 'SPAN'),
  ).toBeVisible();
  expect(saveButton(drawer)).toBeDisabled();

  await user.selectOptions(farmSelect(drawer), 'f1');
  await waitFor(() => expect(drawer.queryByRole('alert')).toBeNull());
});

test("D-15: a farm change keeps the load link; another farm's load is refused before the save", async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo: 'GS-002' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: /^GS-002 · / }));
  await view.user.click(
    await card.findByRole('button', { name: t('finance.shipments.card.addCost') }),
  );
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  expect(drawer.getByText(t('finance.expenseForm.shipTitle'))).toBeVisible();
  const chipText = async () =>
    plain(
      (
        await drawer.findByRole('button', {
          name: t('finance.expenseForm.shipRemoveOf', { docNo: 'GS-002' }),
        })
      ).closest('li')?.textContent,
    );
  await waitFor(async () => expect(await chipText()).toMatch(/^GS-002 · /));
  const before = await chipText();

  await view.user.selectOptions(farmSelect(drawer), 'f2');
  expect(drawer.getByText(t('finance.expenseForm.shipTitle'))).toBeVisible();
  expect(await drawer.findByRole('alert')).toHaveTextContent(t('finance.expenseForm.shipLink'));
  expect(await chipText()).toBe(before);
  expect(saveButton(drawer)).toBeDisabled();
});

test('D-16: the PHI entry ends with the PHI warning cut to 80 characters (Q715 a)', async () => {
  const { box, golden } = await openIncomeDrawer();
  await golden();
  const tail = 'PHI XƏBƏRDARLIĞI: «Topaz 100 EC» 21.10.2026-də bu kvartal sahəsinə vurulub, gözl';
  expect(tail).toHaveLength(80);
  await waitFor(() =>
    expect(plain(box.textContent)).toMatch(
      new RegExp(`Sİ-027 · 23\\.10\\.2026 · partiya [^·]+ – [^·]+ · ${tail}(\\.| \\||$| \\+)`),
    ),
  );
});

test("D-16: a preview without the spray date or PHI days keeps today's text", async () => {
  // The real backend's preview has neither field yet (AN-383): the schema takes the entry without them.
  const entry = incomePreviewSchema.shape.phi.unwrap().shape.entries.element.parse({
    docNo: 'Sİ-027',
    businessDate: '2026-10-23',
    fromGram: 0,
    toGram: 500_000,
    materialName: 'Topaz 100 EC',
    safeFrom: '2026-11-04',
  });
  expect(entry).toMatchObject({ sprayedOn: null, phiDays: null });

  const real = financeApi.incomePreview.bind(financeApi);
  const spy = vi.spyOn(financeApi, 'incomePreview').mockImplementation(async (...args) => {
    const answer = await real(...args);
    return answer.phi
      ? {
          ...answer,
          phi: {
            ...answer.phi,
            entries: answer.phi.entries.map((item) => ({
              ...item,
              sprayedOn: null,
              phiDays: null,
            })),
          },
        }
      : answer;
  });
  try {
    const { box, golden } = await openIncomeDrawer();
    await golden();
    await waitFor(() =>
      expect(plain(box.textContent)).toContain('· Topaz 100 EC: 04.11.2026 tarixinə qədər'),
    );
    expect(plain(box.textContent)).not.toContain('PHI XƏBƏRDARLIĞI');
  } finally {
    spy.mockRestore();
  }
});

test('D-17: the due-late text and reason input, the destination error and the PHI input carry the prototype sizes', async () => {
  const { user, drawer, golden } = await openIncomeDrawer();
  await golden();
  const phiInput = await drawer.findByRole('textbox', { name: t('finance.incomeForm.phiReason') });
  expect(phiInput).toHaveClass('min-h-11', 'border-warning-border');

  await user.click(drawer.getByRole('button', { name: t('finance.income.channel.EXPORT') }));
  await user.click(drawer.getByRole('button', { name: /Nisyə/ }));
  const dest = drawer.getByPlaceholderText(t('finance.incomeForm.destPlaceholder'));
  await user.type(dest, 'a');
  expect(drawer.getByText(t('finance.incomeForm.destNeeded')).closest('p')).toHaveClass(
    'text-[11px]',
    'font-semibold',
  );

  const dates = within(screen.getByRole('dialog', { name: t('finance.incomeForm.title') }))
    .getAllByDisplayValue(/^\d{4}-\d{2}-\d{2}$|^$/)
    .filter((input) => (input as HTMLInputElement).type === 'date');
  await user.clear(dates[0]!);
  await user.type(dates[0]!, '2026-11-01');
  const due = within(screen.getByRole('dialog', { name: t('finance.incomeForm.title') }))
    .getAllByDisplayValue(/^\d{4}-\d{2}-\d{2}$|^$/)
    .filter((input) => (input as HTMLInputElement).type === 'date')[1]!;
  await user.clear(due);
  await user.type(due, '2026-11-15');
  const reason = await drawer.findByRole('textbox', { name: t('finance.incomeForm.dueReason') });
  expect(reason).toHaveClass('min-h-11', 'border-warning-ring');
  expect(drawer.getByText(/^Ödəniş tarixi keçib/)).toHaveClass(
    'text-badge',
    'font-semibold',
    'leading-[normal]',
  );
});
