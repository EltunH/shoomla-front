// Group FX5, slice FX5c (docs/inventory/drafts/fx5c-geometry-loss-salary.md, rows FX5c-1 .. FX5c-15, behaviour C-1 ..
// C-14): a parcel PATCH of geometry refused 422 `3.4.5-amount` shows the owner's Q656 a text on the named size field
// (bx1-c:79); the loss dialog keeps one retry key per record kind (openapi :8933, :9054) and the mock answers a loss sent
// with another record's key 409 DUPLICATE; the employee delete refuses 403 `3.10.5-pending-salary` for a role without
// the salary cell while months are owed (bx1-c:84), with the owner's Q657 a text there and on the edit / status dates.
import { screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { wizardErrorOf } from '@/features/land/wizardErrors';
import { db } from '@/mocks/db';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
type User = ReturnType<typeof renderApp>['user'];

type Json = { data?: Record<string, unknown>; error?: Record<string, unknown> };
/** The mock backend called straight. */
async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as Json;
  return { status: response.status, data: json.data ?? {}, error: json.error ?? {} };
}

/** Every request of this method whose path matches, with its JSON body, from now to the end of the test. */
function sent(method: string, path: RegExp) {
  const seen: { body: Record<string, unknown> | null }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry: { body: Record<string, unknown> | null } = { body: null };
    seen.push(entry);
    void request
      .clone()
      .text()
      .then((text) => {
        entry.body = text ? (JSON.parse(text) as Record<string, unknown>) : null;
      });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const amountRefusal = (field?: string) =>
  new ApiError({
    status: 422,
    code: 'VALIDATION',
    message: 'Contract yearly amount would pass what the register can hold',
    rule: '3.4.5-amount',
    ...(field ? { details: { field } } : {}),
  });

describe('FX5c geometry 422 3.4.5-amount (FX5c-1 .. FX5c-8, C-1 .. C-5)', () => {
  test.each([
    ['rowSpacingCm', { kind: 'field', step: 0, field: 'rowSpacing' }],
    ['treeSpacingCm', { kind: 'field', step: 0, field: 'treeSpacing' }],
    ['sectionGapCm', { kind: 'field', step: 2, field: 'sectionGap' }],
    ['rowGroups', { kind: 'step', step: 1 }],
    ['sectionLengthsCm', { kind: 'step', step: 2 }],
  ] as const)(
    'C-1 .. C-3 on `%s` → the Q656 text on that size field, its own step',
    (wire, target) => {
      expect(wizardErrorOf(amountRefusal(wire))).toEqual({
        ...target,
        messageKey: 'land.errors.geometryAmount',
      });
    },
  );

  test('C-4, C-5 on the fee → the lease text (unchanged); no field → the generic toast', () => {
    expect(wizardErrorOf(amountRefusal('leaseFee'))).toEqual({
      kind: 'field',
      step: 0,
      field: 'leaseFee',
      messageKey: 'land.errors.leaseAmount',
    });
    expect(wizardErrorOf(amountRefusal())).toEqual({ kind: 'other' });
  });

  test('FX5c mock: a geometry PATCH past the safe yearly sum is 422 3.4.5-amount on the first geometry field sent', async () => {
    const parcel = () => db.parcels.find((item) => item.id === 'f1k2')!;
    const before = parcel().rowSpacingCm;
    const patch = (body: object) =>
      send(SAHIB, 'PATCH', '/parcels/f1k2', {
        farmId: 'f1',
        updatedAt: parcel().updatedAt,
        ...body,
      });
    const spacing = await patch({ rowSpacingCm: 100_000_000_000_000 });
    expect([spacing.status, spacing.error.rule, spacing.error.details]).toEqual([
      422,
      '3.4.5-amount',
      { field: 'rowSpacingCm' },
    ]);
    const groups = parcel().rowGroups.map((group) => ({
      rowCount: group.rowCount,
      lengthCm: group.lengthCm,
    }));
    const both = await patch({ rowGroups: groups, rowSpacingCm: 100_000_000_000_000 });
    expect(both.error.details).toEqual({ field: 'rowGroups' });
    expect(parcel().rowSpacingCm).toBe(before);
    // A size within the sum saves.
    expect((await patch({ rowSpacingCm: before + 10 })).status).toBe(200);
  });

  test('C-2 live: the edit wizard raises «Cərgə arası» past the sum: the rows step shows the Q656 text, nothing saved', async () => {
    const before = db.parcels.find((item) => item.id === 'f1k2')!.rowSpacingCm;
    // Every size the form takes keeps the mock's sum in range, so the refusal is served.
    server.use(
      http.patch(`${env.apiBaseUrl}/v1/parcels/f1k2`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'amount',
              rule: '3.4.5-amount',
              details: { field: 'rowSpacingCm' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(ROUTES.parcel('f1k2'));
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    const spacing = within(drawer).getByLabelText(t('land.wizard.rowSpacing'), { exact: false });
    await user.clear(spacing);
    await user.type(spacing, '90');
    const primary = async (key: ParseKeys) => {
      const button = within(drawer).getByRole('button', { name: t(key) });
      await waitFor(() => expect(button).toBeEnabled());
      await new Promise((resolve) => setTimeout(resolve, 450));
      await user.click(button);
    };
    await primary('land.wizard.next');
    await primary('land.wizard.next');
    await primary('land.wizard.next');
    await primary('common.actions.save');
    expect(
      await within(drawer).findByText(t('land.errors.geometryAmount', BASE_TERMS)),
    ).toBeInTheDocument();
    expect(db.parcels.find((item) => item.id === 'f1k2')!.rowSpacingCm).toBe(before);
  });
});

const l = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.lossDialog.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;

/** Quba › 1-ci kvartal › Fuji (e2, rows 60-75), «İtki / köçür». */
async function openLoss() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await rendered.user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await rendered.user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: l('title') });
  await waitFor(() => expect(within(dialog).getByLabelText(l('reason'))).toBeEnabled());
  return { ...rendered, panel, dialog };
}
const qtyInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(new RegExp(`^${l('qty')}|^${l('qtyMove')}`));
async function typeIn(user: User, input: HTMLElement, value: string) {
  await user.clear(input);
  if (value) await user.type(input, value);
}
async function click(user: User, dialog: HTMLElement, name: string) {
  const button = within(dialog).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
}
const lossBody = (patch: object) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  qty: 5,
  lossReasonId: 'lr-f1-dried_out',
  lossDate: '2026-08-01',
  ...patch,
});

