import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { onTestFinished } from 'vitest';
import { useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { delayOtherReads, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// S3 B15b (docs/inventory/drafts/land-detail-cells-b15b.md, audit LND-06): the kvartal detail «Sahədəki materiallar ·
// N qeyd» list and «Anbara qaytar» (P:584-600, P:10707-10713, P:3923-3934, P:10269-10280). One item per stored record
// from AN-182 (`GET /v1/parcels/{id}/field-records`), the return of any record of the kvartal (`source 'PARCEL'`).
// Seed f1k1 (84 rows): fm-1 «Məftil» 8 400 metr rows 1–84 (the whole kvartal), fm-2 «Tros» 1 200 metr (whole),
// fm-3 «Gripler» 2 400 ədəd rows 1–85, fm-4 «Anker» 120 ədəd rows 1–90.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const o = (key: string, options: Record<string, unknown> = {}) =>
  plain(t(`materials.stock.orphan.${key}` as never, options as never) as unknown as string);
const HINT =
  'Salamat material → «Anbara qaytar». Qırılıb/korlanıb → «Yararsız» (ziyan, yoxsa maya — hər dəfə soruşulur). Miqdarı qismən yazmaq olar.';

const open = (parcelId: string, { login = 'sahib@shoomla.az', selection = 'f1' } = {}) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(ROUTES.parcel(parcelId));
};
const head = (count: number) =>
  screen.findByRole('button', { name: `Sahədəki materiallar · ${count} qeyd` });
const rowsText = () => screen.getAllByTestId('field-record').map((row) => plain(row.textContent));
const rowOf = (name: string) =>
  within(screen.getAllByTestId('field-record').find((row) => row.textContent.startsWith(name))!);
const ready = () => screen.findByText('Ölçü', { selector: 'dt' });

test('B-19: a kvartal with field records shows the closed block with the backend count', async () => {
  open('f1k1');
  const button = await head(4);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  expect(screen.queryByTestId('field-record')).not.toBeInTheDocument();
});

test('B-20: the head opens the hint and one row per record with its place and both buttons', async () => {
  const { user } = open('f1k1');
  await user.click(await head(4));
  expect(await head(4)).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText(HINT)).toBeVisible();
  expect(rowsText()).toEqual([
    'Məftil8 400 metr · bütün kvartalAnbara qaytarYararsız',
    'Tros1 200 metr · bütün kvartalAnbara qaytarYararsız',
    'Gripler2 400 ədəd · cərgə 1–85Anbara qaytarYararsız',
    'Anker120 ədəd · cərgə 1–90Anbara qaytarYararsız',
  ]);
});

test('B-21: a second click closes it; a double click leaves it as it was', async () => {
  const { user } = open('f1k1');
  const button = await head(4);
  await user.click(button);
  await user.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  await user.dblClick(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByTestId('field-record')).not.toBeInTheDocument();
});

test('B-22: the open flag is one for the session (Q116 a); a sign-out forgets it', async () => {
  db.fieldMaterials.push({
    id: 'fm-t1',
    parcelId: 'f1k3',
    name: 'Anker',
    unit: 'PIECE',
    quantityMilli: 100_000,
    fromRow: 1,
    toRow: 1,
    note: null,
    rowsExplicit: true,
  });
  const { user, router } = open('f1k1');
  await user.click(await head(4));
  await act(() => router.navigate(ROUTES.parcel('f1k3')));
  expect(await head(1)).toHaveAttribute('aria-expanded', 'true');
  expect(rowsText()).toEqual(['Anker100 ədəd · cərgə 1–1Anbara qaytarYararsız']);
  act(() => useSessionStore.getState().endSession());
  signInAs('sahib@shoomla.az');
  await act(() => router.navigate(ROUTES.parcel('f1k1')));
  expect(await head(4)).toHaveAttribute('aria-expanded', 'false');
});

test('B-23: a kvartal without field records has no block', async () => {
  const reads = recordRequests('GET', '/parcels/f1k2/field-records');
  open('f1k2');
  await ready();
  await waitFor(() => expect(reads).toHaveLength(1));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.queryByText(/Sahədəki materiallar/)).not.toBeInTheDocument();
});

