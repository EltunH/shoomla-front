// Backend sync, slice B3 (docs/backend/sync-2026-12/b3.md, «Fixes, in order»): field work on the finished backend's answers.
import { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { defaultJournalView } from '@/features/field-work/journalView';
import { useJournalViewStore } from '@/features/field-work/store/useJournalViewStore';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const ELSEN = 'Elşən Quliyev';
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
type Body = Record<string, unknown>;
const linesSent = (body: Body | undefined) =>
  ((body?.rows ?? []) as { line: number }[]).map((row) => row.line);

/** The Menecer of f1 with the given Finance level and money switch. */
function managerRights(level: 'NONE' | 'FULL', seesMoney: boolean) {
  const row = roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!;
  row.modules.finance = level;
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: seesMoney } : item,
  );
}
/** Every body sent to `POST path`; the mock handler still answers unless `answer` does. */
function bodiesOf(path: string, answer?: (call: number) => Response | undefined) {
  const bodies: Body[] = [];
  server.use(
    http.post(`${v1}${path}`, async ({ request }) => {
      bodies.push((await request.clone().json()) as Body);
      return answer?.(bodies.length);
    }),
  );
  return bodies;
}
const refusal = (status: number, code: string, rule: string, details: object) =>
  HttpResponse.json(
    { error: { code, message: 'refused', requestId: 'r', rule, details } },
    { status },
  );

async function openJournal(email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  const view = defaultJournalView();
  useJournalViewStore.setState({
    view: { ...view, filters: { ...view.filters, from: '', to: '' } },
  });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByText('Sİ-011');
  return app;
}
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;
async function openComplete(docNo: string, email = SAHIB) {
  const { user } = await openJournal(email);
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const element = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  const dialog = within(element);
  const field = (key: ParseKeys, vars = {}) =>
    dialog.getByLabelText<HTMLInputElement>(t(key, vars), { exact: false });
  const type = (key: ParseKeys, value: string, vars = {}) =>
    fireEvent.change(field(key, vars), { target: { value } });
  const pick = async (key: ParseKeys, name: string) => {
    await user.click(field(key));
    await user.click(await dialog.findByRole('option', { name }));
  };
  const submit = () =>
    user.click(dialog.getByRole('button', { name: t('fieldWork.complete.submit') }));
  /** The preview answered for the current input (its driver box or hint is on screen). */
  return { user, element, dialog, field, type, pick, submit };
}
const stored = (docNo: string) => db.workEntries.find((item) => item.docNo === docNo)!;
const HOURS = { machine: 'Belarus MTZ-82' };
/** Sİ-014, the spraying with a day-wage driver: «Materialsız tamamla», owed, ordered by Elşən. */
async function fillSpray(form: Awaited<ReturnType<typeof openComplete>>) {
  // 22 rows a head: within the norm.
  form.type('fieldWork.complete.actual', '44');
  await form.user.click(form.field('fieldWork.complete.noMaterial'));
  form.type('fieldWork.complete.noMaterialPlaceholder', 'Sifarişlə sahəyə gəlib');
}

describe('F-1, F-13: the completion preview of a machine row', () => {
  test('an answer without `hoursMilli` parses; an hourly driver’s hours are asked for before the save', async () => {
    const bodies = bodiesOf('/work-entries/:id/complete');
    const form = await openComplete('Sİ-011');
    // The preview without hours was read: the hint follows its pay mode.
    expect(await form.dialog.findByText(t('fieldWork.machine.hoursHintHourly'))).toBeVisible();
    form.type('fieldWork.complete.actual', '5');
    await form.pick('fieldWork.complete.assignedBy', ELSEN);
    await form.user.click(
      form.dialog.getByRole('button', { name: t('fieldWork.complete.payable') }),
    );
    await waitFor(() =>
      expect(form.dialog.getByText(t('fieldWork.machine.hoursHintHourly'))).toBeVisible(),
    );
    await form.submit();
    expect(await form.dialog.findByText(t('fieldWork.machine.hoursHourly'))).toBeVisible();
    expect(bodies).toHaveLength(0);
    form.type('fieldWork.machine.hours', '6,5', HOURS);
    const box = await form.dialog.findByText(/^Sürücü haqqı/);
    // The backend names the driver by id only: the staff list gives the name.
    expect(plain(box.closest('p')?.textContent)).toContain('52 ₼ — Elnur Məmmədov');
  });

  test('a daily driver’s answer (no `hoursMilli`) parses too', async () => {
    const form = await openComplete('Sİ-014');
    const box = await form.dialog.findByText(/^Sürücü haqqı/);
    expect(plain(box.closest('p')?.textContent)).toContain('40 ₼ — Kamran Əliyev');
  });
});