describe('FX5c loss retry keys (FX5c-9 .. FX5c-12, C-6 .. C-11)', () => {
  test('C-6 a lost loss answer, the loss again: the same key, one loss', async () => {
    const losses = sent('POST', /\/plantings\/e2\/losses$/);
    server.use(http.post(`${v1}/plantings/:id/losses`, () => HttpResponse.error(), { once: true }));
    const { user, dialog } = await openLoss();
    await typeIn(user, qtyInput(dialog), '5');
    await click(user, dialog, l('submit'));
    await waitFor(() => expect(losses[0]?.body).not.toBeNull());
    expect(await screen.findByText(t('common.errors.network'))).toBeInTheDocument();
    // The same kind again: the same key (one loss, openapi :8933).
    await click(user, dialog, l('submit'));
    await waitFor(() => expect(losses[1]?.body).not.toBeNull());
    expect(losses[1]!.body!.clientUuid).toBe(losses[0]!.body!.clientUuid);
    expect(await screen.findByText(l('done'))).toBeInTheDocument();
  });

  test('C-7 a loss whose answer was lost, then the move from the same dialog: two keys', async () => {
    const losses = sent('POST', /\/plantings\/e2\/losses$/);
    const moves = sent('POST', /\/plantings\/e2\/moves$/);
    server.use(http.post(`${v1}/plantings/:id/losses`, () => HttpResponse.error(), { once: true }));
    const { user, dialog } = await openLoss();
    await typeIn(user, qtyInput(dialog), '5');
    await click(user, dialog, l('submit'));
    expect(await screen.findByText(t('common.errors.network'))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: l('modeMove') }));
    await typeIn(user, qtyInput(dialog), '10');
    await user.selectOptions(
      within(dialog).getByLabelText(l('target'), { exact: false }),
      'Alma · 2-ci kvartal',
    );
    await typeIn(user, within(dialog).getByLabelText(l('targetRows'), { exact: false }), '3-4');
    await click(user, dialog, l('submitMove'));
    expect(await screen.findByText(l('doneMove', { count: 10 }))).toBeInTheDocument();
    await waitFor(() => expect(moves[0]?.body).not.toBeNull());
    expect(losses[0]!.body!.clientUuid).not.toBe(moves[0]!.body!.clientUuid);
  });

  test('C-12 / FX5c-12 a 409 DUPLICATE on the loss: the generic text, the dialog stays', async () => {
    server.use(
      http.post(
        `${v1}/plantings/:id/losses`,
        () =>
          HttpResponse.json(
            {
              error: {
                code: 'DUPLICATE',
                message: 'clientUuid used',
                details: { field: 'clientUuid' },
              },
            },
            { status: 409 },
          ),
        { once: true },
      ),
    );
    const { user, dialog } = await openLoss();
    await typeIn(user, qtyInput(dialog), '5');
    await click(user, dialog, l('submit'));
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: l('title') })).toBe(dialog);
  });

  test('C-11 mock: a loss with a move’s key, another planting’s loss key or a deleted loss’s key is 409; its own key returns it', async () => {
    const moveKey = crypto.randomUUID();
    const moved = await send(SAHIB, 'POST', '/plantings/e2/moves', {
      clientUuid: moveKey,
      farmId: 'f1',
      qty: 10,
      moveDate: todayIso(),
      targetParcelId: 'f1k2',
      targetFromRow: 3,
      targetToRow: 4,
    });
    expect(moved.status).toBe(201);
    const duplicate = (answer: Awaited<ReturnType<typeof send>>) =>
      expect([answer.status, answer.error.code, answer.error.details]).toEqual([
        409,
        'DUPLICATE',
        { field: 'clientUuid' },
      ]);
    duplicate(await send(SAHIB, 'POST', '/plantings/e2/losses', lossBody({ clientUuid: moveKey })));

    const other = db.plantings.find((item) => item.parcelId === 'f1k1' && item.id !== 'e2')!;
    const key = crypto.randomUUID();
    const first = await send(
      SAHIB,
      'POST',
      `/plantings/${other.id}/losses`,
      lossBody({ clientUuid: key, qty: 1 }),
    );
    expect(first.status).toBe(201);
    duplicate(await send(SAHIB, 'POST', '/plantings/e2/losses', lossBody({ clientUuid: key })));
    const again = await send(
      SAHIB,
      'POST',
      `/plantings/${other.id}/losses`,
      lossBody({ clientUuid: key, qty: 1 }),
    );
    expect([again.status, again.data.id]).toEqual([201, first.data.id]);

    db.losses = db.losses.filter((loss) => loss.id !== first.data.id);
    duplicate(
      await send(
        SAHIB,
        'POST',
        `/plantings/${other.id}/losses`,
        lossBody({ clientUuid: key, qty: 1 }),
      ),
    );
  });
});

