import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney, formatWeight } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

// A3-SZ slice S1 behaviour table (docs/inventory/drafts/plantings-season-close.md, map wiki/prototype/Season Dialogs
// Logic.md §3): the close dialog shows the backend's six checks on open (AN-140). Mock «Quba Bağı · Alma» (sz-f1-alma,
// open since 2026-01-01): 6 t harvest, 2 168 ₼ cost on parcels with no harvest, Fuji / Gala / Rozblov not done, 9
// pending work entries, sales GS-001 / GS-002 without a lot (GS-005 void), carry 415 ₼, sales 3,7 t under the harvest.
const t = i18n.t.bind(i18n);
const c = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.closeDialog.${key}` as never, options as never) as unknown as string;
type User = ReturnType<typeof renderApp>['user'];

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

async function openClose(name = 'Quba Bağı · Alma', index = 0) {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await rendered.user.click(
    await screen.findByRole('button', { name: t('plantings.season.manage') }),
  );
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  const buttons = await within(panel).findAllByRole('button', {
    name: t('plantings.season.close'),
  });
  await rendered.user.click(buttons[index]!);
  const dialog = await screen.findByRole('dialog', { name: c('title', { name }) });
  return { ...rendered, dialog, panel };
}

/** The check lines: «✓ text» / «! text». */
const checks = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole('listitem')
    .map((item) => item.textContent.replace(/[ \t\n]+/g, ' ').trim());

const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: c('submit') });
const endInput = (dialog: HTMLElement) => within(dialog).getByLabelText(c('endOn'));

async function setEnd(user: User, dialog: HTMLElement, value: string) {
  await user.clear(endInput(dialog));
  if (value) await user.type(endInput(dialog), value);
}

test('I-3..I-10: the six checks show on open, before any save (P:14490-14503, PL-07)', async () => {
  const { dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  expect(checks(dialog)).toEqual([
    `✓ ${c('checks.harvestOk', { weight: formatWeight(6_000_000), noHarvest: c('checks.noHarvestCost', { cost: formatMoney(216_800), ...BASE_TERMS }) })}`,
    `! ${c('checks.varietiesOpen', { names: 'Fuji, Gala, Rozblov' })}`,
    `! ${c('checks.workOpen', { count: 9, list: 'Sİ-012 · Məhsul yığımı · 27.10.2026; Sİ-014 · Dərmanlama · 27.10.2026; Sİ-015 · Budama · 27.10.2026', more: ' …' })} ${c('checks.workLink')}`,
    `✓ ${c('checks.salesOk')}`,
    `✓ ${c('checks.carry', { cost: formatMoney(41_500) })}`,
    `✓ ${c('checks.denominatorOk')}`,
  ]);
  // Amber checks: the reason is asked and the save is grey until it holds 3 characters.
  expect(within(dialog).getByLabelText(c('reason'))).toBeInTheDocument();
  expect(save(dialog)).toBeDisabled();
});

test('I-14, I-17: reason «ab» keeps the save grey, «abc» turns it on; the save closes the season (P:14505, P:7306)', async () => {
  const { user, dialog, panel } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await user.type(within(dialog).getByLabelText(c('reason')), 'ab');
  expect(save(dialog)).toBeDisabled();
  await user.type(within(dialog).getByLabelText(c('reason')), 'c');
  await waitFor(() => expect(save(dialog)).toBeEnabled());
  await user.click(save(dialog));
  expect(await screen.findByText(c('done'))).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(
    await within(panel).findByRole('button', {
      name: `▸ ${t('plantings.season.archive', { count: 2 })}`,
    }),
  ).toBeInTheDocument();
});

test('I-11..I-13: «Son tarix» has no min / max; empty, before-start and future dates show their error and grey the save (P:14504, P:14508)', async () => {
  const { user, dialog } = await openClose();
  expect(endInput(dialog)).toHaveValue(today());
  expect(endInput(dialog)).not.toHaveAttribute('min');
  expect(endInput(dialog)).not.toHaveAttribute('max');
  expect(within(dialog).getByText(c('nextOpens')).lastElementChild?.textContent).toMatch(/→$/);
  await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
  for (const [value, message] of [
    ['', c('endEmpty')],
    ['2025-06-01', c('endBeforeStart', { start: '01.01.2026' })],
    ['2099-01-01', c('endInFuture')],
  ] as const) {
    await setEnd(user, dialog, value);
    expect(within(dialog).getByText(message)).toBeInTheDocument();
    expect(within(dialog).getByText(c('nextOpens')).lastElementChild).toHaveTextContent('—');
    expect(save(dialog)).toBeDisabled();
  }
});

test('I-8: the late-sales check follows the end date (P:14495-14498)', async () => {
  const { user, dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await setEnd(user, dialog, '2026-01-01');
  await waitFor(() =>
    expect(checks(dialog)[3]).toBe(
      `! ${c('checks.salesLate', {
        date: '01.01.2026',
        // GS-005 is void: not counted.
        count: 2,
        list: `GS-001 · Alma — Golden ${formatWeight(1_200_000)} · 20.09.2026; GS-002 · Alma — Golden ${formatWeight(2_000_000)} · 25.09.2026`,
        more: '',
      })}`,
    ),
  );
});

test('I-4, I-10, I-14: no harvest with or without cost, sales over harvest; all ok asks no reason (P:14492, P:14501)', async () => {
  const answer = (over: Record<string, unknown>) =>
    server.use(
      http.get(`${env.apiBaseUrl}/v1/seasons/:id/close-checks`, () =>
        HttpResponse.json({
          data: {
            harvest: { ok: true, harvestGram: 15_000, noHarvestCostQepik: 0, seasonCostQepik: 0 },
            varieties: { ok: true, unfinished: [] },
            openWork: { ok: true, count: 0, entries: [] },
            lateSales: { ok: true, count: 0, sales: [] },
            carry: null,
            denominator: { ok: true, harvestGram: 15_000, saleGram: 0 },
            ...over,
          },
        }),
      ),
    );
  answer({});
  const { dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(5));
  expect(checks(dialog)[0]).toBe(
    `✓ ${c('checks.harvestOk', { weight: formatWeight(15_000), noHarvest: '' })}`,
  );
  expect(within(dialog).queryByLabelText(c('reason'))).toBeNull();
  await waitFor(() => expect(save(dialog)).toBeEnabled());
});

test('I-4, I-10: the not-ok harvest and denominator texts (P:14492, P:14501)', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/seasons/:id/close-checks`, () =>
      HttpResponse.json({
        data: {
          harvest: { ok: false, harvestGram: 0, noHarvestCostQepik: 0, seasonCostQepik: 116_000 },
          varieties: { ok: true, unfinished: [] },
          openWork: { ok: true, count: 0, entries: [] },
          lateSales: { ok: true, count: 0, sales: [] },
          carry: null,
          denominator: { ok: false, harvestGram: 15_000, saleGram: 4_716_000 },
        },
      }),
    ),
  );
  const { dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(5));
  expect(checks(dialog)[0]).toBe(
    `! ${c('checks.harvestNoneCost', { cost: formatMoney(116_000) })}`,
  );
  expect(checks(dialog)[4]).toBe(
    `! ${c('checks.denominatorOver', { harvest: formatWeight(15_000), sold: formatWeight(4_716_000) })}`,
  );
});

