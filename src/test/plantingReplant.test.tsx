import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// A3-PR slice R behaviour table (docs/inventory/drafts/plantings-replant.md, map wiki/prototype/Plantings Loss Replant
// Logic.md §2): «{sort} — yenidən əkin». Mock Alma «1-ci kvartal» (f1k1) Tarixçə: Fuji's loss of 150 has free places,
// Rozblov's rows are full (blocked); Fuji has 140 free places (mock PARTLY_FREE_LOSSES). The free places come from the
// backend on open (AN-31).
const t = i18n.t.bind(i18n);
const r = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.replantDialog.${key}` as never, options as never) as unknown as string;

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

async function openReplant(index: number, variety: string) {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  const buttons = () =>
    within(panel).queryAllByRole('button', { name: t('plantings.history.replant') });
  await waitFor(() => expect(buttons()).toHaveLength(2));
  await rendered.user.click(buttons()[index]!);
  const dialog = await screen.findByRole('dialog', { name: r('title', { variety }) });
  return { ...rendered, panel, dialog, buttons };
}

const qty = (dialog: HTMLElement) => within(dialog).getByLabelText(r('qty'), { exact: false });
const date = (dialog: HTMLElement) => within(dialog).getByLabelText(r('date'), { exact: false });
const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: r('submit') });

test('R-1: on open the count is the loss (capped by the free places) with «maksimum N ağac»; the save is live (P:6652, P:10759)', async () => {
  const { dialog } = await openReplant(0, 'Fuji');
  expect(await within(dialog).findByText(r('maxFree', { max: '140' }))).toBeInTheDocument();
  expect(qty(dialog)).toHaveValue(140);
  expect(date(dialog)).toHaveValue(today());
  expect(save(dialog)).toBeEnabled();
});

test('R-2: qty above the maximum says so at once; «», «0», «-1» grey without a message; «1.5» is fine (P:6655-6657, P:13667-13688)', async () => {
  const { dialog } = await openReplant(0, 'Fuji');
  await within(dialog).findByText(r('maxFree', { max: '140' }));
  fireEvent.change(qty(dialog), { target: { value: '141' } });
  expect(await within(dialog).findByText(r('qtyOverFree', { max: '140' }))).toBeInTheDocument();
  expect(save(dialog)).toBeDisabled();
  for (const value of ['', '0', '-1']) {
    fireEvent.change(qty(dialog), { target: { value } });
    await waitFor(() => expect(save(dialog)).toBeDisabled());
    expect(within(dialog).queryByText(r('qtyOverFree', { max: '140' }))).toBeNull();
  }
  fireEvent.change(qty(dialog), { target: { value: '1.5' } });
  await waitFor(() => expect(save(dialog)).toBeEnabled());
});

test('R-3: a future date says so at once; an empty date keeps the save grey (P:6658-6660)', async () => {
  const { dialog } = await openReplant(0, 'Fuji');
  await within(dialog).findByText(r('maxFree', { max: '140' }));
  fireEvent.change(date(dialog), { target: { value: '2099-01-01' } });
  expect(await within(dialog).findByText(r('futureDate'))).toBeInTheDocument();
  expect(save(dialog)).toBeDisabled();
  fireEvent.change(date(dialog), { target: { value: '' } });
  await waitFor(() => expect(save(dialog)).toBeDisabled());
  expect(within(dialog).queryByText(r('futureDate'))).toBeNull();
});

test('R-4: rows with no free place show the blocked note on open, without the form (P:6647-6649)', async () => {
  const { dialog } = await openReplant(1, 'Rozblov');
  expect(await within(dialog).findByText(r('blocked'))).toBeInTheDocument();
  expect(within(dialog).queryByLabelText(r('qty'), { exact: false })).toBeNull();
  expect(within(dialog).getByRole('button', { name: r('fill') })).toBeEnabled();
  await within(dialog).findByRole('button', { name: r('fill') });
});

test('R-5: the save says «Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi»; the mark says «Yadda saxlanıldı» (P:13714, P:13693)', async () => {
  const rendered = await openReplant(0, 'Fuji');
  await within(rendered.dialog).findByText(r('maxFree', { max: '140' }));
  await rendered.user.click(save(rendered.dialog));
  expect(
    await screen.findByText('Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi'),
  ).toBeInTheDocument();
  await waitFor(() => expect(rendered.buttons()).toHaveLength(1));
  await rendered.user.click(rendered.buttons()[0]!);
  const dialog = await screen.findByRole('dialog', { name: r('title', { variety: 'Rozblov' }) });
  await rendered.user.click(await within(dialog).findByRole('button', { name: r('fill') }));
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
});

test('R-6: «İmtina» closes; the next open has the defaults again (P:6664)', async () => {
  const rendered = await openReplant(0, 'Fuji');
  await within(rendered.dialog).findByText(r('maxFree', { max: '140' }));
  fireEvent.change(qty(rendered.dialog), { target: { value: '7' } });
  await rendered.user.click(within(rendered.dialog).getByRole('button', { name: r('cancel') }));
  // A typed count asks first (owner Q717 a, Q720 a, slice OB9b).
  await rendered.user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await rendered.user.click(rendered.buttons()[0]!);
  const again = await screen.findByRole('dialog', { name: r('title', { variety: 'Fuji' }) });
  await within(again).findByText(r('maxFree', { max: '140' }));
  expect(qty(again)).toHaveValue(140);
});

test('R-7: fewer free places than the loss cap the count and name the rows (P:6656, P:16911)', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/plantings/:id/losses/:lossId/replant-check`, () =>
      HttpResponse.json({ data: { freeTrees: 40, maxTrees: 40, blocked: false } }),
    ),
  );
  const { dialog } = await openReplant(0, 'Fuji');
  expect(await within(dialog).findByText(r('maxFree', { max: '40' }))).toBeInTheDocument();
  expect(qty(dialog)).toHaveValue(40);
  fireEvent.change(qty(dialog), { target: { value: '41' } });
  expect(await within(dialog).findByText(r('qtyOverFree', { max: '40' }))).toBeInTheDocument();
});