test('F-13: the detail shows the hours and the pay of an hourly driver from the backend’s keys', async () => {
  const { user } = await openJournal();
  await user.click(
    within(rowOf('Sİ-007')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-007' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-007/ });
  await waitFor(() =>
    expect(plain(detail.textContent)).toContain('Elnur Məmmədov · 6,50 m-saat = 52 ₼'),
  );
});

test('F-2: a kvartal shows its own share and names the plan’s total as the plan’s', async () => {
  await openJournal();
  const row = plain(rowOf('Sİ-010').textContent);
  expect(row).toContain('67,50 ₼');
  expect(row).toContain('planın cəmi 135 ₼');
  // One kvartal: no second figure.
  expect(plain(rowOf('Sİ-011').textContent)).not.toContain('planın cəmi');
});

test('F-3, F-12: «Materialsız tamamla» on a spraying sends its reason under both keys and refreshes the machines and lakes', async () => {
  const bodies = bodiesOf('/work-entries/:id/complete');
  const refresh = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
  const form = await openComplete('Sİ-014');
  await fillSpray(form);
  await form.user.click(form.dialog.getByRole('button', { name: t('fieldWork.complete.payable') }));
  await form.pick('fieldWork.complete.assignedBy', ELSEN);
  const late: string[] = [];
  server.events.on('response:mocked', ({ request, response }) => {
    if (response.status === 409) late.push(request.url);
  });
  await form.submit();
  await waitFor(() => expect(form.element).not.toBeInTheDocument());
  // The refresh after the save does not ask for the figures of a finished row (409 3.0.4-2).
  expect(late).toEqual([]);
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toMatchObject({
    noMaterialReason: 'Sifarişlə sahəyə gəlib',
    agronomyReason: 'Sifarişlə sahəyə gəlib',
  });
  expect(stored('Sİ-014').status).toBe('COMPLETED');
  const keys = refresh.mock.calls.map(([filters]) => filters?.queryKey?.[0]);
  expect(keys).toEqual(expect.arrayContaining(['machinery', 'irrigation']));
  refresh.mockRestore();
});

describe('F-4, F-5: what is picked is what is written', () => {
  test('without the money right: the debt is said before the save, no wage key goes', async () => {
    managerRights('NONE', false);
    const bodies = bodiesOf('/work-entries/:id/complete');
    const form = await openComplete('Sİ-014', MENECER);
    await fillSpray(form);
    expect(form.dialog.getByText(t('fieldWork.complete.operatorWage'))).toBeVisible();
    expect(form.dialog.queryByRole('button', { name: t('fieldWork.complete.paid') })).toBeNull();
    await form.submit();
    await waitFor(() => expect(form.element).not.toBeInTheDocument());
    for (const key of ['wageStatus', 'isCapex', 'assignedById', 'paidById'])
      expect(bodies[0]).not.toHaveProperty(key);
    expect(stored('Sİ-014').wageStatus).toBe('PAYABLE');
  });

  test('money seen but no wage payment right: owed, with who ordered it; no «Verildi», no capital', async () => {
    managerRights('NONE', true);
    const bodies = bodiesOf('/work-entries/:id/complete');
    const form = await openComplete('Sİ-014', MENECER);
    await fillSpray(form);
    expect(form.dialog.getByText(t('fieldWork.complete.operatorWage'))).toBeVisible();
    expect(form.dialog.queryByRole('button', { name: t('fieldWork.complete.paid') })).toBeNull();
    expect(form.dialog.queryByText(t('fieldWork.complete.capexTitle'))).toBeNull();
    await form.pick('fieldWork.complete.assignedBy', ELSEN);
    await form.submit();
    await waitFor(() => expect(form.element).not.toBeInTheDocument());
    expect(bodies[0]).toMatchObject({ wageStatus: 'PAYABLE', assignedById: 'emp-f1-1' });
    expect(bodies[0]).not.toHaveProperty('isCapex');
    expect(stored('Sİ-014')).toMatchObject({ wageStatus: 'PAYABLE', paidById: null });
  });

  test('«Tapşırıq verən» lists employees only, «Ödəyən» the people of the cash box', async () => {
    const form = await openComplete('Sİ-014');
    const optionsOf = async (key: ParseKeys) => {
      await form.user.click(form.field(key));
      await form.dialog.findByRole('option', { name: ELSEN });
      return form.dialog.getAllByRole('option').map((item) => item.textContent);
    };
    expect((await optionsOf('fieldWork.complete.assignedBy')).join()).not.toContain('Elçin Şəfa');
    const payers = await optionsOf('fieldWork.complete.paidBy');
    expect(payers[0]).toBe('Elçin Şəfa (siz)');
    // Without «Pul verir» (R-53): not offered.
    expect(payers).not.toContain('Kamran Əliyev');
  });
});

describe('F-6: every refusal of the completion has its text', () => {
  test.each<[string, string, object, string]>([
    ['assignedById', '3.10.5-fk', {}, 'fieldWork.complete.personGone'],
    ['parcelId', '3.10.5-fk', {}, 'fieldWork.complete.parcelGone'],
    ['driverId', '3.10.5-fk', {}, 'fieldWork.complete.driverRefused'],
    ['', 'R-26', { fields: ['wageStatus'] }, 'fieldWork.complete.noWage'],
    [
      'phiReason',
      'R-30',
      { harvests: [{ docNo: 'Sİ-007' }, { docNo: 'Sİ-012' }] },
      'fieldWork.phi.warnLateSpray',
    ],
  ])('%s %s', async (name, rule, details, key) => {
    bodiesOf('/work-entries/:id/complete', () =>
      refusal(422, 'VALIDATION', rule, { ...(name ? { field: name } : {}), ...details }),
    );
    const form = await openComplete('Sİ-014');
    await fillSpray(form);
    await form.user.click(
      form.dialog.getByRole('button', { name: t('fieldWork.complete.payable') }),
    );
    await form.pick('fieldWork.complete.assignedBy', ELSEN);
    await form.submit();
    expect(
      await screen.findByText(t(key as ParseKeys, { ...BASE_TERMS, docs: 'Sİ-007, Sİ-012' })),
    ).toBeVisible();
  });
});

describe('F-7, F-9: the plan drawer', () => {
  async function openPlan() {
    const { user } = await openJournal();
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const element = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    const drawer = within(element);
    const task = drawer.getByRole('combobox', { name: 'iş növü seçin' });
    const save = async () => {
      const button = drawer.getByRole('button', { name: t('common.actions.save') });
      await waitFor(() => expect(button).toBeEnabled());
      await user.click(button);
    };
    return { user, element, drawer, task, save };
  }

  test('the same plan sent again keeps its key, a changed one gets its own', async () => {
    const bodies = bodiesOf('/work-entries', () => refusal(500, 'INTERNAL', '', {}));
    const { user, drawer, task, save } = await openPlan();
    await user.click(task);
    await user.click(await drawer.findByRole('option', { name: 'Ot biçini' }));
    await save();
    await waitFor(() => expect(bodies).toHaveLength(1));
    await save();
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]!.clientUuid).toBe(bodies[0]!.clientUuid);
    fireEvent.change(drawer.getAllByLabelText(t('fieldWork.plan.planText'), { exact: false })[0]!, {
      target: { value: '2 cərgə' },
    });
    await save();
    await waitFor(() => expect(bodies).toHaveLength(3));
    expect(bodies[2]!.clientUuid).not.toBe(bodies[0]!.clientUuid);
  });

  test('no water task but «Fertiqasiya», no archived orchard; the refusals have a text', async () => {
    const water = TASK_TYPES.find(
      (item) => item.farmId === 'f1' && item.systemKey === 'IRRIGATION',
    )!;
    TASK_TYPES.push({ ...water, id: 'tt-f1-own-water', systemKey: null, name: 'Damcı suvarma' });
    const owner = USERS.find((user) => user.email === SAHIB)!;
    const other = owner.farms.find((farm) => farm.id !== 'f1')!;
    const { status } = other;
    other.status = 'ARCHIVED';
    try {
      let rule = '3.6.5-irrigation';
      let at = 'entries[0].taskTypeId';
      bodiesOf('/work-entries', () => refusal(422, 'VALIDATION', rule, { field: at }));
      const { user, drawer, task, save } = await openPlan();
      const farms = within(drawer.getByLabelText(t('fieldWork.plan.farm')))
        .getAllByRole('option')
        .map((item) => item.textContent);
      expect(farms).not.toContain(other.name);
      await user.click(task);
      await user.click(await drawer.findByRole('option', { name: 'Ot biçini' }));
      await user.clear(task);
      const options = drawer.getAllByRole('option').map((item) => item.textContent);
      expect(options).toContain('Fertiqasiya');
      expect(options).not.toContain('Damcı suvarma');
      await user.click(drawer.getByRole('option', { name: 'Ot biçini' }));
      await save();
      expect(await screen.findByText(t('fieldWork.plan.errors.irrigation'))).toBeVisible();
      [rule, at] = ['3.10.5-fk', 'entries[0].recommendationId'];
      await save();
      expect(await screen.findByText(t('fieldWork.plan.errors.recommendation'))).toBeVisible();
    } finally {
      TASK_TYPES.pop();
      other.status = status;
    }
  });
});

