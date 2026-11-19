// S3 RC7 step 3 (audit D-8, inventory docs/inventory/drafts/registry-catalog-fincats-rc7.md D rows): the category
// pickers of the Məsrəf, Sərmayə and Gəlir drawers get the real quick add and full form instead of «tezliklə». Built on
// Q265 a (another spelling picks the existing row), Q266 a (the drawer's orchard), Q267 a (Gəlir: Tip fixed), Q268 a
// (every finance category writer, vault 3.10-registry.md:60).
import {
  act,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { FINANCE_CATEGORIES } from '@/mocks/finance';
import { STAMP } from '@/mocks/fixtures';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type Scope = BoundFunctions<typeof queries>;

async function openDrawer(tab: 'opex' | 'capex' | 'income', email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  const action = t(`finance.tabs.${tab}.action`);
  await view.user.click(await screen.findByRole('button', { name: action }));
  const title = {
    opex: t('finance.expenseForm.title'),
    capex: t('finance.capexForm.title'),
    income: t('finance.incomeForm.title'),
  }[tab];
  const dialog = await screen.findByRole('dialog', { name: title });
  return { ...view, drawer: within(dialog) };
}

const category = (drawer: Scope) => drawer.getByRole('combobox', { name: /^Kateqoriya/ });
const rowOf = (name: string, kind: string) =>
  FINANCE_CATEGORIES.find((row) => row.farmId === 'f1' && row.name === name && row.kind === kind);

async function typeIn(user: UserEvent, drawer: Scope, text: string) {
  const input = category(drawer);
  await user.clear(input);
  await user.type(input, text);
}

describe('Məsrəf drawer (D-1 .. D-7)', () => {
  test('D-3, D-4 (B-24, B-27): «Sı» offers the quick add; it writes to the orchard, picks the row, toasts', async () => {
    const posts = recordRequests('POST', '/v1/fin-categories');
    const { user, drawer } = await openDrawer('opex');
    await typeIn(user, drawer, 'QA-Tez kat');
    const quick = await drawer.findByRole('button', {
      name: '+ «QA-Tez kat» — yeni kateqoriya kimi əlavə et',
    });
    expect(quick).toBeEnabled();
    await user.click(quick);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() => expect(category(drawer)).toHaveValue('QA-Tez kat'));
    expect(rowOf('QA-Tez kat', 'EXPENSE')).toBeTruthy();
    expect(posts).toHaveLength(1);
  });

  test('B-25: an exact name in another case has no add row', async () => {
    const { user, drawer } = await openDrawer('opex');
    await typeIn(user, drawer, 'KOMMUNAL');
    expect(await drawer.findByRole('option', { name: 'Kommunal' })).toBeInTheDocument();
    expect(drawer.queryByRole('button', { name: /yeni kateqoriya/ })).toBeNull();
  });

  test('D-5 (Q265 a, B-26): another spelling of an existing name picks it with the toast, writes nothing', async () => {
    const { user, drawer } = await openDrawer('opex');
    // The backend key folds only case and i / ı (Z-18), which the picker already treats as an exact match (B-25), so
    // the existing row is one another writer saved after the picker loaded: the quick add still offers it.
    FINANCE_CATEGORIES.push({
      id: 'fc-f1-u-qa-gec',
      farmId: 'f1',
      name: 'QA-Gec yazı',
      kind: 'EXPENSE',
      systemKey: null,
      statusLocked: false,
      active: true,
      updatedAt: STAMP,
    });
    await typeIn(user, drawer, 'QA-GEC YAZI');
    await user.click(
      await drawer.findByRole('button', {
        name: '+ «QA-GEC YAZI» — yeni kateqoriya kimi əlavə et',
      }),
    );
    expect(
      await screen.findByText('«QA-Gec yazı» artıq var — mövcud kateqoriya seçildi.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(category(drawer)).toHaveValue('QA-Gec yazı'));
    expect(
      FINANCE_CATEGORIES.filter((row) => row.farmId === 'f1' && /^QA-Gec/i.test(row.name)),
    ).toHaveLength(1);
  });

  test('D-6, D-7 (B-28, B-29): the full form «Yeni xərc kateqoriyası» saves and picks; a duplicate picks the existing', async () => {
    const { user, drawer } = await openDrawer('opex');
    await user.click(category(drawer));
    await user.click(
      await drawer.findByRole('button', { name: t('finance.expenseForm.addCategory') }),
    );
    let form = await screen.findByRole('dialog', { name: 'Yeni xərc kateqoriyası' });
    expect(within(form).queryByLabelText(/^Tip/)).toBeNull();
    const name = within(form).getByLabelText(/^Ad/);
    expect(name).toHaveAttribute('placeholder', 'məs. Sığorta');
    await user.type(name, 'QA-Tam xərc');
    await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() => expect(category(drawer)).toHaveValue('QA-Tam xərc'));

    await user.clear(category(drawer));
    await user.click(
      await drawer.findByRole('button', { name: t('finance.expenseForm.addCategory') }),
    );
    form = await screen.findByRole('dialog', { name: 'Yeni xərc kateqoriyası' });
    await user.type(within(form).getByLabelText(/^Ad/), 'kommunal');
    await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
    expect(
      await screen.findByText('«Kommunal» artıq var — mövcud kateqoriya seçildi.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Yeni xərc kateqoriyası' })).toBeNull(),
    );
    await waitFor(() => expect(category(drawer)).toHaveValue('Kommunal'));
  });

  test('D-13 (Q268 a): the Accountant adds from the drawer too', async () => {
    const { user, drawer } = await openDrawer('opex', 'muhasib@shoomla.az');
    await typeIn(user, drawer, 'QA-Mühasib kat');
    await user.click(
      await drawer.findByRole('button', {
        name: '+ «QA-Mühasib kat» — yeni kateqoriya kimi əlavə et',
      }),
    );
    await waitFor(() => expect(category(drawer)).toHaveValue('QA-Mühasib kat'));
    expect(rowOf('QA-Mühasib kat', 'EXPENSE')).toBeTruthy();
  });
});