test('G-1: a double click on «Yeri doldurulub — işarələ» marks once (P:13689)', async () => {
  const fills: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.endsWith('/fill')) fills.push(request.url);
  };
  server.events.on('request:start', on);
  try {
    const { dialog } = await openReplant(1, 'Rozblov');
    const fill = await within(dialog).findByRole('button', { name: r('fill') });
    fireEvent.click(fill);
    fireEvent.click(fill);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  } finally {
    server.events.removeListener('request:start', on);
  }
  expect(fills).toHaveLength(1);
});

test('G-2: the new planting fills from the first loss row, each row up to its trees (P:13700-13704)', async () => {
  const { user, dialog, panel } = await openReplant(0, 'Fuji');
  await within(dialog).findByText(/^maksimum/);
  fireEvent.change(qty(dialog), { target: { value: '25' } });
  await user.click(save(dialog));
  await screen.findByText('Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi');
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.panel.tabs.varieties') }),
  );
  // All 25 on row 60: Fuji has more than 25 trees on that row.
  expect(await within(panel).findByText(/· 25 · 60$/)).toBeInTheDocument();
});

test('G-4: no free place on save (422 3.5.5-replant `free: 0`, BW8f3) turns the card blocked; a failed check shows its error with a grey save', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/plantings/:id/losses/:lossId/replant`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'full',
            rule: '3.5.5-replant',
            details: { free: 0 },
          },
        },
        { status: 422 },
      ),
    ),
  );
  const first = await openReplant(0, 'Fuji');
  await within(first.dialog).findByText(/^maksimum/);
  await first.user.click(save(first.dialog));
  expect(await within(first.dialog).findByText(r('blocked'))).toBeInTheDocument();
  expect(within(first.dialog).getByRole('button', { name: r('fill') })).toBeEnabled();
});

test('G-4b: a failed check shows its error and no form', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/plantings/:id/losses/:lossId/replant-check`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const { dialog } = await openReplant(0, 'Fuji');
  expect(await within(dialog).findByRole('alert', {}, { timeout: 8000 })).toBeInTheDocument();
  expect(save(dialog)).toBeDisabled();
});

test('G-10: «1e1» reads as 1, as the prototype parseFloat (P:8379-8382)', async () => {
  const { user, dialog, panel } = await openReplant(0, 'Fuji');
  await within(dialog).findByText(/^maksimum/);
  fireEvent.change(qty(dialog), { target: { value: '1e1' } });
  await user.click(save(dialog));
  await screen.findByText('Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi');
  await user.click(
    within(panel).getByRole('button', { name: t('plantings.panel.tabs.varieties') }),
  );
  expect(await within(panel).findByText(/· 1 · 60$/)).toBeInTheDocument();
});

test('R-8: free places at least the loss: the count is the loss and the error names the loss (P:6655-6657)', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/plantings/:id/losses/:lossId/replant-check`, () =>
      HttpResponse.json({ data: { freeTrees: 150, maxTrees: 150, blocked: false } }),
    ),
  );
  const { dialog } = await openReplant(0, 'Fuji');
  expect(await within(dialog).findByText(r('max', { max: '150' }))).toBeInTheDocument();
  fireEvent.change(qty(dialog), { target: { value: '151' } });
  expect(await within(dialog).findByText(r('qtyOverLoss', { max: '150' }))).toBeInTheDocument();
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-24: «Əkildi qeyd et» is busy and the dialog cannot be cancelled while it runs; one POST', async () => {
  const posts = recordRequests('POST', /\/replant$/);
  const { dialog } = await openReplant(0, 'Fuji');
  await within(dialog).findByText(r('maxFree', { max: '140' }));
  await slowDoubleClick(save(dialog));
  expect(save(dialog)).toHaveAttribute('aria-busy', 'true');
  expect(within(dialog).getByRole('button', { name: r('cancel') })).toBeDisabled();
  expect(
    await screen.findByText('Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi'),
  ).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});

test('S4 RB-25: «Yeri doldurulub — işarələ» is busy while it runs; one POST', async () => {
  const posts = recordRequests('POST', /\/fill$/);
  const { dialog } = await openReplant(1, 'Rozblov');
  const fill = await within(dialog).findByRole('button', { name: r('fill') });
  await slowDoubleClick(fill);
  expect(fill).toHaveAttribute('aria-busy', 'true');
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});