test('I-4: no harvest and no cost (P:14492)', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/seasons/:id/close-checks`, () =>
      HttpResponse.json({
        data: {
          harvest: { ok: false, harvestGram: 0, noHarvestCostQepik: 0, seasonCostQepik: 0 },
          varieties: { ok: true, unfinished: [] },
          openWork: { ok: true, count: 0, entries: [] },
          lateSales: { ok: true, count: 0, sales: [] },
          carry: null,
          denominator: { ok: true, harvestGram: 0, saleGram: 0 },
        },
      }),
    ),
  );
  const { dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)[0]).toBe(`! ${c('checks.harvestNone')}`));
});

test('I-19: Escape closes the dialog and nothing is saved (OQ-18 / OQ-24)', async () => {
  const { user, dialog } = await openClose();
  const before = db.seasons.filter((season) => season.status === 'CLOSED').length;
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(db.seasons.filter((season) => season.status === 'CLOSED')).toHaveLength(before);
});

test('I-8, I-13: a date cleared after one with late sales keeps the dialog; the late check reads ok (P:14495)', async () => {
  // The answer for «no date» comes late, as in the browser, so the last answer (with late sales) is still held.
  server.use(
    http.get(`${env.apiBaseUrl}/v1/seasons/:id/close-checks`, async ({ request }) => {
      if (!new URL(request.url).searchParams.has('endOn')) await delay(300);
      return undefined;
    }),
  );
  const { user, dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await setEnd(user, dialog, '2026-01-01');
  await waitFor(() => expect(checks(dialog)[3]).toMatch(/^! /));
  await setEnd(user, dialog, '');
  expect(
    screen.getByRole('dialog', { name: c('title', { name: 'Quba Bağı · Alma' }) }),
  ).toBeInTheDocument();
  expect(within(dialog).getByText(c('endEmpty'))).toBeInTheDocument();
  expect(checks(dialog)[3]).toBe(`✓ ${c('checks.salesOk')}`);
});

// ---- Gate round 1 (docs/inventory/gates/plantings-season-close.md) ----

test('G-2: a double click on a valid save closes the season once and says «Sezon bağlandı» (P:14510)', async () => {
  const posts: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.includes('/close')) posts.push(request.url);
  };
  server.events.on('request:start', onRequest);
  try {
    const { user, dialog } = await openClose();
    await waitFor(() => expect(checks(dialog)).toHaveLength(6));
    await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    await user.dblClick(save(dialog));
    expect(await screen.findByText(c('done'))).toBeInTheDocument();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
  expect(posts).toHaveLength(1);
});

test('G-2 on a slow machine: a second submit while the first is still in flight sends nothing (hook run 2026-11-09 sent two)', async () => {
  const posts: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.includes('/close')) posts.push(request.url);
  };
  server.events.on('request:start', onRequest);
  // Every clock read is 500 ms later: a busy machine, where the two clicks are further apart than any time window.
  let now = Date.now();
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 500));
  try {
    const { user, dialog } = await openClose();
    await waitFor(() => expect(checks(dialog)).toHaveLength(6));
    await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
    await waitFor(() => expect(save(dialog)).toBeEnabled());
    const form = save(dialog).closest('dialog, [role="dialog"]')!.querySelector('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(await screen.findByText(c('done'))).toBeInTheDocument();
  } finally {
    clock.mockRestore();
    server.events.removeListener('request:start', onRequest);
  }
  expect(posts).toHaveLength(1);
});

test('G-3: money in the checks is whole manat (P:14492, P:14499 fmt(Math.round))', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/seasons/:id/close-checks`, () =>
      HttpResponse.json({
        data: {
          harvest: {
            ok: true,
            harvestGram: 15_000,
            noHarvestCostQepik: 216_840,
            seasonCostQepik: 0,
          },
          varieties: { ok: true, unfinished: [] },
          openWork: { ok: true, count: 0, entries: [] },
          lateSales: { ok: true, count: 0, sales: [], endOn: null },
          carry: { costQepik: 41_551 },
          denominator: { ok: true, harvestGram: 15_000, saleGram: 0 },
        },
      }),
    ),
  );
  const { dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  expect(checks(dialog)[0]).toContain(formatMoney(216_800));
  expect(checks(dialog)[4]).toContain(formatMoney(41_600));
});

