// Backend sync, code review parts D and E (docs/backend/sync-2026-12/bs1-notes.md): the finance part, and the amounts
// with a third decimal in the other forms.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { onTestFinished } from 'vitest';
import { defaultAccess, type FarmAccess } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { useCreateIncomeMutation } from '@/features/finance/api/useFinanceMutations';
import { financePermissions } from '@/features/finance/permissions';
import { planFormSchema } from '@/features/field-work/schemas';
import { db } from '@/mocks/db';
import { FARMS, USERS } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES, type ModuleId } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const FINE = () => t('validation.moneyDecimals');

const rowOf = (role: string, farm = 'f1') => roleMatrixOf(farm).find((item) => item.role === role)!;
function setLevel(role: string, module: ModuleId, level: 'NONE' | 'VIEW' | 'FULL', farm = 'f1') {
  rowOf(role, farm).modules[module] = level;
}
function setToggle(role: string, key: string, on: boolean, farm = 'f1') {
  rowOf(role, farm).toggles.find((item) => item.key === key)!.on = on;
}
function open(path: string, email = SAHIB, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(path);
}
function bodiesOf(method: string, path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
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
/** The documents whose row offers a void now. */
const voidable = () => {
  const [before, after] = t('finance.expenses.voidOf', { docNo: '#' }).split('#');
  return screen
    .queryAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? '')
    .filter((name) => name !== '' && name.startsWith(before!) && name.endsWith(after!))
    .map((name) => name.slice(before!.length, name.length - after!.length));
};

describe('E1: Maliyyə at «Baxır» has no salaries (farm-cells.ts:106-112)', () => {
  const at = (level: 'view' | 'full'): FarmAccess => {
    const access = defaultAccess('ACCOUNTANT', 'f1');
    return { ...access, modules: { ...access.modules, finance: level } };
  };
  test('the right follows «Tam»', () => {
    expect(financePermissions([at('full')]).canReadSalaries).toBe(true);
    expect(financePermissions([at('view')]).canReadSalaries).toBe(false);
    expect(financePermissions([{ ...at('full'), archived: true }]).canReadSalaries).toBe(true);
    // «Bütün bağlar»: one farm at «Tam» is enough, as for every read.
    expect(financePermissions([at('view'), at('full')]).canReadSalaries).toBe(true);
  });
  test('«Bu gün» does not ask for them and shows the rest', async () => {
    setLevel('ACCOUNTANT', 'finance', 'VIEW');
    server.use(
      http.get(`${v1}/finance/salaries/pending`, () =>
        HttpResponse.json(
          { error: { code: 'FORBIDDEN_SCOPE', message: 'x', requestId: 'r' } },
          { status: 403 },
        ),
      ),
    );
    const salaries = recordRequests('GET', '/finance/salaries');
    const today = recordRequests('GET', '/balances/today');
    open(`${MODULE_PATHS.finance}?tab=cash`, MUHASIB);
    await waitFor(() => expect(today.length).toBeGreaterThan(0));
    await screen.findByText(t('finance.cashbook.title'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 500)));
    expect(salaries).toHaveLength(0);
    expect(screen.queryAllByRole('button', { name: t('common.actions.retry') })).toEqual([]);
  });
});