describe('Sərmayə drawer (D-8)', () => {
  test('the full form «Yeni sərmayə kateqoriyası» with «məs. Hasar çəkilişi» writes a Sərmayə row', async () => {
    const { user, drawer } = await openDrawer('capex');
    await user.click(category(drawer));
    await user.click(
      await drawer.findByRole('button', { name: t('finance.expenseForm.addCategory') }),
    );
    const form = await screen.findByRole('dialog', { name: 'Yeni sərmayə kateqoriyası' });
    const name = within(form).getByLabelText(/^Ad/);
    expect(name).toHaveAttribute('placeholder', 'məs. Hasar çəkilişi');
    await user.type(name, 'QA-Hasar');
    await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(category(drawer)).toHaveValue('QA-Hasar'));
    expect(rowOf('QA-Hasar', 'CAPEX')).toBeTruthy();
  });
});

describe('Gəlir drawer (D-9, D-10)', () => {
  async function openOther() {
    const opened = await openDrawer('income');
    await opened.user.click(
      opened.drawer.getByRole('button', { name: t('finance.incomeForm.kindOther') }),
    );
    const select = opened.drawer.getByRole<HTMLSelectElement>('combobox', {
      name: /^Kateqoriya/,
    });
    await waitFor(() => expect(select.options.length).toBeGreaterThan(2));
    return { ...opened, select };
  }

  test('D-9 (Q267 a): «+ Yeni gəlir kateqoriyası…» opens «Yeni maliyyə kateqoriyası» without Tip; the save is chosen', async () => {
    const { user, select } = await openOther();
    const add = [...select.options].find(
      (option) => option.text === t('finance.incomeForm.categoryAdd'),
    )!;
    expect(add.disabled).toBe(false);
    await user.selectOptions(select, add);
    const form = await screen.findByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' });
    expect(within(form).queryByLabelText(/^Tip/)).toBeNull();
    await user.type(within(form).getByLabelText(/^Ad/), 'QA-Subsidiya');
    await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(select.selectedOptions[0]?.text).toBe('QA-Subsidiya'));
    expect(rowOf('QA-Subsidiya', 'INCOME')).toBeTruthy();
  });

  test('B-33: a duplicate keeps the form with ««xidmət» (Gəlir) artıq var.»', async () => {
    const { user, select } = await openOther();
    await act(async () => {
      await user.selectOptions(
        select,
        [...select.options].find((option) => option.text === t('finance.incomeForm.categoryAdd'))!,
      );
    });
    const form = await screen.findByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' });
    await user.type(within(form).getByLabelText(/^Ad/), 'xidmət');
    await user.click(within(form).getByRole('button', { name: t('common.actions.add') }));
    expect(await within(form).findByText('«xidmət» (Gəlir) artıq var.')).toBeInTheDocument();
  });
});