test('G-6: «İlk qeydi aç» opens the work entry over Əkmələr, the page stays (P:14494)', async () => {
  const { user, dialog, router } = await openClose();
  await user.click(await within(dialog).findByRole('button', { name: c('checks.workLink') }));
  expect(await screen.findByRole('dialog', { name: /Sİ-012/ })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.plantings);
});

test('G-12: after a close the blocks keep the product order (P:14420)', async () => {
  const { user, dialog, panel } = await openClose();
  const names = () =>
    within(panel)
      .getAllByRole('button', { name: /Quba Bağı · /, hidden: true })
      .map((button) => button.textContent.replace(/^[▾▸]s*/, ''));
  const before = names();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
  await waitFor(() => expect(save(dialog)).toBeEnabled());
  await user.click(save(dialog));
  await screen.findByText(c('done'));
  await waitFor(() => expect(names()).toEqual(before));
});

// ---- Gate round 2, closed by the builder (docs/inventory/gates/plantings-season-close.closeout.md) ----

test('G-14: a failed field-work read on «İlk qeydi aç» says so and closes; «Sezonu bağla» works again', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/task-types`, () =>
      HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
    ),
  );
  const { user, dialog, panel } = await openClose();
  await user.click(await within(dialog).findByRole('button', { name: c('checks.workLink') }));
  // The read is retried before it fails; then the error toast shows and every dialog is gone.
  expect(await screen.findByRole('alert', {}, { timeout: 12_000 })).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
  const [again] = within(panel).getAllByRole('button', { name: t('plantings.season.close') });
  await user.click(again!);
  expect(
    await screen.findByRole('dialog', { name: c('title', { name: 'Quba Bağı · Alma' }) }),
  ).toBeInTheDocument();
}, 25_000);

test('G-13: the work entry opened over Əkmələr has «Tamamla», which opens the complete dialog there (P:4635, P:15378)', async () => {
  const { user, dialog, router } = await openClose();
  await user.click(await within(dialog).findByRole('button', { name: c('checks.workLink') }));
  const detail = await screen.findByRole('dialog', { name: /Sİ-012/ });
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.journal.complete') }));
  expect(
    await screen.findByRole('dialog', { name: t('fieldWork.complete.title') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.plantings);
});

test('G-1b: the card scrolls as a whole, title and buttons with it (P:1030 overflow:auto)', async () => {
  const { dialog } = await openClose();
  expect(dialog.className.split(' ')).toContain('overflow-y-auto');
  expect(dialog.querySelector('.overflow-y-auto')).toBeNull();
});

// S4 (owner rule 2026-11-09): «Ləğv» is now locked while the close runs, so the outcome is always said in the dialog's flow.
test('G-1 (reopen gate): «Ləğv» is locked while the close is pending; it still says «Sezon bağlandı»', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/seasons/:id/close`, async () => {
      await delay(400);
      return undefined;
    }),
  );
  const { user, dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
  await waitFor(() => expect(save(dialog)).toBeEnabled());
  await user.click(save(dialog));
  expect(within(dialog).getByRole('button', { name: c('cancel') })).toBeDisabled();
  expect(await screen.findByText(c('done'))).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-19: «Sezonu bağla» is busy and the dialog cannot be cancelled while it runs; one POST', async () => {
  const posts = recordRequests('POST', /\/close$/);
  const { user, dialog } = await openClose();
  await waitFor(() => expect(checks(dialog)).toHaveLength(6));
  await user.type(within(dialog).getByLabelText(c('reason')), 'abc');
  await waitFor(() => expect(save(dialog)).toBeEnabled());
  await slowDoubleClick(save(dialog));
  expect(save(dialog)).toHaveAttribute('aria-busy', 'true');
  expect(within(dialog).getByRole('button', { name: c('cancel') })).toBeDisabled();
  // Gate G-6: the work link would leave the dialog mid-close.
  for (const link of within(dialog).getAllByRole('button', { name: c('checks.workLink') })) {
    expect(link).toBeDisabled();
  }
  expect(await screen.findByText(c('done'))).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});
