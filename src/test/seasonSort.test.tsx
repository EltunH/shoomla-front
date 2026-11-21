import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// A3-SZ slice S3 behaviour table (docs/inventory/drafts/plantings-season-sort.md, map wiki/prototype/Season Dialogs
// Logic.md §2): the sort modal of a «Sezonlar» block. Mock «Quba Bağı · Alma» (sz-f1-alma, open since 2026-01-01):
// Golden done 25.09.2026, window 09-10..09-25; Fuji not done, window 09-25..10-08 (ended); Gala no window; Rozblov
// window 08-20..12-15 with 2 harvests outside it.
const t = i18n.t.bind(i18n);
const s = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.sortDialog.${key}` as never, options as never) as unknown as string;
type Rendered = ReturnType<typeof renderApp>;

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const dmy = (iso: string) => iso.split('-').reverse().join('.');

async function openPanel(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.plantings);
  await rendered.user.click(
    await screen.findByRole('button', { name: t('plantings.season.manage') }),
  );
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  return { ...rendered, panel };
}

/** The sort row of the first block whose text starts with the variety. */
const row = async (panel: HTMLElement, variety: string) => {
  // The cells run together in the name («Fuji25.09–08.10…»), so no \b after the variety.
  const rows = await within(panel).findAllByRole('button', {
    hidden: true,
    name: new RegExp(`^${variety}(?![A-Za-zəƏ])`),
  });
  return rows[0]!;
};

async function openSort({ user, panel }: Rendered & { panel: HTMLElement }, variety: string) {
  await user.click(await row(panel, variety));
  return screen.findByRole('dialog', { name: `Alma · ${variety}` });
}

const dates = (dialog: HTMLElement) => [
  within(dialog).getByLabelText(s('windowFrom')),
  within(dialog).getByLabelText(s('windowTo')),
];

/** PUT bodies of the window / done writes. */
function track() {
  const calls: { url: string; body: unknown }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== 'PUT') return;
    if (!/harvest-window|\/done$/.test(request.url)) return;
    void request
      .clone()
      .json()
      .then((body) => calls.push({ url: request.url, body }));
  };
  server.events.on('request:start', on);
  return { calls, stop: () => server.events.removeListener('request:start', on) };
}

test('I-1..I-4: a sort row opens «Alma · Fuji» with the row figures (P:14445, P:1010)', async () => {
  const rendered = await openPanel();
  const fuji = await row(rendered.panel, 'Fuji');
  // The row cells: name, window, state, harvest, cost, maya.
  const cells = [...fuji.children].map((cell) => cell.textContent);
  const dialog = await openSort(rendered, 'Fuji');
  // The figures line under the title, exactly the row's cells (P:1010, P:14482).
  expect(dialog.querySelector('p')?.textContent).toBe(
    `${cells[3]} · ${cells[4]} · ${s('maya', { maya: cells[5]! })}`,
  );
});

test('I-5: the warning shows only for a row out of its window or with the window ended (P:1011)', async () => {
  const rendered = await openPanel();
  // Fuji: harvested on 20.10 outside 25.09–08.10, and the window ended (mock Sİ-007).
  let dialog = await openSort(rendered, 'Fuji');
  expect(
    within(dialog).getByText(`${s('warnOut', { count: 1 })} · ${s('warnEnded')}`),
  ).toBeInTheDocument();
  await rendered.user.click(within(dialog).getByRole('button', { name: s('close') }));
  // Golden is done but its harvests after 25.09 are outside 10.09–25.09: the count stays, «pəncərə bitib» does not (P:14437).
  dialog = await openSort(rendered, 'Golden');
  expect(within(dialog).getByText(/^\d+ yığım pəncərədən kənar$/)).toBeInTheDocument();
  await rendered.user.click(within(dialog).getByRole('button', { name: s('close') }));
  // Gala has no window: no warning.
  dialog = await openSort(rendered, 'Gala');
  expect(within(dialog).queryByText(/pəncərə bitib|pəncərədən kənar/)).toBeNull();
});

test('I-6, I-11: the window dates of the season year and the note (P:1012-1016, P:14438)', async () => {
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  expect(dates(dialog).map((input) => (input as HTMLInputElement).value)).toEqual([
    '2026-09-25',
    '2026-10-08',
  ]);
  expect(within(dialog).getByText(s('note'))).toBeInTheDocument();
});

test('I-7, I-8: a changed date saves its MM-DD at once; the same date again saves nothing (P:7296-7300)', async () => {
  const rendered = await openPanel();
  const writes = track();
  try {
    const dialog = await openSort(rendered, 'Fuji');
    fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-09-01' } });
    expect(await screen.findByText(s('windowSaved'))).toBeInTheDocument();
    expect(
      await within(rendered.panel).findByText(
        t('plantings.season.window', { from: '01.09', to: '08.10' }),
      ),
    ).toBeInTheDocument();
    fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-09-01' } });
    await new Promise((resolve) => setTimeout(resolve, 300));
  } finally {
    writes.stop();
  }
  expect(writes.calls).toHaveLength(1);
  expect(writes.calls[0]!.body).toEqual(expect.objectContaining({ from: '09-01', to: '10-08' }));
});

test('I-9: one side cleared is no window: the row says «— təyin edin» (P:7294, P:7297)', async () => {
  const rendered = await openPanel();
  const writes = track();
  try {
    const dialog = await openSort(rendered, 'Fuji');
    fireEvent.change(dates(dialog)[1]!, { target: { value: '' } });
    await waitFor(() => expect(writes.calls).toHaveLength(1));
    const fuji = await row(rendered.panel, 'Fuji');
    await waitFor(() => expect(fuji.textContent).toContain(t('plantings.season.windowUnset')));
    expect(within(dialog).queryByText(s('warnEnded'))).toBeNull();
  } finally {
    writes.stop();
  }
  expect(writes.calls[0]!.body).toEqual(expect.objectContaining({ from: '09-25', to: null }));
});

test('I-14: «Yığım bitdi» marks the sort done today, the modal stays; «Geri al» takes it back (P:7328-7331)', async () => {
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  await rendered.user.click(within(dialog).getByRole('button', { name: s('done') }));
  // The prototype's generic write toast (P:7572), gate G-1.
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(await within(dialog).findByRole('button', { name: s('undo') })).toBeInTheDocument();
  const fuji = await row(rendered.panel, 'Fuji');
  await waitFor(() =>
    expect(fuji.textContent).toContain(t('plantings.season.state.done', { date: dmy(today()) })),
  );
  await rendered.user.click(within(dialog).getByRole('button', { name: s('undo') }));
  expect(await within(dialog).findByRole('button', { name: s('done') })).toBeInTheDocument();
});

test('I-15: a role that cannot write sees the modal without «Yığım bitdi», with read-only dates (Q56 / OQ-35)', async () => {
  const rendered = await openPanel('baxis@shoomla.az');
  const dialog = await openSort(rendered, 'Fuji');
  expect(within(dialog).queryByRole('button', { name: s('done') })).toBeNull();
  for (const input of dates(dialog)) expect(input).toBeDisabled();
});

test('I-13, I-16: «Bağla» and Escape close the modal (P:1020; OQ-18 / OQ-24)', async () => {
  const rendered = await openPanel();
  let dialog = await openSort(rendered, 'Fuji');
  await rendered.user.click(within(dialog).getByRole('button', { name: s('close') }));
  expect(screen.queryByRole('dialog')).toBeNull();
  dialog = await openSort(rendered, 'Fuji');
  await rendered.user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(dialog).not.toBeInTheDocument();
});

test('I-12: «Maya izahatına bax ›» opens Maliyyə › Maya with Xərc-izahat on the sort (P:14486)', async () => {
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  await rendered.user.click(within(dialog).getByRole('button', { name: s('mayaLink') }));
  await waitFor(() => expect(rendered.router.state.location.pathname).toBe(MODULE_PATHS.finance));
  expect(new URLSearchParams(rendered.router.state.location.search).get('tab')).toBe('cost-price');
  expect(new URLSearchParams(rendered.router.state.location.search).get('variety')).toBe(
    'var-f1-fuji',
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  // Xərc-izahat opens on the sort (P:14486 `mySort`).
  expect(
    await screen.findByRole('combobox', { name: t('finance.maya.explain.allVarieties') }),
  ).toHaveValue('Fuji');
});

test('G-2: a saved date does not re-mount its input, so typing digit by digit keeps the focus (P:8482-8484)', async () => {
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  const from = dates(dialog)[0]!;
  from.focus();
  fireEvent.change(from, { target: { value: '2026-01-25' } });
  expect(await screen.findByText(s('windowSaved'))).toBeInTheDocument();
  await waitFor(() =>
    expect(
      within(rendered.panel).getByText(
        t('plantings.season.window', { from: '25.01', to: '08.10' }),
      ),
    ).toBeInTheDocument(),
  );
  expect(from).toBeInTheDocument();
  expect(from).toHaveFocus();
});

test('G-3: a window with one side only shows «— təyin edin» in the muted colour (P:14442)', async () => {
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  fireEvent.change(dates(dialog)[1]!, { target: { value: '' } });
  const fuji = await row(rendered.panel, 'Fuji');
  const cell = await within(fuji).findByText(t('plantings.season.windowUnset'));
  expect(cell).toHaveClass('text-subtle');
});

test('G-5: a sort with figures but no status row opens the modal with no window (P:14423, P:14445)', async () => {
  // The status read lists no variety: Fuji has season figures only (harvested, then removed).
  server.use(
    http.get(`${env.apiBaseUrl}/v1/seasons/:id/status`, () =>
      HttpResponse.json({
        data: {
          readyToClose: false,
          doneCount: 0,
          varietyCount: 0,
          varieties: [],
          parcels: [],
          youngCount: 0,
          youngCostQepik: 0,
        },
      }),
    ),
  );
  const rendered = await openPanel();
  expect(await row(rendered.panel, 'Fuji')).toBeEnabled();
  const dialog = await openSort(rendered, 'Fuji');
  expect(dates(dialog).map((input) => (input as HTMLInputElement).value)).toEqual(['', '']);
});

test('G-6, G-7: the out-of-window count follows the window; a window over new year never ends (P:14429-14437)', async () => {
  const rendered = await openPanel();
  let dialog = await openSort(rendered, 'Rozblov');
  // Widened to the whole year: no harvest is outside it any more.
  fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-01-01' } });
  await waitFor(() => expect(within(dialog).queryByText(/pəncərədən kənar/)).toBeNull());
  await rendered.user.click(within(dialog).getByRole('button', { name: s('close') }));
  dialog = await openSort(rendered, 'Fuji');
  fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-12-01' } });
  fireEvent.change(dates(dialog)[1]!, { target: { value: '2026-01-31' } });
  await waitFor(() =>
    expect(
      within(rendered.panel).getByText(
        t('plantings.season.window', { from: '01.12', to: '31.01' }),
      ),
    ).toBeInTheDocument(),
  );
  expect(within(dialog).queryByText(s('warnEnded'))).toBeNull();
});

test('G-8: a failed window save puts the saved date back in the field', async () => {
  server.use(
    http.put(`${env.apiBaseUrl}/v1/farms/:farmId/varieties/:varietyId/harvest-window`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-09-01' } });
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  await waitFor(() => expect(dates(dialog)[0]).toHaveValue('2026-09-25'));
});

test('G-16: retyping a date back to its old value before the read returns still saves it (P:7298)', async () => {
  const rendered = await openPanel();
  const writes = track();
  try {
    const dialog = await openSort(rendered, 'Fuji');
    // «2» then «5» in the day segment: 09-02, then 09-25 again, faster than the status read.
    fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-09-02' } });
    fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-09-25' } });
    await waitFor(() => expect(writes.calls).toHaveLength(2));
    await waitFor(() =>
      expect(
        within(rendered.panel).getByText(
          t('plantings.season.window', { from: '25.09', to: '08.10' }),
        ),
      ).toBeInTheDocument(),
    );
  } finally {
    writes.stop();
  }
  expect(writes.calls.map((call) => (call.body as { from: string }).from)).toEqual([
    '09-02',
    '09-25',
  ]);
});

test('G-17: a window set in the sort modal reaches the field-work harvest gate (one store, P:7296 → P:17034)', async () => {
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Golden');
  fireEvent.change(dates(dialog)[0]!, { target: { value: '2026-01-01' } });
  fireEvent.change(dates(dialog)[1]!, { target: { value: '2026-01-31' } });
  await waitFor(() =>
    expect(
      within(rendered.panel).getByText(
        t('plantings.season.window', { from: '01.01', to: '31.01' }),
      ),
    ).toBeInTheDocument(),
  );
  await rendered.user.keyboard('{Escape}');
  await rendered.router.navigate(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await rendered.user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  const row = (await screen.findByText('Sİ-012')).closest('tr')!;
  await rendered.user.click(
    within(row).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const complete = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await rendered.user.type(within(complete).getByLabelText(t('fieldWork.complete.kg')), '100');
  expect(
    await within(complete).findByText(/yığım pəncərəsindən kənardır: Golden/),
  ).toBeInTheDocument();
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-26: «Yığım bitdi» is busy while it runs, one POST, usable again after', async () => {
  const puts = recordRequests('POST', /\/harvest-done$/);
  const rendered = await openPanel();
  const dialog = await openSort(rendered, 'Fuji');
  const done = within(dialog).getByRole('button', { name: s('done') });
  const release = holdRequests('post', '/v1/seasons/:id/varieties/:varietyId/harvest-done');
  await slowDoubleClick(done);
  expect(done).toHaveAttribute('aria-busy', 'true');
  // Gate G-1: «Bağla», the maya link and Escape wait for the answer (Q74 a).
  expect(within(dialog).getByRole('button', { name: s('close') })).toBeDisabled();
  expect(within(dialog).getByRole('button', { name: s('mayaLink') })).toBeDisabled();
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(screen.getByRole('dialog', { name: 'Alma · Fuji' })).toBeInTheDocument();
  release();
  expect(await screen.findByText(s('saved'))).toBeInTheDocument();
  expect(puts).toHaveLength(1);
  await waitFor(() =>
    expect(within(dialog).getByRole('button', { name: s('undo') })).toBeEnabled(),
  );
});