test('F-10: a reason field takes 200 characters', async () => {
  const form = await openComplete('Sİ-014');
  await form.user.click(form.field('fieldWork.complete.noMaterial'));
  expect(form.field('fieldWork.complete.noMaterialPlaceholder').maxLength).toBe(200);
});

describe('F-11: the import', () => {
  async function openImport(text: string) {
    const { user } = await openJournal();
    await user.click(screen.getByRole('button', { name: 'İmport' }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: text } });
    return { user, dialog };
  }
  const LINE = '01.05.2026;Budama;;Briqada;3;5';

  test('a text without a header goes from line 2 and reads from line 1', async () => {
    const bodies = bodiesOf('/imports/work-entries');
    const { user, dialog } = await openImport(`${LINE}\n02.05.2026;Budama;;Briqada;3;6`);
    await user.click(dialog.getByRole('switch'));
    await waitFor(() => expect(linesSent(bodies.at(-1))).toEqual([2, 3]));
    const list = within(await dialog.findByRole('list', { name: 'Önizləmə' }));
    await waitFor(() =>
      expect(
        list.getAllByRole('listitem').map((item) => item.firstElementChild?.textContent),
      ).toEqual(['1', '2']),
    );
    await user.click(dialog.getByRole('button', { name: 'Yaz — 2 qeyd' }));
    await waitFor(() => expect(bodies.at(-1)?.dryRun).toBe(false));
    expect(linesSent(bodies.at(-1))).toEqual([2, 3]);
  });

  test('a cell too long is named by its line; a refused write by its first error', async () => {
    const bodies = bodiesOf('/imports/work-entries', () =>
      bodies.at(-1)?.dryRun === false
        ? refusal(422, 'VALIDATION', 'IM-rows', {
            errors: [{ line: 2, code: 'UNKNOWN_TASK', value: 'Budama' }],
          })
        : undefined,
    );
    const HEAD = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt';
    const { user, dialog } = await openImport(`${HEAD}\n01.05.2026;Budama;;${'x'.repeat(121)};3;5`);
    expect(
      await dialog.findByText(/2-ci sətir, «Briqada\/kateqoriya»: mətn çox uzundur \(ən çox 120/),
    ).toBeVisible();
    expect(bodies).toHaveLength(0);
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: `${HEAD}\n${LINE}` } });
    await user.click(await dialog.findByRole('button', { name: 'Yaz — 1 qeyd' }));
    expect(await screen.findByText(/^Heç nə yazılmadı — xətalı sətir: 1\./)).toBeVisible();
  });
});