type Row = {
  docNo: string;
  source: string;
  direction?: string;
  state?: string;
  sourceModule?: string | null;
};
describe('E3: without «Pul məbləğlərini görür» no void that takes money out of a box', () => {
  test('sales: only the unpaid ones', async () => {
    const live = db.financeEvents.filter(
      (item) => item.farmId === 'f1' && item.kind === 'INCOME' && item.status !== 'VOID',
    );
    const paid = live.filter((item) => item.payment === 'PAID').map((item) => item.docNo);
    expect(paid.length).toBeGreaterThan(0);
    setToggle('ACCOUNTANT', 'SEE_MONEY', false);
    open(`${MODULE_PATHS.finance}?tab=income`, MUHASIB);
    expect(await screen.findAllByText(new RegExp(live[0]!.docNo))).not.toHaveLength(0);
    await waitFor(() => expect(voidable().length).toBeGreaterThan(0));
    expect(voidable().filter((docNo) => paid.includes(docNo))).toEqual([]);
  });
  test('expenses: a plain paid one stays, a purchase paid from the box does not', async () => {
    setToggle('ACCOUNTANT', 'SEE_MONEY', false);
    const { queryClient } = open(`${MODULE_PATHS.finance}?tab=opex`, MUHASIB);
    const plain = db.financeEvents
      .filter((item) => item.farmId === 'f1' && item.kind === 'EXPENSE' && item.payment === 'PAID')
      .map((item) => item.docNo)
      .filter((docNo) => docNo.startsWith('MS-'));
    await waitFor(() =>
      expect(voidable().filter((docNo) => plain.includes(docNo))).not.toEqual([]),
    );
    // Bought from the box: the material and lot purchases the list marks as paid.
    const bought = queryClient
      .getQueriesData<{ items?: Row[] }>({ queryKey: ['finance'] })
      .flatMap(([, data]) => (Array.isArray(data?.items) ? data.items : []))
      .filter((row) => row.state === 'PAID' && /materials|lot/.test(row.sourceModule ?? ''))
      .map((row) => row.docNo);
    expect(bought.length).toBeGreaterThan(0);
    expect(voidable().filter((docNo) => bought.includes(docNo))).toEqual([]);
  });
  test('the cash book: money that went out only', async () => {
    setToggle('ACCOUNTANT', 'SEE_MONEY', false);
    const { queryClient } = open(`${MODULE_PATHS.finance}?tab=cash`, MUHASIB);
    await screen.findByText(t('finance.cashbook.title'));
    const rows = () =>
      queryClient
        .getQueriesData<{ items?: Row[] }>({ queryKey: ['finance'] })
        .flatMap(([, data]) => (Array.isArray(data?.items) ? data.items : []))
        .filter((row) => ['CASH_OPERATION', 'PAYMENT', 'CASH_COUNT'].includes(row.source));
    await waitFor(() => expect(rows().some((row) => row.direction === 'IN')).toBe(true));
    const text = [...document.querySelectorAll('main button[aria-label]')]
      .map((button) => button.getAttribute('aria-label')!)
      .filter((name) => /ləğv/i.test(name));
    const offered = (row: Row) => text.some((name) => name.includes(row.docNo));
    expect(rows().filter((row) => row.direction === 'IN' && offered(row))).toEqual([]);
    expect(rows().some((row) => row.direction === 'OUT' && offered(row))).toBe(true);
  });
});

test('E4: the lock for all farms leaves out a farm without the right, and says which', async () => {
  const farms = [...FARMS, USERS.find((item) => item.email === 'sezon@shoomla.az')!.farms[0]!];
  expect(farms).toHaveLength(3);
  const account = USERS.find((item) => item.email === MUHASIB)!;
  const before = { ...account };
  onTestFinished(() => void Object.assign(account, before));
  account.farms = farms;
  account.farmRoles = farms.map((farm) => ({ farmId: farm.id, role: 'ACCOUNTANT' }) as never);
  farms.forEach((farm, index) => {
    setLevel('ACCOUNTANT', 'finance', 'FULL', farm.id);
    setToggle('ACCOUNTANT', 'LOCK_PERIOD', index < 2, farm.id);
  });
  const sent = bodiesOf('PUT', /\/lock-date\/forward$/);
  const { user } = open(MODULE_PATHS.finance, MUHASIB, farms[0]!.id);
  await user.click(await screen.findByRole('button', { name: t('finance.lock') }));
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  expect(
    await dialog.findByText(t('finance.lockDialog.leftOut', { list: farms[2]!.name })),
  ).toBeVisible();
  await user.click(
    dialog.getByRole('button', { name: t('finance.lockDialog.scopeAll', { n: 2 }) }),
  );
  await user.click(dialog.getByRole('button', { name: t('finance.lockDialog.lastMonthEnd') }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: t('finance.lockDialog.save') })).toBeEnabled(),
  );
  await user.click(dialog.getByRole('button', { name: t('finance.lockDialog.save') }));
  await waitFor(() => expect(sent).toHaveLength(1));
  const also = sent[0]!.alsoFarms as { farmId: string }[];
  expect([sent[0]!.farmId, ...also.map((item) => item.farmId)]).toEqual([
    farms[0]!.id,
    farms[1]!.id,
  ]);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

