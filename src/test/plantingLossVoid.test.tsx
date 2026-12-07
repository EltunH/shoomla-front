import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// A3-PR slice V behaviour table (docs/inventory/drafts/plantings-loss-void.md, map wiki/prototype/Plantings Loss Replant
// Logic.md §3): «İtki qeydi ləğv edilsin?». Mock Alma «1-ci kvartal» (f1k1) Tarixçə: Fuji's open loss of 150 (Quruma,
// 22.07.2026); Rozblov's loss of 20. Backend `DELETE /v1/plantings/{id}/losses/{lossId}` (3.05) with the reason (AN-38).
const t = i18n.t.bind(i18n);
const v = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.lossVoid.${key}` as never, options as never) as unknown as string;
const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';

async function openHistory(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await waitFor(() =>
    expect(
      within(panel).queryAllByRole('button', { name: t('plantings.history.replant') }),
    ).toHaveLength(2),
  );
  return { ...rendered, panel };
}

async function openVoid(rendered: Awaited<ReturnType<typeof openHistory>>) {
  await rendered.user.click(within(rendered.panel).getAllByRole('button', { name: TRASH })[0]!);
  return screen.findByRole('dialog', { name: 'İtki qeydi ləğv edilsin?' });
}

const reason = (dialog: HTMLElement) =>
  within(dialog).getByPlaceholderText('məs. say səhv yazılıb — 15 yox, 5');
const submit = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: 'Ləğv et' });

function trackDeletes() {
  const calls: { url: string; body: unknown }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== 'DELETE' || !request.url.includes('/losses/')) return;
    void request
      .clone()
      .text()
      .then((text) =>
        calls.push({ url: request.url, body: text ? (JSON.parse(text) as unknown) : null }),
      );
  };
  server.events.on('request:start', on);
  return { calls, stop: () => server.events.removeListener('request:start', on) };
}

test('V-1: an open loss line has the trash icon; it opens the void dialog with the loss and the text (P:723, P:6700-6704)', async () => {
  const rendered = await openHistory();
  const dialog = await openVoid(rendered);
  expect(within(dialog).getByText('−150 Fuji · Quruma · 22 İyul 2026')).toBeInTheDocument();
  expect(within(dialog).getByText(v('text'))).toBeInTheDocument();
  expect(reason(dialog)).toHaveValue('');
  expect(submit(dialog)).toBeEnabled();
});

test('V-2: a reason under 5 characters after trim says so as an error toast and keeps the dialog (P:13659-13660)', async () => {
  const rendered = await openHistory();
  const writes = trackDeletes();
  try {
    const dialog = await openVoid(rendered);
    for (const value of ['', 'abcd', '   abcd   ']) {
      fireEvent.change(reason(dialog), { target: { value } });
      await rendered.user.click(submit(dialog));
      expect(await screen.findByText('Ləğv səbəbini yazın (ən azı 5 simvol).')).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'İtki qeydi ləğv edilsin?' })).toBeInTheDocument();
    }
  } finally {
    writes.stop();
  }
  expect(writes.calls).toHaveLength(0);
});

test('V-3: a valid reason voids the loss with the trimmed reason, says «Yadda saxlanıldı» and the line goes (P:13661-13664)', async () => {
  const rendered = await openHistory();
  const writes = trackDeletes();
  try {
    const dialog = await openVoid(rendered);
    fireEvent.change(reason(dialog), { target: { value: '  abcde  ' } });
    await rendered.user.click(submit(dialog));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() =>
      expect(within(rendered.panel).queryAllByRole('button', { name: TRASH })).toHaveLength(1),
    );
  } finally {
    writes.stop();
  }
  expect(writes.calls).toHaveLength(1);
  expect(writes.calls[0]!.body).toEqual(expect.objectContaining({ reason: 'abcde' }));
});

test('V-4: «İmtina» closes; the next open has an empty reason (P:6706)', async () => {
  const rendered = await openHistory();
  let dialog = await openVoid(rendered);
  fireEvent.change(reason(dialog), { target: { value: 'səhv say' } });
  await rendered.user.click(within(dialog).getByRole('button', { name: 'İmtina' }));
  // A typed reason asks first (owner Q717 a, Q720 a, slice OB9b).
  await rendered.user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  dialog = await openVoid(rendered);
  expect(reason(dialog)).toHaveValue('');
});

test('V-5: a filled loss has no trash icon (P:723 `!L.filledBy`)', async () => {
  const rendered = await openHistory();
  // Fill Rozblov's loss (its rows are full).
  const replant = within(rendered.panel).getAllByRole('button', {
    name: t('plantings.history.replant'),
  });
  await rendered.user.click(replant[1]!);
  const dialog = await screen.findByRole('dialog', {
    name: t('plantings.replantDialog.title', { variety: 'Rozblov' }),
  });
  await rendered.user.click(
    await within(dialog).findByRole('button', { name: t('plantings.replantDialog.fill') }),
  );
  await waitFor(() =>
    expect(within(rendered.panel).queryAllByRole('button', { name: TRASH })).toHaveLength(1),
  );
});

test('V-6: Escape closes without voiding (OQ-18 / OQ-24)', async () => {
  const rendered = await openHistory();
  await openVoid(rendered);
  await rendered.user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(within(rendered.panel).getAllByRole('button', { name: TRASH })).toHaveLength(2);
});

test('V-7: a role that cannot write sees no trash icon (OQ-25 a)', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await within(panel).findAllByText(/ağac · Quruma/);
  expect(within(panel).queryAllByRole('button', { name: TRASH })).toHaveLength(0);
});

test('G-1: the loss already gone (404) or filled (409): the dialog just closes, no toast, the list is read again (P:13660)', async () => {
  for (const status of [404, 409]) {
    server.use(
      http.delete(
        `${env.apiBaseUrl}/v1/plantings/:id/losses/:lossId`,
        () =>
          HttpResponse.json(
            { error: { code: status === 404 ? 'NOT_FOUND' : 'STALE_UPDATE', message: 'gone' } },
            { status },
          ),
        { once: true },
      ),
    );
    const rendered = await openHistory();
    const dialog = await openVoid(rendered);
    fireEvent.change(reason(dialog), { target: { value: 'abcde' } });
    await rendered.user.click(submit(dialog));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
    cleanup();
  }
});

test('G-9: while the void runs the dialog cannot be dismissed (Working Rules §5)', async () => {
  server.use(
    http.delete(`${env.apiBaseUrl}/v1/plantings/:id/losses/:lossId`, async () => {
      await delay(500);
      return undefined;
    }),
  );
  const rendered = await openHistory();
  const dialog = await openVoid(rendered);
  fireEvent.change(reason(dialog), { target: { value: 'abcde' } });
  await rendered.user.click(submit(dialog));
  await rendered.user.keyboard('{Escape}');
  expect(screen.getByRole('dialog', { name: 'İtki qeydi ləğv edilsin?' })).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'İmtina' })).toBeDisabled();
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-22: the void «Ləğv et» greys with a spinner while it runs; one DELETE', async () => {
  const deletes = recordRequests('DELETE', '/losses/');
  const rendered = await openHistory();
  const dialog = await openVoid(rendered);
  await rendered.user.type(reason(dialog), 'say səhv yazılıb');
  await slowDoubleClick(submit(dialog));
  expect(submit(dialog)).toHaveAttribute('aria-busy', 'true');
  expect(submit(dialog)).toBeDisabled();
  expect(await screen.findByText(v('done'))).toBeInTheDocument();
  expect(deletes).toHaveLength(1);
});

// FF gate G-2: the mock (FF-c-4, BR-42) takes a reason of 5 .. 200; the field stops at 200, so a long one still voids.
test('FF G-2: a pasted 250-character reason stops at 200 and the void goes through', async () => {
  const deletes = recordRequests('DELETE', '/losses/');
  const rendered = await openHistory();
  const dialog = await openVoid(rendered);
  const field = reason(dialog) as HTMLInputElement;
  await rendered.user.click(field);
  await rendered.user.paste('a'.repeat(250));
  expect(field.maxLength).toBe(200);
  expect(field.value).toHaveLength(200);
  await rendered.user.click(submit(dialog));
  expect(await screen.findByText(v('done'))).toBeInTheDocument();
  expect(deletes).toHaveLength(1);
});
