import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// A3-SZ slice S2 behaviour table (docs/inventory/plantings-season-reopen.md, map wiki/prototype/Season Dialogs Logic.md
// §4): the reopen dialog of the newest closed season. Mock «Quba Bağı · Alma» closed 01.01.2025 → 31.12.2025, the next
// season open since 01.01.2026.
const t = i18n.t.bind(i18n);
const r = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.reopenDialog.${key}` as never, options as never) as unknown as string;
const NAME = 'Quba Bağı · Alma';

async function openReopen() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await rendered.user.click(
    await screen.findByRole('button', { name: t('plantings.season.manage') }),
  );
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await rendered.user.click(
    await within(panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
    }),
  );
  await rendered.user.click(
    within(panel).getByRole('button', { name: t('plantings.season.reopen') }),
  );
  const dialog = await screen.findByRole('dialog', { name: r('title', { name: NAME }) });
  return { ...rendered, dialog, panel };
}

const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: r('submit') });
const reason = (dialog: HTMLElement) => within(dialog).getByRole('textbox');

test('I-7: the save is grey until the trimmed reason has 3 characters (P:14517, PL-39)', async () => {
  const { user, dialog } = await openReopen();
  expect(save(dialog)).toBeDisabled();
  for (const value of ['   ', 'ab', '  ab  ']) {
    await user.clear(reason(dialog));
    await user.type(reason(dialog), value);
    expect(save(dialog)).toBeDisabled();
  }
  for (const value of ['abc', '  abc  ', 'a b']) {
    await user.clear(reason(dialog));
    await user.type(reason(dialog), value);
    expect(save(dialog)).toBeEnabled();
  }
  // A grey save does nothing and shows no error text (prototype: no message).
  await user.clear(reason(dialog));
  await user.click(save(dialog));
  expect(screen.getByRole('dialog', { name: r('title', { name: NAME }) })).toBeInTheDocument();
  expect(within(dialog).queryByRole('alert')).toBeNull();
});

test('I-4, I-5: the reason label has no star; the textarea has 2 rows and no placeholder (P:1057)', async () => {
  const { dialog } = await openReopen();
  expect(within(dialog).getByText(r('reason'), { exact: true })).toBeInTheDocument();
  expect(within(dialog).queryByText('*')).toBeNull();
  expect(reason(dialog)).toHaveAttribute('rows', '2');
  expect(reason(dialog)).not.toHaveAttribute('placeholder');
  expect(reason(dialog)).toHaveAccessibleName(r('reason'));
});

test('I-8: the save sends the trimmed reason, says «Sezon yenidən açıldı» and opens the season again (P:7320-7327)', async () => {
  const bodies: unknown[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.includes('/reopen')) {
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
    }
  };
  server.events.on('request:start', onRequest);
  try {
    const { user, dialog, panel } = await openReopen();
    await user.type(reason(dialog), '  Səhv bağlanıb  ');
    await user.click(save(dialog));
    expect(await screen.findByText(r('done'))).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    // The season strip shows the season open from its start; the block has no archive left.
    expect(await screen.findByText(`${NAME} · 01.01.2025 → açıq`)).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(panel).queryByRole('button', {
          name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
        }),
      ).toBeNull(),
    );
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
  expect(bodies).toEqual([expect.objectContaining({ reason: 'Səhv bağlanıb' })]);
});

test('I-9: Escape closes the dialog and nothing is saved (OQ-18 / OQ-24; typed: asks first, Q717 a)', async () => {
  const { user, dialog, panel } = await openReopen();
  await user.type(reason(dialog), 'abc');
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(
    within(panel).getByRole('button', { name: t('plantings.season.reopen') }),
  ).toBeInTheDocument();
});

test('I-6, I-10: «Ləğv» closes without saving; the next open starts with an empty reason (P:1059, P:14456)', async () => {
  const { user, dialog, panel } = await openReopen();
  await user.type(reason(dialog), 'xyz');
  await user.click(within(dialog).getByRole('button', { name: r('cancel') }));
  // A typed reason asks first (owner Q717 a, Q720 a, slice OB9b).
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(within(panel).getByRole('button', { name: t('plantings.season.reopen') }));
  const again = await screen.findByRole('dialog', { name: r('title', { name: NAME }) });
  expect(reason(again)).toHaveValue('');
  expect(save(again)).toBeDisabled();
});

test('I-11: a double click reopens once (P:14518)', async () => {
  const posts: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.includes('/reopen')) posts.push(request.url);
  };
  server.events.on('request:start', onRequest);
  try {
    const { user, dialog } = await openReopen();
    await user.type(reason(dialog), 'abc');
    await user.dblClick(save(dialog));
    expect(await screen.findByText(r('done'))).toBeInTheDocument();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
  expect(posts).toHaveLength(1);
});

test('I-12: a refused reopen (409) says why and closes the dialog', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/seasons/:id/reopen`, () =>
      HttpResponse.json(
        { error: { code: 'STALE_UPDATE', message: 'Only the last closed season can be reopened' } },
        { status: 409 },
      ),
    ),
  );
  const { user, dialog } = await openReopen();
  await user.type(reason(dialog), 'abc');
  await user.click(save(dialog));
  expect(await screen.findByText(r('notLast'))).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

// S4 (owner rule 2026-11-09): «Ləğv» is now locked while the reopen runs, so the outcome is always said.
test('G-1: «Ləğv» is locked while the reopen is pending; it still says how it ended (gate round 1)', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/seasons/:id/reopen`, async () => {
      await delay(400);
      return undefined;
    }),
  );
  const { user, dialog } = await openReopen();
  await user.type(reason(dialog), 'abc');
  await user.click(save(dialog));
  expect(within(dialog).getByRole('button', { name: r('cancel') })).toBeDisabled();
  expect(await screen.findByText(r('done'))).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('I-12: a 423 (the next season has a sale) says why and closes the dialog (3.08 §3.8.4)', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/seasons/:id/reopen`, () =>
      HttpResponse.json(
        { error: { code: 'LOCKED', message: 'The next season has a sale' } },
        { status: 423 },
      ),
    ),
  );
  const { user, dialog } = await openReopen();
  await user.type(reason(dialog), 'abc');
  await user.click(save(dialog));
  expect(await screen.findByText(r('hasSales'))).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('I-15: a 500 keeps the dialog open with the reason and the save live', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/seasons/:id/reopen`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const { user, dialog } = await openReopen();
  await user.type(reason(dialog), 'abc');
  await user.click(save(dialog));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: r('title', { name: NAME }) })).toBeInTheDocument();
  expect(reason(dialog)).toHaveValue('abc');
  await waitFor(() => expect(save(dialog)).toBeEnabled());
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-29: «Yenidən aç» is busy and the dialog cannot be cancelled while it runs; one POST', async () => {
  const posts = recordRequests('POST', /\/reopen$/);
  const { user, dialog } = await openReopen();
  await user.type(reason(dialog), 'Səhv bağlanıb');
  await slowDoubleClick(save(dialog));
  expect(save(dialog)).toHaveAttribute('aria-busy', 'true');
  expect(within(dialog).getByRole('button', { name: r('cancel') })).toBeDisabled();
  expect(await screen.findByText(r('done'))).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});
