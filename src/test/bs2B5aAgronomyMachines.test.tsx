// Sync slice B5a (docs/backend/sync-2026-12/b5.md): the recommendation on the backend's contract (F-1, F-2, F-3), the retry
// keys (F-9), a deleted machine's card (F-7). The refusals are the backend's (agro-task.service.ts, agro-target.service.ts).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { MACHINES } from '@/mocks/machinery';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const t = i18n.t.bind(i18n);
type Body = Record<string, unknown>;

function bodiesOf(path: string) {
  const bodies: Body[] = [];
  server.use(
    http.post(`${v1}${path}`, async ({ request }) => {
      bodies.push((await request.clone().json()) as Body);
    }),
  );
  return bodies;
}

function open(path: string = MODULE_PATHS.agronomy) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  return renderApp(path);
}

async function send(path: string, body: Body) {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const response = await fetch(`${v1}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ farmId: 'f1', ...body }),
  });
  const json = (await response.json()) as { data?: Body; error?: { details?: { field?: string } } };
  return { status: response.status, data: json.data, field: json.error?.details?.field };
}

const formOf = () => screen.findByRole('dialog', { name: t('agronomy.form.title') });
const save = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: t('agronomy.form.submit') });
const field = (dialog: HTMLElement, name: string) =>
  within(dialog).getAllByLabelText<HTMLSelectElement>(new RegExp(`^${name}`), {
    selector: 'select, input',
  })[0]!;

/** The form with a kvartal, a target and one preparation. */
async function filled() {
  open();
  fireEvent.click(await screen.findByRole('button', { name: t('agronomy.add') }));
  const dialog = await formOf();
  await waitFor(() => {
    expect(field(dialog, 'Kvartal').options.length).toBeGreaterThan(1);
    expect(field(dialog, 'Hədəf').options.length).toBeGreaterThan(2);
    expect(field(dialog, 'Preparat').options.length).toBeGreaterThan(1);
  });
  fireEvent.change(field(dialog, 'Kvartal'), { target: { value: 'f1k1' } });
  fireEvent.change(field(dialog, 'Hədəf'), { target: { value: 'Unlu şeh' } });
  fireEvent.change(field(dialog, 'Preparat'), { target: { value: 'mat-f1-topaz' } });
  return dialog;
}

const cardOf = async (docNo: string) => {
  const list = await screen.findByRole('list', { name: t('agronomy.title') });
  return within(list)
    .getAllByRole('listitem')
    .find((item) => item.querySelector('[data-docno]')?.textContent === docNo)!;
};

test('F-1 the list opens with a preparation’s `doseMilli`; three decimals are not rounded', async () => {
  db.agroTasks.find((item) => item.id === 'ag-f1-2')!.materials[0]!.doseMilli = 1_125;
  open();
  expect((await cardOf('AQ-003')).textContent).toContain('Bordo qarışığı 1,125 kq/ha');
  expect((await cardOf('AQ-001')).textContent).toContain('Topaz 100 EC 40 ml/100L');
});

test('F-2 the save sends the structured keys, the dose in thousandths and the note alone', async () => {
  const bodies = bodiesOf('/agro-tasks');
  const dialog = await filled();
  fireEvent.change(within(dialog).getByLabelText('Doza'), { target: { value: '0,125' } });
  fireEvent.change(within(dialog).getByLabelText('Qeyd'), { target: { value: ' səhər ' } });
  fireEvent.click(save(dialog));
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]).toEqual({
    clientUuid: expect.any(String) as string,
    farmId: 'f1',
    parcelId: 'f1k1',
    text: 'səhər',
    priority: 'NORMAL',
    target: 'Unlu şeh',
    materials: [{ materialId: 'mat-f1-topaz', doseMilli: 125, doseUnit: 'ML_PER_100L' }],
    method: 'SPRAY',
    dueDate: addDaysIso(todayIso(), 5),
  });
});

test.each([
  ['target', 'targetRefused'],
  ['dueDate', 'duePast'],
  ['materials.0.materialId', 'preparationGone'],
  ['materials.0.doseUnit', 'unitRefused'],
] as const)('F-2 a 422 on %s is said at its field until the form changes', async (name, key) => {
  server.use(
    http.post(`${v1}/agro-tasks`, () =>
      apiError(422, 'VALIDATION', 'refused', { details: { field: name } }),
    ),
  );
  const dialog = await filled();
  const text = t(`agronomy.form.${key}`);
  expect(within(dialog).queryByText(text)).toBeNull();
  fireEvent.click(save(dialog));
  expect(await within(dialog).findByText(text)).toBeVisible();
  fireEvent.change(within(dialog).getByLabelText('Qeyd'), { target: { value: 'başqa' } });
  expect(within(dialog).queryByText(text)).toBeNull();
});

test('F-2 a day before today blocks the save; a repeat keeps its orchard and its dose', async () => {
  const bodies = bodiesOf('/agro-tasks');
  const dialog = await filled();
  fireEvent.change(within(dialog).getByLabelText('Son icra tarixi'), {
    target: { value: addDaysIso(todayIso(), -1) },
  });
  expect(within(dialog).getByText(t('agronomy.form.duePast'))).toBeVisible();
  expect(save(dialog)).toHaveAttribute('aria-disabled', 'true');
  expect(field(dialog, 'Bağ')).toBeEnabled();
  fireEvent.click(within(dialog).getByRole('button', { name: t('agronomy.form.cancel') }));
  fireEvent.click(await screen.findByRole('button', { name: t('common.discard.confirm') }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  fireEvent.click(
    within(await cardOf('AQ-005')).getByRole('button', { name: t('agronomy.card.repeat') }),
  );
  const repeat = await formOf();
  expect(field(repeat, 'Bağ')).toBeDisabled();
  expect(within(repeat).getByLabelText('Doza')).toHaveValue('40');
  await waitFor(() => expect(save(repeat)).not.toHaveAttribute('aria-disabled'));
  fireEvent.click(save(repeat));
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]).toMatchObject({
    repeatOfId: 'ag-f1-4',
    materials: [{ materialId: 'mat-f1-topaz', doseMilli: 40_000, doseUnit: 'ML_PER_100L' }],
  });
});

test('F-9 the same recommendation sent again keeps its key, a changed one takes a new one', async () => {
  const bodies: Body[] = [];
  server.use(
    http.post(`${v1}/agro-tasks`, async ({ request }) => {
      bodies.push((await request.json()) as Body);
      return HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 });
    }),
  );
  const dialog = await filled();
  const press = async (count: number) => {
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    fireEvent.click(save(dialog));
    await waitFor(() => expect(bodies).toHaveLength(count));
  };
  await press(1);
  await press(2);
  fireEvent.change(within(dialog).getByLabelText('Qeyd'), { target: { value: 'başqa' } });
  await press(3);
  const keys = bodies.map((body) => body.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

test('F-9 the machine form and the service form: the same body keeps its key, a changed one does not', async () => {
  const bodies: Body[] = [];
  const fail = async ({ request }: { request: Request }) => {
    bodies.push((await request.json()) as Body);
    return HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 });
  };
  server.use(http.post(`${v1}/machines`, fail), http.post(`${v1}/machines/:id/services`, fail));
  const { user } = open(MODULE_PATHS.machinery);
  const sendThrice = async (button: string, box: string) => {
    const dialog = await screen.findByRole('dialog');
    const press = async (count: number) => {
      const submit = within(dialog).getByRole('button', { name: button });
      await waitFor(() => expect(submit).toBeEnabled());
      fireEvent.click(submit);
      await waitFor(() => expect(bodies).toHaveLength(count));
    };
    const start = bodies.length;
    await press(start + 1);
    await press(start + 2);
    fireEvent.change(field(dialog, box), { target: { value: 'Başqa yazı' } });
    await press(start + 3);
    const [first, second, third] = bodies.slice(start).map((body) => body.clientUuid);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  };
  await user.click(await screen.findByRole('button', { name: t('machinery.add.machines') }));
  const form = await screen.findByRole('dialog');
  await waitFor(() => expect(field(form, 'Növ').options.length).toBeGreaterThan(1));
  fireEvent.change(field(form, 'Ad'), { target: { value: 'Yeni traktor' } });
  fireEvent.change(field(form, 'Alış qiyməti'), { target: { value: '45000' } });
  await sendThrice(t('machinery.form.add'), 'Ad');
  fireEvent.click(within(form).getByRole('button', { name: t('machinery.form.cancel') }));
  fireEvent.click(await screen.findByRole('button', { name: t('common.discard.confirm') }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  await user.click(await screen.findByRole('button', { name: /^Belarus MTZ-82/ }));
  const service = screen.getByRole('button', { name: t('machinery.actions.service') });
  await waitFor(() => expect(service).toBeEnabled());
  await user.click(service);
  const record = await screen.findByRole('dialog');
  fireEvent.change(field(record, 'Nə edildi'), { target: { value: 'yağ dəyişdi' } });
  fireEvent.change(field(record, 'Növbəti baxım'), { target: { value: '' } });
  await sendThrice(t('machinery.service.save'), 'Nə edildi');
});

test('F-7 a machine deleted elsewhere is still answered, with `deletedAt`: its card closes', async () => {
  const { user } = open(MODULE_PATHS.machinery);
  const head = await screen.findByRole('button', { name: /^Belarus MTZ-82/ });
  // Deleted between the list and the card.
  MACHINES.find((item) => item.id === 'mc-f1-mtz82')!.deletedAt = new Date().toISOString();
  await user.click(head);
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /^Belarus MTZ-82/ })).not.toBeInTheDocument(),
  );
});

test('the mock refuses what the backend refuses', async () => {
  const line = { materialId: 'mat-f1-topaz', doseUnit: 'ML_PER_100L' };
  const refusal = async (body: Body) => {
    const { status, field: name } = await send('/agro-tasks', {
      clientUuid: crypto.randomUUID(),
      target: 'Unlu şeh',
      ...body,
    });
    return [status, name];
  };
  expect(await refusal({ target: undefined, text: 'yalnız mətn', materials: [line] })).toEqual([
    422,
    'target',
  ]);
  expect(await refusal({ dueDate: addDaysIso(todayIso(), -1) })).toEqual([422, 'dueDate']);
  expect(await refusal({ varietyIds: ['var-f1-golden'] })).toEqual([422, 'varietyIds']);
  expect(await refusal({ materials: [line, { ...line, materialId: 'mat-f2-topaz' }] })).toEqual([
    422,
    'materials.1.materialId',
  ]);
  expect(await refusal({ materials: [{ ...line, doseUnit: 'KG_PER_HA' }] })).toEqual([
    422,
    'materials.0.doseUnit',
  ]);
  // An executed one is not closed, and a repeat is of the same orchard.
  expect((await send('/agro-tasks/ag-f1-4/done', {})).status).toBe(409);
  expect(
    (
      await send('/agro-tasks', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f2',
        target: 'Bit',
        repeatOfId: 'ag-f1-4',
      })
    ).status,
  ).toBe(404);
});
