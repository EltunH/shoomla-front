// Group NT, slice NTF (docs/inventory/drafts/nt-gate-nits.md NT-34 .. NT-38, «NTF build»): the nits of the NT group
// gate (docs/inventory/gates/nt-group.md G-1 .. G-3). NT-34: the Tənzimləmələr view-only note has the shell banner frame
// (P:286; the prototype shows that banner on the tab, P:16791). NT-35: a «Baxır» reader of Xəbərdarlıqlar gets the same
// banner (P:16791 `!_cwCur`, P:7867-7868). NT-36 .. NT-38: a kvartal edit, the journal import and the opening stock
// import answer on the write, not after every refetch (TanStack awaits the promise `onSettled` / `onSuccess` returns).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
/** Well under the held read: the answer must not wait for it. */
const SOON = { timeout: 3000 };

/** The P:286 frame of the shared `Callout` tone `readOnly` (as `nt1ReadOnlyBanner.test.tsx`). */
function expectShellBanner(text: HTMLElement) {
  const banner = text.parentElement!;
  for (const name of [
    'items-center',
    'px-3',
    'py-[9px]',
    'border-border',
    'bg-canvas',
    'text-ink-3',
    '-mt-1.5',
    'mb-[14px]',
  ])
    expect(banner).toHaveClass(name);
  expect(banner).not.toHaveClass('items-start');
  expect(banner.querySelector('svg')).toHaveClass('size-[15px]', 'text-muted');
}

test('NT-34 (G-1): baxis@ on Reyestr › Tənzimləmələr: the settings note (Q468 a text) has the P:286 frame', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('baxis@shoomla.az');
  renderApp(ROUTES.registryTab('config'));
  expectShellBanner(await screen.findByText(t('registry.settings.readOnly'), {}, SOON));
});

describe('NT-35 (G-2): Xəbərdarlıqlar', () => {
  test.each(['baxis@shoomla.az', 'muhasib@shoomla.az'])(
    '%s («Baxır») sees the read-only banner',
    async (email) => {
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs(email);
      renderApp(MODULE_PATHS.alerts);
      expectShellBanner(await screen.findByText(t('common.readOnlyRole'), {}, { timeout: 10_000 }));
    },
  );

  test.each(['sahib@shoomla.az', 'menecer@shoomla.az'])(
    '%s («Tam») sees no banner',
    async (email) => {
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs(email);
      renderApp(MODULE_PATHS.alerts);
      expect(await screen.findByRole('group', { name: t('alerts.chipsLabel') })).toBeVisible();
      expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
    },
  );
});

/** «2-ci kvartal» (f1k2) › «Redaktə», «Cərgə arası» + `bump`, three «Növbəti», «Yadda saxla» (gate NT W gap). */
async function saveParcelEdit(bump: number, held = '/v1/varieties') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  const { user } = renderApp(ROUTES.parcel('f1k2'));
  await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  const spacing = within(drawer).getByLabelText(t('land.wizard.rowSpacing'), { exact: false });
  const before = (spacing as HTMLInputElement).value;
  await user.clear(spacing);
  await user.type(spacing, String(Number(before.replace(',', '.')) + bump).replace('.', ','));
  const primary = async (key: ParseKeys) => {
    const button = within(drawer).getByRole('button', { name: t(key) });
    await waitFor(() => expect(button).toBeEnabled());
    await new Promise((resolve) => setTimeout(resolve, 450));
    await user.click(button);
  };
  await primary('land.wizard.next');
  await primary('land.wizard.next');
  await primary('land.wizard.next');
  // From here `held` does not answer: the plantings' sort list (`['plantings', farmId]`) or the parcel's own detail.
  const release = holdRequests('get', held);
  await primary('common.actions.save');
  return { drawer, release };
}

describe('NT-36 (G-3): the kvartal edit answers without waiting for the plantings read', () => {
  test('a refused save shows its text while `GET /v1/varieties` is held', async () => {
    server.use(
      http.patch(`${v1}/parcels/:id`, () =>
        apiError(
          422,
          'VALIDATION',
          'Contract yearly amount would pass what the register can hold',
          {
            rule: '3.4.5-amount',
            details: { field: 'sectionGapCm' },
          },
        ),
      ),
    );
    const { drawer, release } = await saveParcelEdit(0.1);
    try {
      expect(
        await within(drawer).findByText(t('land.errors.geometryAmount', BASE_TERMS), {}, SOON),
      ).toBeInTheDocument();
    } finally {
      release();
    }
  });

  test('a saved edit closes the drawer while `GET /v1/varieties` is held', async () => {
    const { release } = await saveParcelEdit(0);
    try {
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), SOON);
    } finally {
      release();
    }
  });

  test('guard: the parcel detail is still awaited (the wizard reopens on its fresh token): held, the drawer stays', async () => {
    const { drawer, release } = await saveParcelEdit(0, '/v1/parcels/f1k2');
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      expect(drawer).toBeInTheDocument();
    } finally {
      release();
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), SOON);
  });
});

async function openImport(path: string, label: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  const view = renderApp(path);
  await view.user.click(await screen.findByRole('button', { name: label }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  return { ...view, dialog, paste };
}

async function writeHeld(dialog: HTMLElement, held: string, rows: number) {
  await within(dialog).findByText(
    t('importModal.counts', { new: rows, unchanged: 0, error: 0 }),
    {},
    { timeout: 6000 },
  );
  const save = within(dialog).getByRole('button', { name: /^Yaz — / });
  await waitFor(() => expect(save).toBeEnabled());
  const release = holdRequests('get', held);
  fireEvent.click(save);
  return release;
}

test('NT-37 (G-3): the journal import toasts and closes while the journal read is held', async () => {
  const { dialog, paste } = await openImport(MODULE_PATHS.fieldWork, 'İmport');
  paste(
    [
      'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd',
      '21.08.2026;Budama;Alma bağı · 1-ci kvartal;;;;',
    ].join('\n'),
  );
  const release = await writeHeld(dialog, '/v1/work-entries', 1);
  try {
    expect(await screen.findByText('İmport: 1 yeni, 0 ötürüldü', {}, SOON)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), SOON);
  } finally {
    release();
  }
});

test('NT-38 (G-3): the opening stock import toasts and closes while the stock read is held', async () => {
  const { dialog, paste } = await openImport(MODULE_PATHS.materials, t('materials.import.label'));
  // Two rows: the toast text differs from NT-37's (the toaster outlives a test).
  paste('Material;Miqdar;Qiymət (₼/vahid);Qeyd\nAnker;2\nParsinka (stolba);1');
  const release = await writeHeld(dialog, '/v1/materials/stock', 2);
  try {
    expect(
      await screen.findByText(t('materials.import.done', { created: 2, skipped: 0 }), {}, SOON),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), SOON);
  } finally {
    release();
  }
});
