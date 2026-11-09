import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, slowDoubleClick } from './requests';
import { server } from './server';

// A3-PR slice D behaviour table (docs/inventory/drafts/plantings-delete.md, map wiki/prototype/Plantings Loss Replant
// Logic.md §4): «Əkməni sil?». Mock: Şaftalı «1-ci kvartal» (f1k4) Cresthaven is blocked by work entries; Alma
// «1-ci kvartal» (f1k1) Fuji has a loss that a replant fills.
const t = i18n.t.bind(i18n);
const d = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.deleteDialog.${key}` as never, options as never) as unknown as string;

async function openPanel(parcel: string, name: string, tab = '') {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(`${MODULE_PATHS.plantings}?parcel=${parcel}${tab}`);
  const panel = await screen.findByRole('region', { name });
  return { ...rendered, panel };
}

async function askDelete(
  { user, panel }: Awaited<ReturnType<typeof openPanel>>,
  variety: RegExp,
  index = 0,
) {
  await user.click(within(panel).getAllByRole('button', { name: variety })[index]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.delete') }));
  return screen.findByRole('dialog', { name: d('title') });
}

const confirm = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: d('confirm') });

test('I-6: a click on the grey «Sil» shows the block as an error toast and keeps the dialog (P:13565)', async () => {
  const rendered = await openPanel('f1k4', 'Şaftalı · 1-ci kvartal');
  const dialog = await askDelete(rendered, /Cresthaven/);
  const block = await within(dialog).findByText(/iş qeydi var/);
  expect(confirm(dialog)).toHaveAttribute('aria-disabled', 'true');
  await rendered.user.click(confirm(dialog));
  expect(await screen.findByRole('alert')).toHaveTextContent(block.textContent);
  expect(screen.getByRole('dialog', { name: d('title') })).toBeInTheDocument();
});

test('I-7: «İmtina» closes without deleting (P:6941)', async () => {
  const rendered = await openPanel('f1k4', 'Şaftalı · 1-ci kvartal');
  const dialog = await askDelete(rendered, /Cresthaven/);
  await rendered.user.click(within(dialog).getByRole('button', { name: d('cancel') }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(within(rendered.panel).getAllByRole('button', { name: /Cresthaven/ }).length).toBe(1);
});

test('I-8: a plain delete says «Yadda saxlanıldı» and the planting goes (P:13891-13903)', async () => {
  const rendered = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
  // Replant Fuji's loss: the new Fuji planting has no work entries after its date, so it can be deleted.
  const replant = await within(rendered.panel).findAllByRole('button', {
    name: t('plantings.history.replant'),
  });
  await rendered.user.click(replant[0]!);
  const replantDialog = await screen.findByRole('dialog', {
    name: t('plantings.replantDialog.title', { variety: 'Fuji' }),
  });
  await rendered.user.click(
    within(replantDialog).getByRole('button', { name: t('plantings.replantDialog.submit') }),
  );
  await waitFor(() =>
    expect(
      within(rendered.panel).queryAllByRole('button', { name: t('plantings.history.replant') }),
    ).toHaveLength(1),
  );
  await rendered.user.click(
    within(rendered.panel).getByRole('button', { name: t('plantings.panel.tabs.varieties') }),
  );
  const fujis = await within(rendered.panel).findAllByRole('button', { name: /^Fuji/ });
  const dialog = await askDelete(rendered, /^Fuji/, fujis.length - 1);
  await waitFor(() => expect(confirm(dialog)).not.toHaveAttribute('aria-disabled', 'true'));
  await rendered.user.click(confirm(dialog));
  expect(await screen.findByText(d('done'))).toBeInTheDocument();
  // The prototype's generic write toast (P:7572), not a delete-specific text.
  expect(d('done')).toBe('Yadda saxlanıldı');
  // The deleted replant reopens its loss: «Yenidən əkin» is back (P:13897-13901).
  await rendered.user.click(
    within(rendered.panel).getByRole('button', { name: t('plantings.panel.tabs.history') }),
  );
  await waitFor(() =>
    expect(
      within(rendered.panel).queryAllByRole('button', { name: t('plantings.history.replant') }),
    ).toHaveLength(2),
  );
});

/** Replant Fuji's loss on f1k1 so a plain (not blocked) Fuji planting exists, then ask to delete it. */
async function plainDelete() {
  const rendered = await openPanel('f1k1', 'Alma · 1-ci kvartal', '&tab=history');
  const replant = await within(rendered.panel).findAllByRole('button', {
    name: t('plantings.history.replant'),
  });
  await rendered.user.click(replant[0]!);
  const replantDialog = await screen.findByRole('dialog', {
    name: t('plantings.replantDialog.title', { variety: 'Fuji' }),
  });
  await rendered.user.click(
    within(replantDialog).getByRole('button', { name: t('plantings.replantDialog.submit') }),
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await rendered.user.click(
    within(rendered.panel).getByRole('button', { name: t('plantings.panel.tabs.varieties') }),
  );
  const fujis = await within(rendered.panel).findAllByRole('button', { name: /^Fuji/ });
  const dialog = await askDelete(rendered, /^Fuji/, fujis.length - 1);
  await waitFor(() => expect(confirm(dialog)).not.toHaveAttribute('aria-disabled', 'true'));
  return { ...rendered, dialog };
}

test('G-1: a double click on a plain «Sil» deletes once, one toast (P:13891)', async () => {
  const deletes: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'DELETE' && request.url.includes('/plantings/'))
      deletes.push(request.url);
  };
  server.events.on('request:start', on);
  try {
    const { dialog } = await plainDelete();
    // Two clicks before React re-renders, as a fast double click in a browser.
    fireEvent.click(confirm(dialog));
    fireEvent.click(confirm(dialog));
    expect(await screen.findByText(d('done'))).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.queryByText(t('common.errors.notFound'))).toBeNull();
  } finally {
    server.events.removeListener('request:start', on);
  }
  expect(deletes).toHaveLength(1);
});

test('G-1 on a slow machine: a second «Sil» while the delete is in flight sends nothing (2026-11-09)', async () => {
  const deletes: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'DELETE' && request.url.includes('/plantings/'))
      deletes.push(request.url);
  };
  server.events.on('request:start', on);
  try {
    const { dialog } = await plainDelete();
    // Every clock read is 500 ms later: the clicks are further apart than any time window.
    let now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 500));
    try {
      fireEvent.click(confirm(dialog));
      fireEvent.click(confirm(dialog));
    } finally {
      clock.mockRestore();
    }
    expect(await screen.findByText(d('done'))).toBeInTheDocument();
  } finally {
    server.events.removeListener('request:start', on);
  }
  expect(deletes).toHaveLength(1);
});

test('G-3: a planting with seasons and no work entries shows the seasons note (P:6935-6937)', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f2k2`);
  const panel = await screen.findByRole('region', { name: 'Üzüm · 2-ci parsel' });
  await user.click(within(panel).getAllByRole('button', { name: /Bayanşirə/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.delete') }));
  const dialog = await screen.findByRole('dialog', { name: d('title') });
  expect(await within(dialog).findByText(d('seasons', { count: 3 }))).toBeInTheDocument();
  expect(confirm(dialog)).not.toHaveAttribute('aria-disabled', 'true');
});

test('G-4: the block names the newest work entries first (P:13561-13563)', async () => {
  const rendered = await openPanel('f1k4', 'Şaftalı · 1-ci kvartal');
  const dialog = await askDelete(rendered, /Cresthaven/);
  const block = await within(dialog).findByText(/iş qeydi var/);
  const newest = db.workEntries
    .filter((entry) => entry.parcelId === 'f1k4' && entry.status !== 'CANCELLED')
    .toSorted((a, b) => b.businessDate.localeCompare(a.businessDate))[0]!;
  expect(block.textContent).toContain(`(${newest.docNo}`);
});

test('G-10: a failed check shows its error and keeps «Sil» grey', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/plantings/:id/delete-check`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const rendered = await openPanel('f1k4', 'Şaftalı · 1-ci kvartal');
  const dialog = await askDelete(rendered, /Cresthaven/);
  expect(
    await within(dialog).findByText(t('common.errors.generic'), {}, { timeout: 8000 }),
  ).toBeInTheDocument();
  expect(confirm(dialog)).toHaveAttribute('aria-disabled', 'true');
});

test('G-2 (round 2): the overlay is the `.agri-modal-card` one, rgba(15,23,42,.44) (P:6928)', async () => {
  const rendered = await openPanel('f1k4', 'Şaftalı · 1-ci kvartal');
  const dialog = await askDelete(rendered, /Cresthaven/);
  expect(dialog.parentElement).toHaveClass('bg-overlay-agri');
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

test('S4 RB-20: «Sil» shows the spinner while the delete runs', async () => {
  const { dialog } = await plainDelete();
  const release = holdRequests('delete', '/v1/plantings/:id');
  await slowDoubleClick(confirm(dialog));
  expect(confirm(dialog)).toHaveAttribute('aria-busy', 'true');
  expect(confirm(dialog).querySelector('[data-spinner]')).not.toBeNull();
  release();
  expect(await screen.findByText(d('done'))).toBeInTheDocument();
});
