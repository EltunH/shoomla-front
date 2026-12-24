// Group BW8f, sub-slice BW8f3 (docs/inventory/drafts/bw8f-plantings.md «BW8f3», rows F3-1 .. F3-18): tree losses, moves,
// replant, «yeri doldurulub» and the loss void move to the backend contract (api/openapi.json at 82533ed:
// `CreatePlantingLossRequestDTO`, `MoveTreesRequestDTO`, `ReplantLossRequestDTO`, `PlantingLossResponseDTO`,
// `PlantingMoveResponseDTO`, `DELETE /v1/plantings/{id}/losses/{lossId}?farmId` 200 with the loss). A picked reason is sent
// by its id, a typed one by its text (one of the two, `saveReason` gone); every write of an open dialog carries one
// `clientUuid`; refusals are read by rule (`3.5.5-loss-qty` `liveCount` / `room`, `3.5.5-loss-date`, `3.5.5-loss-rows`,
// `3.10.5-fk`, `3.5.5-move`, `3.5.5-replant` `free` / `lossQty`, `3.5.5-replant-date`, `3.5.5-loss-filled`); the row-trees
// and replant-check reads stay called (BR-39 / AN-295) and their 404 leaves «—» with the form usable (BR-08);
// the void keeps its reason in the DELETE body (owner Q531 a, BR-42). A system reason is named by its row (D-f1).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { formatDate } from '@/shared/lib/format';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const l = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.lossDialog.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const r = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.replantDialog.${key}` as never, options as never) as unknown as string;
const v = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.lossVoid.${key}` as never, options as never) as unknown as string;
type User = ReturnType<typeof renderApp>['user'];

const LOSS_KEYS = [
  'createdAt',
  'filledByPlantingId',
  'filledOn',
  'fromRow',
  'id',
  'lossDate',
  'lossReasonId',
  'movedToPlantingId',
  'plantingId',
  'qty',
  'reason',
  'toRow',
  'updatedAt',
] satisfies (keyof ApiSchemas['PlantingLossResponseDTO'])[];

type Sent = { url: URL; body: Record<string, unknown> | null };
/** Every request of this method whose path matches, with its JSON body, from now to the end of the test. */
function sent(method: string, path: RegExp) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    const entry: Sent = { url, body: null };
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
const keysOf = (body: object | null | undefined) => Object.keys(body ?? {}).toSorted();
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/** The mock backend called straight, as the Sahib. */
async function send(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${issueSession('u-owner').accessToken}`);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${v1}${path}`, { ...init, headers });
  const text = await response.text();
  type Json = Record<string, Record<string, unknown>>;
  const json = (text ? JSON.parse(text) : {}) as { data?: Json; error?: Json };
  return { status: response.status, data: json.data ?? {}, error: json.error ?? {} };
}
const post = (path: string, body: object) =>
  send(path, { method: 'POST', body: JSON.stringify(body) });
const lossBody = (patch: object) => ({
  clientUuid: crypto.randomUUID(),
  farmId: 'f1',
  qty: 5,
  lossReasonId: 'lr-f1-dried_out',
  lossDate: '2026-08-01',
  ...patch,
});
const refusal = (status: number, code: string, rule: string, details?: object) =>
  HttpResponse.json(
    { error: { code, message: rule, rule, ...(details ? { details } : {}) } },
    { status },
  );
/** The next answer of this write is the given refusal (once). */
const refuseOnce = (method: 'post' | 'delete', path: string, response: () => Response) =>
  server.use(http[method](`${v1}${path}`, response, { once: true }));

const fold = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

/** Quba › 1-ci kvartal › Fuji (e2, rows 60-75), «İtki / köçür». */
async function openLoss() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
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
const rowsInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(new RegExp(`^${l('rowSpan')}|^${l('rowSpanMove')}`));
const dateInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(new RegExp(`^${l('date')}`));
const lossSubmit = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: l('submit') });
async function typeIn(user: User, input: HTMLElement, value: string) {
  await user.clear(input);
  if (value) await user.type(input, value);
}
async function saveLoss(user: User, dialog: HTMLElement) {
  await waitFor(() => expect(lossSubmit(dialog)).toBeEnabled());
  await user.click(lossSubmit(dialog));
}
async function typeReason(user: User, dialog: HTMLElement, text: string) {
  await user.selectOptions(within(dialog).getByLabelText(l('reason')), l('otherReason'));
  await user.type(within(dialog).getByLabelText(l('otherReason')), text);
}
const userReason = (id: string, name: string, active: boolean) => ({
  id,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  farmId: 'f1',
  systemKey: null,
  name,
  active,
});

/** The f1k1 «Tarixçə»: Fuji's open loss 150 @ 60-62 (free places 140) and Rozblov's 20 @ 10 (rows full). */
async function openHistory() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  const replants = () =>
    within(panel).queryAllByRole('button', { name: t('plantings.history.replant') });
  await waitFor(() => expect(replants()).toHaveLength(2));
  return { ...rendered, panel, replants };
}
async function openReplant(index: number, variety: string) {
  const opened = await openHistory();
  await opened.user.click(opened.replants()[index]!);
  const dialog = await screen.findByRole('dialog', { name: r('title', { variety }) });
  return { ...opened, dialog };
}
const replantQty = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(r('qty'), { exact: false });
const replantDate = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(r('date'), { exact: false });
const replantSave = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: r('submit') });
async function openVoid() {
  const opened = await openHistory();
  await opened.user.click(within(opened.panel).getAllByRole('button', { name: v('trash') })[0]!);
  const dialog = await screen.findByRole('dialog', { name: v('title') });
  return { ...opened, dialog };
}

describe('F3-1 .. F3-11 the loss', () => {
  test('F3-1 a picked system reason: body exactly {clientUuid, farmId, qty, lossReasonId, lossDate}', async () => {
    const posts = sent('POST', /\/plantings\/e2\/losses$/);
    const { user, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await saveLoss(user, dialog);
    expect(await screen.findByText(l('done'))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'lossDate',
      'lossReasonId',
      'qty',
    ]);
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      qty: 5,
      lossReasonId: 'lr-f1-dried_out',
      lossDate: today(),
    });
  });

  test('F3-2 a typed reason: {clientUuid, farmId, qty, reason, lossDate}; it joins the catalogue and the picker offers it', async () => {
    const posts = sent('POST', /\/plantings\/e2\/losses$/);
    const { user, panel, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await typeReason(user, dialog, 'Su basması');
    await saveLoss(user, dialog);
    expect(await screen.findByText(l('done'))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'lossDate', 'qty', 'reason']);
    expect(posts[0]!.body).toMatchObject({ reason: 'Su basması' });
    expect(
      db.lossReasons.filter((row) => row.farmId === 'f1' && row.name === 'Su basması'),
    ).toHaveLength(1);
    await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
    const again = await screen.findByRole('dialog', { name: l('title') });
    await waitFor(() =>
      expect(
        [...within(again).getByLabelText<HTMLSelectElement>(l('reason')).options].map(
          (option) => option.text,
        ),
      ).toContain('Su basması'),
    );
  });

  test('F3-3 a typed reason «Su»: «ən azı 3», no request', async () => {
    const posts = sent('POST', /\/losses$/);
    const { user, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await typeReason(user, dialog, 'Su');
    expect(within(dialog).getByText(t('validation.reasonTooShort'))).toBeInTheDocument();
    expect(lossSubmit(dialog)).toBeDisabled();
    expect(posts).toHaveLength(0);
  });

  test('F3-4 a typed reason equal to a switched-off one: 422 3.10.5-fk → the field error under the reason', async () => {
    db.lossReasons = [...db.lossReasons, userReason('lr-f1-flood', 'Su basması', false)];
    const { user, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await typeReason(user, dialog, 'Su basması');
    await saveLoss(user, dialog);
    expect(await within(dialog).findByText(l('reasonOff'))).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: l('title') })).toBeInTheDocument();
    const direct = await post('/plantings/e2/losses', lossBody({ lossReasonId: 'lr-f1-flood' }));
    expect(direct.status).toBe(422);
    expect(direct.error).toMatchObject({ rule: '3.10.5-fk' });
  });

  test('F3-5 the answer is 201 PlantingLossResponseDTO; the card badge and the toast follow', async () => {
    const answer = await post('/plantings/e2/losses', lossBody({}));
    expect(answer.status).toBe(201);
    expect(keysOf(answer.data)).toEqual(LOSS_KEYS.toSorted());
    expect(answer.data).toMatchObject({
      plantingId: 'e2',
      qty: 5,
      lossReasonId: 'lr-f1-dried_out',
    });
    const { user, panel, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '10');
    await saveLoss(user, dialog);
    expect(await screen.findByText(l('done'))).toBeInTheDocument();
    expect(
      await within(panel).findByText(t('plantings.card.treesBadge', { count: 165 })),
    ).toBeInTheDocument();
  });

  test('F3-6 a lost answer: the retry sends the same clientUuid (one loss); a reopened dialog a new one; the mock answers a retry with the first loss', async () => {
    const posts = sent('POST', /\/plantings\/e2\/losses$/);
    const before = db.losses.length;
    server.use(http.post(`${v1}/plantings/:id/losses`, () => HttpResponse.error(), { once: true }));
    const { user, panel, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await saveLoss(user, dialog);
    await waitFor(() => expect(posts).toHaveLength(1));
    await saveLoss(user, dialog);
    expect(await screen.findByText(l('done'))).toBeInTheDocument();
    await waitFor(() => expect(posts[1]?.body).not.toBeNull());
    expect(posts[1]!.body!.clientUuid).toBe(posts[0]!.body!.clientUuid);
    expect(db.losses).toHaveLength(before + 1);

    await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
    const again = await screen.findByRole('dialog', { name: l('title') });
    await waitFor(() => expect(within(again).getByLabelText(l('reason'))).toBeEnabled());
    await user.type(qtyInput(again), '2');
    await saveLoss(user, again);
    await waitFor(() => expect(posts[2]?.body).not.toBeNull());
    expect(posts[2]!.body!.clientUuid).not.toBe(posts[0]!.body!.clientUuid);

    const body = lossBody({});
    const first = await post('/plantings/e2/losses', body);
    const retry = await post('/plantings/e2/losses', body);
    expect(retry.data.id).toBe(first.data.id);
    expect(db.losses.filter((loss) => loss.id === (first.data.id as unknown))).toHaveLength(1);
  });

  test('F3-7 rows «60-68»: GET row-trees ?farmId&fromRow&toRow still sent (BR-39); the live count shows', async () => {
    const reads = sent('GET', /\/plantings\/e2\/row-trees$/);
    const { user, dialog } = await openLoss();
    await user.type(rowsInput(dialog), '60-68');
    expect(
      await within(dialog).findByText(/^Cərgə 60–68: bu əkmə qeydində hazırda ~\d/),
    ).toBeInTheDocument();
    expect(queryOf(reads.at(-1)!.url)).toEqual({ farmId: 'f1', fromRow: '60', toRow: '68' });
  });

  test('F3-8 a failed row-trees shows its error and holds the save; 422 3.5.5-loss-qty room → the qty error names the room', async () => {
    server.use(
      http.get(`${v1}/plantings/:id/row-trees`, () => refusal(404, 'NOT_FOUND', 'gone'), {
        once: true,
      }),
    );
    refuseOnce('post', '/plantings/:id/losses', () =>
      refusal(422, 'VALIDATION', '3.5.5-loss-qty', { room: 40 }),
    );
    const { user, dialog } = await openLoss();
    fireEvent.change(rowsInput(dialog), { target: { value: '60-68' } });
    await user.type(qtyInput(dialog), '50');
    const retry = await within(dialog).findByRole('button', { name: t('common.actions.retry') });
    expect(lossSubmit(dialog)).toBeDisabled();
    await user.click(retry);
    await saveLoss(user, dialog);
    expect(await within(dialog).findByText(l('qtyRangeRows', { live: '40' }))).toBeInTheDocument();
  });

  test('B2 F-8 a typed reason over 200 characters says so and holds the save', async () => {
    const { user, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await typeReason(user, dialog, 'abc');
    await waitFor(() => expect(lossSubmit(dialog)).toBeEnabled());
    fireEvent.change(within(dialog).getByLabelText(l('otherReason')), {
      target: { value: 'a'.repeat(201) },
    });
    expect(await within(dialog).findByText(t('validation.textTooLong'))).toBeInTheDocument();
    expect(lossSubmit(dialog)).toBeDisabled();
  });

  test('F3-9 qty above the live trees: the mock answers 3.5.5-loss-qty liveCount; the dialog shows the qty error by rule', async () => {
    const direct = await post('/plantings/e2/losses', lossBody({ qty: 1_000_000 }));
    expect(direct.status).toBe(422);
    expect(direct.error).toMatchObject({ rule: '3.5.5-loss-qty' });
    expect(Object.keys(direct.error.details ?? {})).toEqual(['liveCount']);
    // One more than row 60 holds, within the planting's live trees: the rows' room is named.
    const room = await send('/plantings/e2/row-trees?farmId=f1&fromRow=60&toRow=60');
    const rows = await post(
      '/plantings/e2/losses',
      lossBody({ qty: Number(room.data.liveTrees) + 1, fromRow: 60, toRow: 60 }),
    );
    expect(rows.error).toMatchObject({ rule: '3.5.5-loss-qty' });
    expect(Object.keys(rows.error.details ?? {})).toEqual(['room']);

    refuseOnce('post', '/plantings/:id/losses', () =>
      refusal(422, 'VALIDATION', '3.5.5-loss-qty', { liveCount: 3 }),
    );
    const { user, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    await saveLoss(user, dialog);
    expect(await within(dialog).findByText(l('qtyRange'))).toBeInTheDocument();
  });

  test('F3-10 a date before the plant date: 422 3.5.5-loss-date (no field) → the date field error', async () => {
    const direct = await post('/plantings/e2/losses', lossBody({ lossDate: '2000-01-01' }));
    expect(direct.status).toBe(422);
    expect(direct.error).toMatchObject({ rule: '3.5.5-loss-date' });
    const { user, dialog } = await openLoss();
    await user.type(qtyInput(dialog), '5');
    fireEvent.change(dateInput(dialog), { target: { value: '2000-01-01' } });
    await saveLoss(user, dialog);
    expect(await within(dialog).findByText(l('dateBeforePlant'))).toBeInTheDocument();
  });

  test('F3-11 rows not the planting’s, or one end only: 422 3.5.5-loss-rows → the rows field error', async () => {
    const half = await post('/plantings/e2/losses', lossBody({ fromRow: 60 }));
    expect(half.status).toBe(422);
    expect(half.error).toMatchObject({ rule: '3.5.5-loss-rows' });
    const outside = await post('/plantings/e2/losses', lossBody({ fromRow: 1, toRow: 2 }));
    expect(outside.error).toMatchObject({ rule: '3.5.5-loss-rows' });

    refuseOnce('post', '/plantings/:id/losses', () =>
      refusal(422, 'VALIDATION', '3.5.5-loss-rows', { rows: [{ fromRow: 63, toRow: 63 }] }),
    );
    const { user, dialog } = await openLoss();
    await user.type(rowsInput(dialog), '63');
    await user.type(qtyInput(dialog), '1');
    await saveLoss(user, dialog);
    expect(await within(dialog).findByText(l('rowOutside', { rows: '60–75' }))).toBeInTheDocument();
  });

  test('F3-1 the reason picker’s value is the row id, in English too (D-f1)', async () => {
    const { dialog } = await openLoss();
    const select = within(dialog).getByLabelText<HTMLSelectElement>(l('reason'));
    expect(select.options[0]?.value).toBe('lr-f1-dried_out');
    await i18n.changeLanguage('en');
    try {
      await waitFor(() => expect(select.options[0]?.text).toBe('Dried out'));
      expect(select.options[0]?.value).toBe('lr-f1-dried_out');
    } finally {
      await i18n.changeLanguage('az');
    }
  });
});

describe('F3-12, F3-13 the move', () => {
  async function openMove() {
    const opened = await openLoss();
    const { user, dialog } = opened;
    await user.click(within(dialog).getByRole('button', { name: l('modeMove') }));
    await user.type(qtyInput(dialog), '20');
    await user.type(rowsInput(dialog), '60-68');
    return opened;
  }
  async function target(user: User, dialog: HTMLElement, label: string, rows: string) {
    await user.selectOptions(
      within(dialog).getByLabelText(new RegExp(`^${l('target')}`)),
      l('targetOption', { product: 'Alma', label }),
    );
    await typeIn(user, within(dialog).getByLabelText(new RegExp(`^${l('targetRows')}`)), rows);
  }
  const moveSubmit = (dialog: HTMLElement) =>
    within(dialog).getByRole('button', { name: l('submitMove') });

  test('F3-12 move 20 trees rows 60-68 → 2-ci kvartal rows 1-2: the MoveTreesRequestDTO keys; 201 {loss, planting}', async () => {
    const posts = sent('POST', /\/plantings\/e2\/moves$/);
    const { user, dialog } = await openMove();
    await target(user, dialog, '2-ci kvartal', '1-2');
    await waitFor(() => expect(moveSubmit(dialog)).toBeEnabled());
    await user.click(moveSubmit(dialog));
    expect(await screen.findByText(l('doneMove', { count: '20' }))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'fromRow',
      'moveDate',
      'qty',
      'targetFromRow',
      'targetParcelId',
      'targetToRow',
      'toRow',
    ]);
    expect(posts[0]!.body).toMatchObject({
      qty: 20,
      fromRow: 60,
      toRow: 68,
      targetParcelId: 'f1k2',
      targetFromRow: 1,
      targetToRow: 2,
    });
    const direct = await post('/plantings/e2/moves', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      qty: 5,
      moveDate: '2026-08-01',
      targetParcelId: 'f1k2',
      targetFromRow: 3,
      targetToRow: 3,
    });
    expect(direct.status).toBe(201);
    expect(keysOf(direct.data)).toEqual(['loss', 'planting']);
    expect(keysOf(direct.data.loss)).toEqual(LOSS_KEYS.toSorted());
    expect(direct.data.loss).toMatchObject({ plantingId: 'e2', qty: 5 });
    expect(direct.data.planting).toMatchObject({ parcelId: 'f1k2', varietyId: 'var-f1-fuji' });
  });

  test('B2 F-7 only kvartals of the sort’s product are offered; a refused target and a date before the filled loss are named on their fields', async () => {
    const { user, dialog } = await openMove();
    const select = within(dialog).getByLabelText<HTMLSelectElement>(new RegExp(`^${l('target')}`));
    const names = [...select.options].slice(1).map((option) => option.text);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toMatch(/^Alma · /);
    await target(user, dialog, '2-ci kvartal', '1-2');
    await waitFor(() => expect(moveSubmit(dialog)).toBeEnabled());
    refuseOnce('post', '/plantings/:id/moves', () =>
      refusal(422, 'VALIDATION', '3.5.5-move', { field: 'targetParcelId' }),
    );
    await user.click(moveSubmit(dialog));
    expect(await within(dialog).findByText(l('targetOff'))).toBeInTheDocument();
    refuseOnce('post', '/plantings/:id/moves', () =>
      refusal(422, 'VALIDATION', '3.5.5-replant-date', {
        field: 'moveDate',
        lossDate: '2026-07-22',
      }),
    );
    await user.click(moveSubmit(dialog));
    expect(
      await within(dialog).findByText(l('moveBeforeLoss', { date: '22.07.2026' })),
    ).toBeInTheDocument();
  });

  test('F3-13 onto rows where Fuji stands with no open place: 409 3.5.5-move → toast; target rows past the parcel: 422 3.5.5-move → the target rows error', async () => {
    const { user, dialog } = await openMove();
    await target(user, dialog, '3-cü kvartal', '30-31');
    await waitFor(() => expect(moveSubmit(dialog)).toBeEnabled());
    await user.click(moveSubmit(dialog));
    expect(await screen.findByText(l('moveSame'))).toBeInTheDocument();

    refuseOnce('post', '/plantings/:id/moves', () =>
      refusal(422, 'VALIDATION', '3.5.5-move', { field: 'targetToRow', rowCount: 44 }),
    );
    await user.click(moveSubmit(dialog));
    expect(await within(dialog).findByText(l('targetRowsBad'))).toBeInTheDocument();

    const past = await post('/plantings/e2/moves', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      qty: 5,
      moveDate: '2026-08-01',
      targetParcelId: 'f1k2',
      targetFromRow: 1,
      targetToRow: 99,
    });
    expect(past.status).toBe(422);
    expect(past.error).toMatchObject({ rule: '3.5.5-move', details: { field: 'targetToRow' } });
  });
});

describe('F3-14 .. F3-16 replant and «yeri doldurulub»', () => {
  test('F3-14 replant: replant-check still read (AN-295); body exactly {clientUuid, farmId, qty, plantDate}; 201 planting', async () => {
    const checks = sent('GET', /\/losses\/ls-e2-1\/replant-check$/);
    const posts = sent('POST', /\/losses\/ls-e2-1\/replant$/);
    const { user, dialog } = await openReplant(0, 'Fuji');
    expect(await within(dialog).findByText(r('maxFree', { max: '140' }))).toBeInTheDocument();
    expect(queryOf(checks[0]!.url)).toEqual({ farmId: 'f1' });
    await user.click(replantSave(dialog));
    expect(await screen.findByText(r('done'))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'plantDate', 'qty']);
    expect(posts[0]!.body).toMatchObject({ farmId: 'f1', qty: 140, plantDate: today() });
  });

  test('F3-15 a failed replant-check shows its error with a retry; 422 3.5.5-replant free / lossQty → the qty error names the maximum', async () => {
    server.use(
      http.get(
        `${v1}/plantings/:id/losses/:lossId/replant-check`,
        () => refusal(404, 'NOT_FOUND', 'gone'),
        { once: true },
      ),
    );
    const { user, dialog } = await openReplant(0, 'Fuji');
    const retry = await within(dialog).findByRole('button', { name: t('common.actions.retry') });
    expect(replantSave(dialog)).toBeDisabled();
    await user.click(retry);
    await within(dialog).findByText(r('maxFree', { max: '140' }));

    refuseOnce('post', '/plantings/:id/losses/:lossId/replant', () =>
      refusal(422, 'VALIDATION', '3.5.5-replant', { free: 30 }),
    );
    await user.click(replantSave(dialog));
    expect(await within(dialog).findByText(r('qtyOverFree', { max: '30' }))).toBeInTheDocument();

    refuseOnce('post', '/plantings/:id/losses/:lossId/replant', () =>
      refusal(422, 'VALIDATION', '3.5.5-replant', { lossQty: 150 }),
    );
    fireEvent.change(replantQty(dialog), { target: { value: '135' } });
    // Past the dialog's 400 ms double-click window.
    await new Promise((resolve) => setTimeout(resolve, 450));
    await user.click(replantSave(dialog));
    expect(await within(dialog).findByText(r('qtyOverLoss', { max: '150' }))).toBeInTheDocument();
  });

  test('F3-15 422 3.5.5-replant-date → the date error; 422 3.5.5-replant free 0 → the blocked card with the mark', async () => {
    const { user, dialog } = await openReplant(0, 'Fuji');
    await within(dialog).findByText(r('maxFree', { max: '140' }));
    refuseOnce('post', '/plantings/:id/losses/:lossId/replant', () =>
      refusal(422, 'VALIDATION', '3.5.5-replant-date', { lossDate: '2026-07-22', today: today() }),
    );
    await user.click(replantSave(dialog));
    expect(
      await within(dialog).findByText(
        r('dateRange', { lossDate: formatDate('2026-07-22'), today: formatDate(today()) }),
      ),
    ).toBeInTheDocument();
    fireEvent.change(replantDate(dialog), { target: { value: '2026-07-23' } });
    expect(
      within(dialog).queryByText(
        r('dateRange', { lossDate: formatDate('2026-07-22'), today: formatDate(today()) }),
      ),
    ).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 450));

    refuseOnce('post', '/plantings/:id/losses/:lossId/replant', () =>
      refusal(422, 'VALIDATION', '3.5.5-replant', { free: 0 }),
    );
    await user.click(replantSave(dialog));
    expect(await within(dialog).findByText(r('blocked'))).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: r('fill') })).toBeEnabled();
  });

  test('F3-15 the mock answers by rule: 3.5.5-replant free / lossQty, 3.5.5-replant-date, the same clientUuid returns the planting', async () => {
    const body = { clientUuid: crypto.randomUUID(), farmId: 'f1', qty: 5, plantDate: today() };
    const overFree = await post('/plantings/e2/losses/ls-e2-1/replant', { ...body, qty: 145 });
    expect(overFree.status).toBe(422);
    expect(overFree.error).toMatchObject({ rule: '3.5.5-replant', details: { free: 140 } });
    const overLoss = await post('/plantings/e2/losses/ls-e2-1/replant', { ...body, qty: 151 });
    expect(overLoss.error).toMatchObject({ rule: '3.5.5-replant', details: { lossQty: 150 } });
    const early = await post('/plantings/e2/losses/ls-e2-1/replant', {
      ...body,
      plantDate: '2026-07-01',
    });
    expect(early.error).toMatchObject({ rule: '3.5.5-replant-date' });
    const full = await post('/plantings/e3/losses/ls-e3-1/replant', { ...body, qty: 1 });
    expect(full.error).toMatchObject({ rule: '3.5.5-replant', details: { free: 0 } });
    const first = await post('/plantings/e2/losses/ls-e2-1/replant', body);
    expect(first.status).toBe(201);
    const retry = await post('/plantings/e2/losses/ls-e2-1/replant', body);
    expect(retry.data.id).toBe(first.data.id);
    const filled = await post('/plantings/e2/losses/ls-e2-1/replant', {
      ...body,
      clientUuid: crypto.randomUUID(),
    });
    expect(filled.status).toBe(422);
    expect(filled.error).toMatchObject({ rule: '3.5.5-loss-filled' });
  });

  test('F3-16 «Yeri doldurulub»: POST …/fill {farmId} → 200 loss DTO; an already filled loss 422 3.5.5-loss-filled → toast, the dialog closes, the list is read again', async () => {
    const posts = sent('POST', /\/losses\/ls-e3-1\/fill$/);
    const { user, panel, dialog } = await openReplant(1, 'Rozblov');
    await user.click(await within(dialog).findByRole('button', { name: r('fill') }));
    expect(await screen.findByText(r('filled'))).toBeInTheDocument();
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(posts[0]!.body).toEqual({ farmId: 'f1' });
    await waitFor(() =>
      expect(
        within(panel).queryAllByRole('button', { name: t('plantings.history.replant') }),
      ).toHaveLength(1),
    );

    const direct = await post('/plantings/e2/losses/ls-e2-1/fill', { farmId: 'f1' });
    expect(direct.status).toBe(200);
    expect(keysOf(direct.data)).toEqual(LOSS_KEYS.toSorted());
    expect(direct.data).toMatchObject({ id: 'ls-e2-1', filledOn: today() });
    const again = await post('/plantings/e2/losses/ls-e2-1/fill', { farmId: 'f1' });
    expect(again.status).toBe(422);
    expect(again.error).toMatchObject({ rule: '3.5.5-loss-filled' });
  });

  test('F3-16 the fill answered 3.5.5-loss-filled in the app: the toast, the dialog closes, the history refetches', async () => {
    const reads = sent('GET', /\/plantings\/e3$/);
    refuseOnce('post', '/plantings/:id/losses/:lossId/fill', () =>
      refusal(422, 'VALIDATION', '3.5.5-loss-filled', { filledOn: '2026-08-01' }),
    );
    const { user, dialog } = await openReplant(1, 'Rozblov');
    const before = reads.length;
    await user.click(await within(dialog).findByRole('button', { name: r('fill') }));
    expect(await screen.findByText(r('alreadyFilled'))).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));
  });
});

describe('F3-17, F3-18 the void and the land row detail', () => {
  test('F3-17 the void: DELETE …/losses/{lossId}?farmId=f1 with the reason in the body (Q531 a); 200 loss DTO', async () => {
    const deletes = sent('DELETE', /\/losses\/ls-e2-1$/);
    const { user, dialog } = await openVoid();
    await user.type(within(dialog).getByRole('textbox'), 'say səhv yazılıb');
    await user.click(within(dialog).getByRole('button', { name: v('submit') }));
    expect(await screen.findByText(v('done'))).toBeInTheDocument();
    await waitFor(() => expect(deletes[0]?.body).not.toBeNull());
    expect(queryOf(deletes[0]!.url)).toEqual({ farmId: 'f1' });
    expect(deletes[0]!.body).toEqual({ reason: 'say səhv yazılıb' });

    const direct = await send('/plantings/e3/losses/ls-e3-1?farmId=f1', {
      method: 'DELETE',
      body: JSON.stringify({ reason: 'say səhv yazılıb' }),
    });
    expect(direct.status).toBe(200);
    expect(keysOf(direct.data)).toEqual(LOSS_KEYS.toSorted());
  });

  test('F3-17 a filled loss: the app shows the toast, closes and reads again; the mock answers 422 3.5.5-loss-filled', async () => {
    refuseOnce('delete', '/plantings/:id/losses/:lossId', () =>
      refusal(422, 'VALIDATION', '3.5.5-loss-filled', { filledOn: '2026-08-01' }),
    );
    const reads = sent('GET', /\/plantings\/e2$/);
    const { user, dialog } = await openVoid();
    const before = reads.length;
    await user.type(within(dialog).getByRole('textbox'), 'say səhv yazılıb');
    await user.click(within(dialog).getByRole('button', { name: v('submit') }));
    expect(await screen.findByText(r('alreadyFilled'))).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(reads.length).toBeGreaterThan(before));

    db.losses = db.losses.map((loss) =>
      loss.id === 'ls-e3-1' ? { ...loss, filledOn: '2026-08-01' } : loss,
    );
    const direct = await send('/plantings/e3/losses/ls-e3-1?farmId=f1', {
      method: 'DELETE',
      body: JSON.stringify({ reason: 'say səhv yazılıb' }),
    });
    expect(direct.status).toBe(422);
    expect(direct.error).toMatchObject({ rule: '3.5.5-loss-filled' });
  });

  test('F3-18 from the land row detail: the replant body with its clientUuid, the void with ?farmId', async () => {
    const posts = sent('POST', /\/losses\/ls-e2-1\/replant$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${ROUTES.parcel('f1k1')}?row=61`);
    const card = await screen.findByTestId('row-card');
    await user.click(
      await within(card).findByRole('button', { name: t('plantings.history.replant') }),
    );
    const dialog = await screen.findByRole('dialog', { name: r('title', { variety: 'Fuji' }) });
    await waitFor(() => expect(replantSave(dialog)).toBeEnabled());
    await user.click(replantSave(dialog));
    await waitFor(() => expect(posts[0]?.body).not.toBeNull());
    expect(keysOf(posts[0]!.body)).toEqual(['clientUuid', 'farmId', 'plantDate', 'qty']);
  });

  test('F3-18 the land row detail void sends ?farmId=f1 and the reason', async () => {
    const deletes = sent('DELETE', /\/losses\/ls-e2-1$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${ROUTES.parcel('f1k1')}?row=61`);
    const card = await screen.findByTestId('row-card');
    await user.click(await within(card).findByRole('button', { name: v('trash') }));
    const dialog = await screen.findByRole('dialog', { name: v('title') });
    await user.type(within(dialog).getByRole('textbox'), 'say səhv yazılıb');
    await user.click(within(dialog).getByRole('button', { name: v('submit') }));
    await waitFor(() => expect(deletes[0]?.body).not.toBeNull());
    expect(queryOf(deletes[0]!.url)).toEqual({ farmId: 'f1' });
    expect(deletes[0]!.body).toEqual({ reason: 'say səhv yazılıb' });
  });

  test('D-f1 the replant and void dialogs name a system reason by its row (English label, not the stored az text)', async () => {
    await i18n.changeLanguage('en');
    onTestFinished(async () => {
      await i18n.changeLanguage('az');
    });
    const opened = await (async () => {
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs('sahib@shoomla.az');
      const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
      const trash = await screen.findAllByRole('button', { name: v('trash') });
      return { ...rendered, trash };
    })();
    await opened.user.click(opened.trash[0]!);
    const dialog = await screen.findByRole('dialog', { name: v('title') });
    expect(fold(within(dialog).getByText(/−150/).textContent)).toContain('Dried out');
    await opened.user.click(within(dialog).getByRole('button', { name: v('cancel') }));
    await opened.user.click(
      (await screen.findAllByRole('button', { name: t('plantings.history.replant') }))[0]!,
    );
    const replant = await screen.findByRole('dialog', { name: r('title', { variety: 'Fuji' }) });
    expect(fold(within(replant).getByText(/150/).textContent)).toContain('Dried out');
  });
});

test('code review A2: a lost loss, then a corrected count: another clientUuid', async () => {
  server.use(http.post(`${v1}/plantings/:id/losses`, () => HttpResponse.error()));
  const posts = sent('POST', /\/plantings\/e2\/losses$/);
  const { user, dialog } = await openLoss();
  await typeIn(user, qtyInput(dialog), '5');
  for (const count of [1, 2, 3]) {
    if (count === 3) await typeIn(user, qtyInput(dialog), '6');
    await saveLoss(user, dialog);
    await waitFor(() => expect(posts[count - 1]?.body).toBeTruthy());
  }
  const keys = posts.map((item) => item.body!.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

test('code review A2: a lost replant sent again keeps its clientUuid, a corrected one takes another', async () => {
  server.use(http.post(`${v1}/plantings/:id/losses/:lossId/replant`, () => HttpResponse.error()));
  const posts = sent('POST', /\/losses\/ls-e2-1\/replant$/);
  const { user, dialog } = await openReplant(0, 'Fuji');
  await waitFor(() => expect(replantSave(dialog)).toBeEnabled());
  await typeIn(user, replantQty(dialog), '20');
  for (const count of [1, 2, 3]) {
    if (count === 3) await typeIn(user, replantQty(dialog), '21');
    // Past the dialog's 400 ms double-click lock.
    await new Promise((resolve) => setTimeout(resolve, 450));
    await waitFor(() => expect(replantSave(dialog)).toBeEnabled());
    await user.click(replantSave(dialog));
    await waitFor(() => expect(posts[count - 1]?.body).toBeTruthy());
  }
  const keys = posts.map((item) => item.body!.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