const PENDING =
  'Bu işçinin ödənilməmiş maaş ayı var — bu dəyişikliyi yalnız maaşı görən rol (Sahib, Mühasib) edə bilər.';
const person = (id: string) => EMPLOYEES.find((item) => item.id === id);

async function rowOf(role: string) {
  const { data } = await send(SAHIB, 'GET', '/roles?farmId=f1');
  return (data as unknown as { role: string; updatedAt: string }[]).find(
    (row) => row.role === role,
  )!;
}
/** The Sahib switches a toggle in the role editor (RE2 API). */
async function setToggle(role: string, toggle: string, on: boolean) {
  const [module, key] = toggle.split('.');
  const row = await rowOf(role);
  const result = await send(SAHIB, 'PUT', `/roles/${role}/modules/${module}/toggles/${key}`, {
    farmId: 'f1',
    on,
    updatedAt: row.updatedAt,
  });
  expect(result.status).toBe(200);
}
const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell')
    .map((cell) => cell.textContent.trim());
const staffRow = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => cellsOf(tr)[0] === name)!;
async function openStaff(email: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('staff'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(within(table).getAllByRole('row').length).toBeGreaterThan(1));
  return { ...rendered, table };
}

describe('FX5c employee delete 403 3.10.5-pending-salary (FX5c-13 .. FX5c-15, C-12 .. C-14)', () => {
  test('C-12 mock: the Mühasib without «Maaşı dəyişə bilər» deletes a monthly employee owed a month: 403, the row stays', async () => {
    await setToggle('ACCOUNTANT', 'registry.SET_SALARY', false);
    const refused = await send(MUHASIB, 'DELETE', '/employees/emp-f1-1?farmId=f1');
    expect([refused.status, refused.error.code, refused.error.rule]).toEqual([
      403,
      'FORBIDDEN_SCOPE',
      '3.10.5-pending-salary',
    ]);
    expect(refused.error.details).toBeUndefined();
    expect(person('emp-f1-1')).toBeTruthy();
    expect(db.deleted.has('emp-f1-1')).toBe(false);
  });

  test('C-13 mock: the Sahib deleting the same employee is not refused for the salary (the balance rule decides)', async () => {
    const answer = await send(SAHIB, 'DELETE', '/employees/emp-f1-1?farmId=f1');
    expect(answer.error.rule).not.toBe('3.10.5-pending-salary');
  });

  test('C-14 mock: the same role deletes an employee with no owed month (daily pay)', async () => {
    await setToggle('ACCOUNTANT', 'registry.SET_SALARY', false);
    const answer = await send(MUHASIB, 'DELETE', '/employees/emp-f1-4?farmId=f1');
    expect(answer.error.rule).not.toBe('3.10.5-pending-salary');
  });

  test('C-12 live: the refusal toasts the Q657 text, the row stays', async () => {
    await setToggle('ACCOUNTANT', 'registry.SET_SALARY', false);
    const { table, user } = await openStaff(MUHASIB);
    await user.click(
      within(staffRow(table, 'Elşən Quliyev')).getByRole('button', { name: 'Elşən Quliyev' }),
    );
    const detail = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    await user.click(within(detail).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
    const confirm = within(dialog).getByRole('button', { name: 'Sil' });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    expect(await screen.findByText(PENDING)).toBeInTheDocument();
    expect(db.deleted.has('emp-f1-1')).toBe(false);
  });

  test('Q657 a: the Menecer’s past leave day shows the same text under the date field', async () => {
    const { table, user } = await openStaff(MENECER);
    await user.click(within(staffRow(table, 'Rauf Hüseynov')).getByRole('switch'));
    const dialog = await screen.findByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
    await user.type(within(dialog).getByLabelText(/^İşdən çıxma tarixi/), '2026-10-20');
    await user.click(within(dialog).getByRole('button', { name: 'Deaktiv et' }));
    expect(await within(dialog).findByText(PENDING)).toBeTruthy();
  });
});