test('B-24, B-26: «Anbara qaytar» prefills the whole record; a changed qty asks first (OB6); reopen is full again', async () => {
  const { user } = open('f1k1');
  await user.click(await head(4));
  await user.click(rowOf('Məftil').getByRole('button', { name: 'Anbara qaytar' }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  expect(plain(dialog.getByText(/yerindən Quba Bağı anbarına köçürüləcək/).textContent)).toContain(
    '8 400 metr «Məftil» — «Alma · 1-ci kvartal» yerindən Quba Bağı anbarına köçürüləcək.',
  );
  const qty = dialog.getByRole('textbox', { name: /Qaytarılan miqdar \(maks 8.400 metr\)/ });
  expect(qty).toHaveValue('8400');
  await user.clear(qty);
  await user.type(qty, '5');
  // OB6 (owner Q717 a, Q722 a): the changed qty asks on Escape and «İmtina»; «Bəli, bağla» closes.
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(screen.getByRole('dialog', { name: o('returnTitle') })).toBeVisible();
  await user.click(dialog.getByRole('button', { name: o('cancel') }));
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(rowOf('Məftil').getByRole('button', { name: 'Anbara qaytar' }));
  expect(
    within(await screen.findByRole('dialog', { name: o('returnTitle') })).getByRole('textbox'),
  ).toHaveValue('8400');
});

test('B-25: over the record shows the red line and sends nothing', async () => {
  const writes = recordRequests('POST', '/materials/field/');
  const { user } = open('f1k1');
  await user.click(await head(4));
  await user.click(rowOf('Anker').getByRole('button', { name: 'Anbara qaytar' }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  const qty = dialog.getByRole('textbox');
  await user.clear(qty);
  await user.type(qty, '120.01');
  expect(dialog.getByText(o('returnOver', { max: '120 ədəd' }))).toBeVisible();
  await user.click(dialog.getByRole('button', { name: o('returnConfirm') }));
  expect(screen.getByRole('dialog', { name: o('returnTitle') })).toBeVisible();
  await user.clear(qty);
  await user.type(qty, '-5');
  expect(qty).toHaveValue('5');
  expect(writes).toHaveLength(0);
});

test('B-27: a part, then the whole record goes back; list and count from the next read', async () => {
  const bodies: unknown[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.includes('/materials/field/'))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
  });
  const { user } = open('f1k1');
  await user.click(await head(4));
  await user.click(rowOf('Məftil').getByRole('button', { name: 'Anbara qaytar' }));
  let dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  await user.clear(dialog.getByRole('textbox'));
  await user.type(dialog.getByRole('textbox'), '5');
  await user.click(dialog.getByRole('button', { name: o('returnConfirm') }));
  expect(await screen.findByText(o('returnSaved', { qty: '5 metr' }))).toBeVisible();
  await waitFor(() =>
    expect(plain(rowOf('Məftil').getByText(/metr ·/).textContent)).toBe(
      '8 395 metr · bütün kvartal',
    ),
  );
  expect(await head(4)).toBeVisible();
  expect(bodies[0]).toEqual({ quantityMilli: 5_000, source: 'PARCEL' });
  await user.click(rowOf('Tros').getByRole('button', { name: 'Anbara qaytar' }));
  dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  await user.click(dialog.getByRole('button', { name: o('returnConfirm') }));
  expect(await head(3)).toBeVisible();
  expect(rowsText().some((row) => row.startsWith('Tros'))).toBe(false);
  expect(
    db.stockBatches.some((batch) => batch.source === 'FIELD' && batch.inStockMilli === 1_200_000),
  ).toBe(true);
});

// MX-5 (docs/inventory/drafts/mx-mutate-remount.md): the last record goes back whole while a row card is open (its
// materials read is the second one the return awaits; without it the field-records read is the only one and the
// toast came); the field-records read lands first, the block and its dialog go, the toast still comes.
test('MX-5: the return toast comes when the last record leaves the block before the other refetches', async () => {
  db.fieldMaterials = db.fieldMaterials.filter(
    (item) => item.parcelId !== 'f1k1' || item.id === 'fm-2',
  );
  const start = delayOtherReads(/\/v1\/parcels\/f1k1\/field-records$/);
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${ROUTES.parcel('f1k1')}?row=1`);
  await user.click(await head(1));
  await user.click(rowOf('Tros').getByRole('button', { name: 'Anbara qaytar' }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  start();
  await user.click(dialog.getByRole('button', { name: o('returnConfirm') }));
  await waitFor(() => expect(screen.queryByTestId('field-record')).toBeNull());
  expect(
    await screen.findByText(o('returnSaved', { qty: '1 200 metr' }), {}, { timeout: 5_000 }),
  ).toBeVisible();
});

test('B-28: a double click on the confirm sends one return', async () => {
  const writes = recordRequests('POST', '/materials/field/fm-1/return');
  const { user } = open('f1k1');
  await user.click(await head(4));
  await user.click(rowOf('Məftil').getByRole('button', { name: 'Anbara qaytar' }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  await slowDoubleClick(dialog.getByRole('button', { name: o('returnConfirm') }));
  await screen.findByText(o('returnSaved', { qty: '8 400 metr' }));
  expect(writes).toHaveLength(1);
});

// C1 (2026-12): the move has no retry key, so a lost answer closes the dialog instead of offering a second send.
test('B-29: a return without an answer closes the dialog and asks to check the list', async () => {
  server.use(
    http.post(`${v1}/materials/field/:id/return`, () =>
      HttpResponse.json({ code: 'INTERNAL', message: 'down' }, { status: 503 }),
    ),
  );
  const { user } = open('f1k1');
  await user.click(await head(4));
  await user.click(rowOf('Məftil').getByRole('button', { name: 'Anbara qaytar' }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  await user.click(dialog.getByRole('button', { name: o('returnConfirm') }));
  expect(await screen.findByText(o('errors.unknown'))).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('B-30: a failed read shows the retry inside the block; the rest of the card stays', async () => {
  let fail = true;
  server.use(
    http.get(`${v1}/parcels/:id/field-records`, () =>
      fail ? HttpResponse.json({ code: 'INTERNAL', message: 'down' }, { status: 503 }) : undefined,
    ),
  );
  const { user } = open('f1k1');
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(screen.getByText('Ölçü', { selector: 'dt' })).toBeVisible();
  fail = false;
  await user.click(retry);
  expect(await head(4)).toBeVisible();
});

test.each(['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az'])(
  'B-31: %s reads the list without write buttons',
  async (login) => {
    const { user } = open('f1k1', { login });
    await user.click(await head(4));
    expect(rowsText()[0]).toBe('Məftil8 400 metr · bütün kvartal');
    expect(screen.queryByRole('button', { name: 'Anbara qaytar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Yararsız' })).not.toBeInTheDocument();
  },
);

test('B-31: «Bütün bağlar» reads the list without write buttons (OQ-2 c)', async () => {
  const { user } = open('f1k1', { selection: 'all' });
  await user.click(await head(4));
  expect(rowsText()).toHaveLength(4);
  expect(screen.queryByRole('button', { name: 'Anbara qaytar' })).not.toBeInTheDocument();
});

// S3 B15c (docs/inventory/drafts/land-detail-cells-b15c.md): «Yararsız» with the Ziyan / Maya choice (P:3936-3957,
// P:10247-10268, P:16987-16994). AN-182 `POST /v1/materials/field/{id}/write-off {source PARCEL, mode}`.
const LOSS_TITLE = 'Yararsız — ziyan, yoxsa maya?';
async function openLoss(name: string) {
  const view = open('f1k1');
  await view.user.click(await head(4));
  await view.user.click(rowOf(name).getByRole('button', { name: 'Yararsız' }));
  const dialog = within(await screen.findByRole('dialog', { name: LOSS_TITLE }));
  return { ...view, dialog };
}
const confirmOf = (dialog: Pick<typeof screen, 'getByRole'>) =>
  dialog.getByRole('button', { name: /^(Seçin|Ziyan yaz|Mayaya yaz)$/ });

test('B-33: «Yararsız» opens the kvartal loss dialog with no choice and a grey «Seçin»', async () => {
  const { dialog } = await openLoss('Məftil');
  expect(dialog.getByText('Dəyər hara yazılsın?', { exact: false })).toBeVisible();
  const ziyan = dialog.getByRole('button', { name: /^Ziyan/ });
  const maya = dialog.getByRole('button', { name: /^Maya/ });
  expect(ziyan).toHaveTextContent('Ziyangözlənilməz itki — Ziyan jurnalı');
  expect(maya).toHaveTextContent('Mayanormal köhnəlmə — kvartal mayası');
  expect(ziyan).toHaveAttribute('aria-pressed', 'false');
  expect(maya).toHaveAttribute('aria-pressed', 'false');
  expect(confirmOf(dialog)).toHaveTextContent('Seçin');
  expect(confirmOf(dialog)).toHaveAttribute('aria-disabled', 'true');
  expect(dialog.getByRole('textbox', { name: /Ziyan yazılan miqdar/ })).toHaveValue('8400');
});

test('B-34: the confirm without a choice asks for one and sends nothing', async () => {
  const writes = recordRequests('POST', '/materials/field/');
  const { user, dialog } = await openLoss('Məftil');
  await user.click(confirmOf(dialog));
  expect(await screen.findByText('Seçin: ziyan, yoxsa maya.')).toBeVisible();
  expect(screen.getByRole('dialog', { name: LOSS_TITLE })).toBeVisible();
  expect(writes).toHaveLength(0);
});

test('B-35: Ziyan, Ziyan again, Maya; over the record; «İmtina» and reopen resets the choice', async () => {
  const { user, dialog } = await openLoss('Məftil');
  const ziyan = dialog.getByRole('button', { name: /^Ziyan/ });
  await user.click(ziyan);
  expect(confirmOf(dialog)).toHaveTextContent('Ziyan yaz');
  expect(confirmOf(dialog)).not.toHaveAttribute('aria-disabled', 'true');
  await user.click(ziyan);
  expect(ziyan).toHaveAttribute('aria-pressed', 'true');
  await user.click(dialog.getByRole('button', { name: /^Maya/ }));
  expect(confirmOf(dialog)).toHaveTextContent('Mayaya yaz');
  expect(ziyan).toHaveAttribute('aria-pressed', 'false');
  const qty = dialog.getByRole('textbox');
  await user.clear(qty);
  await user.type(qty, '99999');
  expect(dialog.getByText(o('lossOver', { max: '8 400 metr' }))).toBeVisible();
  await user.click(dialog.getByRole('button', { name: o('cancel') }));
  // OB6 (owner Q717 a): the changed form asks first.
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(rowOf('Məftil').getByRole('button', { name: 'Yararsız' }));
  const again = within(await screen.findByRole('dialog', { name: LOSS_TITLE }));
  expect(confirmOf(again)).toHaveTextContent('Seçin');
  expect(again.getByRole('textbox')).toHaveValue('8400');
});

test('B-36, B-36b: the value line of an unpriced and a priced record', async () => {
  const { user, dialog } = await openLoss('Məftil');
  expect(plain(dialog.getByText(/yerindən/).textContent)).toBe(
    `8 400 metr «Məftil» — «Alma · 1-ci kvartal» yerindən «Yararsız» qrupuna köçürüləcək. ${o('valueNone')}`,
  );
  await user.click(dialog.getByRole('button', { name: o('cancel') }));
  await user.click(rowOf('Tros').getByRole('button', { name: 'Yararsız' }));
  const tros = within(await screen.findByRole('dialog', { name: LOSS_TITLE }));
  expect(plain(tros.getByText(/yerindən/).textContent)).toContain(
    'Tam miqdarın dəyəri (FIFO): 2 400 ₼ — qismən yazsan dəyər mütənasib hesablanır.',
  );
});

test('B-37: Ziyan with a part writes one Ziyan row; the record keeps the rest, the count stays', async () => {
  const bodies: unknown[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.includes('/write-off'))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
  });
  const { user, dialog } = await openLoss('Gripler');
  await user.click(dialog.getByRole('button', { name: /^Ziyan/ }));
  await user.clear(dialog.getByRole('textbox'));
  await user.type(dialog.getByRole('textbox'), '2');
  await user.click(confirmOf(dialog));
  expect(await screen.findByText(o('lossSaved', { qty: '2 ədəd' }))).toBeVisible();
  await waitFor(() =>
    expect(plain(rowOf('Gripler').getByText(/ədəd ·/).textContent)).toBe('2 398 ədəd · cərgə 1–85'),
  );
  expect(await head(4)).toBeVisible();
  expect(bodies[0]).toEqual({ quantityMilli: 2_000, source: 'PARCEL', mode: 'ZIYAN' });
  expect(db.writeOffs.at(-1)).toMatchObject({
    parcelId: 'f1k1',
    description: 'Kvartaldan yararsız — Gripler («Alma · 1-ci kvartal · cərgə 1–85»)',
    reason: 'yararsız',
    quantityMilli: 2_000,
  });
});

test('B-38: Maya with an empty qty moves the whole record; no Ziyan row', async () => {
  const before = db.writeOffs.length;
  const { user, dialog } = await openLoss('Məftil');
  await user.click(dialog.getByRole('button', { name: /^Maya/ }));
  await user.clear(dialog.getByRole('textbox'));
  await user.click(confirmOf(dialog));
  // «Məftil» has no price: the toast claims no value.
  expect(
    await screen.findByText('Yararsız yazıldı — normal köhnəlmə kimi (mayaya məbləğ yazılmadı).'),
  ).toBeVisible();
  expect(await head(3)).toBeVisible();
  expect(db.writeOffs).toHaveLength(before);
});

test('B-39: a locked period refuses the loss with the lock toast; the dialog stays', async () => {
  const settings = FARM_SETTINGS.f1!;
  const lock = settings.lockDate;
  settings.lockDate = todayIso();
  onTestFinished(() => {
    settings.lockDate = lock;
  });
  const { user, dialog } = await openLoss('Məftil');
  await user.click(dialog.getByRole('button', { name: /^Ziyan/ }));
  await user.click(confirmOf(dialog));
  expect(await screen.findByText(/^Dövr bağlıdır \(Quba Bağı\)/)).toBeVisible();
  await waitFor(() => expect(confirmOf(dialog)).toBeEnabled());
  expect(screen.getByRole('dialog', { name: LOSS_TITLE })).toBeVisible();
  expect(db.fieldMaterials.some((item) => item.id === 'fm-1')).toBe(true);
});