describe('D4: no link into a closed section', () => {
  test('the season archive has no cost price link without Maliyyə', async () => {
    setLevel('MANAGER', 'finance', 'NONE');
    const { user } = open(MODULE_PATHS.plantings, 'menecer@shoomla.az');
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = within(
      await screen.findByRole('region', { name: t('plantings.season.panelTitle') }),
    );
    await user.click(
      await panel.findByRole('button', {
        name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
      }),
    );
    expect(panel.getByText(/bağladı: Elçin Şəfa/)).toBeVisible();
    expect(panel.queryByRole('link', { name: t('plantings.season.viewMaya') })).toBeNull();
    // The sort's own dialog too.
    const rows = document.querySelectorAll<HTMLElement>('[data-season-sort-row]');
    expect(rows.length).toBeGreaterThan(0);
    await user.click(rows[0]!);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('button', { name: t('plantings.sortDialog.close') })).toBeVisible();
    expect(dialog.queryByRole('button', { name: t('plantings.sortDialog.mayaLink') })).toBeNull();
  });

  test('«Tam qeydə bax» of a cost price line is off and says why', async () => {
    for (const module of ['machinery', 'materials', 'fieldWork'] as const)
      setLevel('ACCOUNTANT', module, 'NONE');
    const line = (key: string, over: Record<string, unknown>) => ({
      ...{ source: 'EVENT', eventId: null, workEntryId: null, materialId: null, docNo: null },
      ...{ businessDate: '2026-09-01', categoryId: null, basis: 'PARCEL', overNorm: false },
      ...{ unpriced: false, amount: 1_000, itemAmount: 1_000, recordKey: key, recordAmount: 1_000 },
      ...{ description: `BS4 ${key}`, descriptionEn: null, partyName: null, assignedByName: null },
      ...{ paidByName: null, farmId: 'f1', parcelId: 'f1k1', parcelName: null },
      ...{ varietyId: 'var-f1-golden', sharePercent: 100, crew: [], crewEn: [] },
      ...{ materialText: null, carrySeasonId: null },
      ...over,
    });
    const lines = [
      line('fuel', { source: 'FUEL', docNo: 'YN-012' }),
      line('tara', { source: 'TARA' }),
      line('material', { source: 'MATERIAL', workEntryId: 'we-1' }),
    ];
    server.use(
      http.get(`${v1}/finance/maya/explain`, () =>
        HttpResponse.json({
          data: lines,
          meta: {
            ...{ page: 1, limit: 100, total: 3, totalCapped: false },
            sum: { recordCount: 3, noHarvestCost: 0 },
          },
        }),
      ),
      http.get(`${v1}/finance/maya/categories`, () => HttpResponse.json({ data: [] })),
    );
    const { user } = open(`${MODULE_PATHS.finance}?tab=cost-price`, MUHASIB);
    for (const { recordKey } of lines) {
      const name = new RegExp(`BS4 ${recordKey}`);
      await user.click(await screen.findByRole('button', { name }));
      const dialog = within(await screen.findByRole('dialog', { name }));
      const full = dialog.getByRole('button', { name: t('finance.maya.explain.line.openFull') });
      expect(full).toBeDisabled();
      expect(full).toHaveAttribute('title', t('finance.maya.explain.line.noTarget.closed'));
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });
});

test('D6: a sale reads the plantings again', async () => {
  vi.spyOn(financeApi, 'createIncome').mockResolvedValue({ id: 'x', docNo: 'ST-X' } as never);
  const client = createQueryClient();
  client.setQueryData(['plantings', 'f1', 'x'], 1);
  signInAs(SAHIB);
  const { result } = renderHook(() => useCreateIncomeMutation(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  act(() => result.current.mutate({ farmId: 'f1', lines: [] } as never));
  await waitFor(() => expect(result.current.isPending).toBe(false));
  await waitFor(() =>
    expect(client.getQueryState(['plantings', 'f1', 'x'])!.isInvalidated).toBe(true),
  );
});

describe('an amount finer than a qəpik is an error on its field, never rounded', () => {
  test('a machine', async () => {
    const sent = bodiesOf('POST', /\/v1\/machines$/);
    const { user } = open(MODULE_PATHS.machinery);
    await user.click(await screen.findByRole('button', { name: 'Özügedən əlavə et' }));
    const form = within(await screen.findByRole('dialog', { name: 'Yeni özügedən texnika' }));
    await waitFor(() => expect(form.getByRole('combobox', { name: /^Növ/ })).not.toHaveValue(''));
    await user.type(form.getByRole('textbox', { name: /^Ad/ }), 'BS4 traktor');
    const price = form.getByRole('textbox', { name: /^Alış qiyməti/ });
    fireEvent.change(price, { target: { value: '100,555' } });
    await user.click(form.getByRole('button', { name: 'Əlavə et' }));
    expect(await form.findByText(FINE())).toBeVisible();
    expect(sent).toHaveLength(0);
    fireEvent.change(price, { target: { value: '100,55' } });
    await user.click(form.getByRole('button', { name: 'Əlavə et' }));
    await waitFor(() => expect(sent.map((body) => body.buyPrice)).toEqual([10_055]));
  });

  test('a day rate of a plan', () => {
    const issues = (rate: string) => {
      const worker = { kind: 'DAILY', categoryId: 'c', headcount: '1', gender: 'MALE', rate };
      const result = planFormSchema.shape.workers.safeParse([{ ...worker, staffIds: [] }]);
      return result.success ? [] : result.error.issues.map((issue) => issue.message);
    };
    expect(issues('25,555')).toEqual(['validation.moneyDecimals']);
    expect(issues('25,55')).toEqual([]);
    expect(issues('')).toEqual([]);
    expect(issues('abc')).toEqual(['validation.positiveNumber']);
  });

  async function openTara() {
    const app = open(MODULE_PATHS.materials);
    await app.user.click(await screen.findByRole('button', { name: 'Tara' }));
    return app;
  }
  test('a tara type', async () => {
    const { user } = await openTara();
    await user.click(await screen.findByRole('button', { name: 'Tara növü' }));
    const form = within(await screen.findByRole('dialog'));
    await form.findByRole('combobox', { name: 'Vahid' });
    await user.type(form.getByRole('textbox', { name: /^Ad/ }), 'BS4 xırda');
    const price = form.getByRole('spinbutton', {
      name: new RegExp(`^${t('materials.tara.typeForm.price').split(' ')[0]!}`),
    });
    const save = form.getByRole('button', { name: 'Yadda saxla' });
    fireEvent.change(price, { target: { value: '2.345' } });
    expect(await form.findByText(FINE())).toBeVisible();
    expect(save).toBeDisabled();
    fireEvent.change(price, { target: { value: '2.34' } });
    await waitFor(() => expect(save).toBeEnabled());
  });
  test('a tara receipt: its deposit and its sum', async () => {
    const { user } = await openTara();
    await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    await form.findByTestId('tara-balance');
    await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'alis');
    await user.type(form.getByRole('spinbutton', { name: /^Say/ }), '1');
    const sum = await form.findByRole('spinbutton', { name: 'Cəm məbləğ (₼)' });
    fireEvent.change(sum, { target: { value: '4.555' } });
    expect(await form.findByText(FINE())).toBeVisible();
    expect(form.getByRole('button', { name: 'Qəbzi yaz' })).toBeDisabled();
  });

  test('a monthly person', async () => {
    const { user } = open(ROUTES.registryTab('staff'));
    await user.click(await screen.findByRole('button', { name: 'Yeni işçi' }));
    const form = within(await screen.findByRole('dialog', { name: 'Yeni işçi' }));
    await user.type(form.getByLabelText(/^Ad\b/), 'Rauf');
    const salary = form.getByLabelText(/^Aylıq maaş \(₼\)/);
    fireEvent.change(salary, { target: { value: '800,555' } });
    await user.type(form.getByLabelText(/^Ödəniş günləri/), '5');
    const save = form.getByRole('button', { name: t('common.actions.add') });
    expect(await form.findByText(FINE())).toBeVisible();
    expect(save).toBeDisabled();
    fireEvent.change(salary, { target: { value: '800,55' } });
    expect(form.queryByText(FINE())).toBeNull();
    expect(save).toBeEnabled();
  });

  test('a worker category, both rates', async () => {
    const { user } = open(ROUTES.registryTab('workers'));
    await user.click(
      (await screen.findAllByRole('button', { name: t('registry.catalog.primary.workers') }))[0]!,
    );
    const form = within(await screen.findByRole('dialog'));
    await user.type(form.getByLabelText(/^Kateqoriya adı/), 'BS4 briqada');
    const [men, women] = form
      .getAllByRole('textbox')
      .filter((input) => input.getAttribute('inputmode') === 'decimal');
    const save = form.getByRole('button', { name: t('common.actions.add') });
    fireEvent.change(men!, { target: { value: '25,555' } });
    expect(await form.findByText(FINE())).toBeVisible();
    expect(save).toBeDisabled();
    fireEvent.change(men!, { target: { value: '25,55' } });
    expect(save).toBeEnabled();
    fireEvent.change(women!, { target: { value: '20,555' } });
    expect(save).toBeDisabled();
    fireEvent.change(women!, { target: { value: '20,5' } });
    expect(save).toBeEnabled();
  });
});
