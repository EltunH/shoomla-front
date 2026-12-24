// Backend sync, code review parts D and E (docs/backend/sync-2026-12/bs1-notes.md), everything outside finance.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { onTestFinished } from 'vitest';
import { wordsOf } from '@/features/alerts/alertText';
import { defaultAccess, type FarmAccess } from '@/features/auth';
import {
  useForwardLockDateMutation,
  useSetLockDateMutation,
} from '@/features/farm-scope/api/farmSettings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { fieldWorkPermissions } from '@/features/field-work/permissions';
import { useFieldMoveMutation } from '@/features/materials/api/useMaterialsMutations';
import { useUpdatePartyMutation } from '@/features/registry/api/usePartyMutations';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { roleMatrixOf } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES, type ModuleId } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const OPERATOR = 'operator@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const NEWER = '2027-01-01T00:00:00.000Z';

function setLevel(role: string, module: ModuleId, level: 'NONE' | 'VIEW' | 'FULL') {
  roleMatrixOf('f1').find((item) => item.role === role)!.modules[module] = level;
}
function open(path: string, email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(path);
}
/** The JSON bodies of the matching requests, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    void request
      .clone()
      .json()
      .then((body: Record<string, unknown>) => seen.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
async function openJournal(email = SAHIB) {
  const app = open(MODULE_PATHS.fieldWork, email);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}
async function openComplete(docNo: string, email = SAHIB) {
  const app = await openJournal(email);
  await app.user.click(
    within(screen.getByText(docNo).closest('tr')!).getByRole('button', {
      name: t('fieldWork.journal.complete'),
    }),
  );
  const dialog = within(await screen.findByRole('dialog', { name: t('fieldWork.complete.title') }));
  return { ...app, dialog };
}

describe('D1: an old shortage does not shut the completion', () => {
  const litresOf = (body: Record<string, unknown>) =>
    (body.fuel as { litresMilli?: number } | undefined)?.litresMilli;

  test('the same litres typed again are asked again, and fuel bought meanwhile clears the shortage', async () => {
    const asked = bodiesOf('POST', /\/complete-preview$/);
    const { dialog } = await openComplete('Sİ-011');
    const litres = await dialog.findByLabelText(t('fieldWork.machine.fuel'), { exact: false });
    const type = (value: string) => fireEvent.change(litres, { target: { value } });
    const times = () => asked.filter((body) => litresOf(body) === 600_000).length;
    type('600');
    expect(await dialog.findByText(t('fieldWork.machine.fuelOver'))).toBeVisible();
    type('20');
    await waitFor(() => expect(dialog.queryByText(t('fieldWork.machine.fuelOver'))).toBeNull());
    const purchase = db.fuelMoves.find((item) => item.kind === 'PURCHASE' && item.farmId === 'f1')!;
    db.fuelMoves.push({ ...purchase, id: 'fm-new', docNo: 'YN-900', litresMilli: 900_000 });
    const before = times();
    type('600');
    await waitFor(() => expect(times()).toBe(before + 1));
  });
  // The save under a shown shortage: `fieldWork.test.tsx`, «fuel over the tank balance is refused by the backend».
});

describe('D2: «Toplu qiymət» drops no typed price', () => {
  test.each([
    ['1 200', 'materials.bulkPrice.priceInvalid'],
    ['2,5₼', 'materials.bulkPrice.priceInvalid'],
    ['0', 'materials.bulkPrice.priceInvalid'],
    ['0,004', 'validation.moneyDecimals'],
  ] as const)('«%s» is an error on its field, nothing is sent', async (wrong, text) => {
    const sent = bodiesOf('POST', /\/price-overrides$/);
    const { user } = open(MODULE_PATHS.materials);
    await user.click(
      await screen.findByRole('button', { name: t('materials.stock.bulkPriceButton') }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    const inputs = await dialog.findAllByRole('textbox');
    const save = dialog.getByRole('button', { name: t('materials.bulkPrice.save') });
    // The last batch is not a locked one in the seed.
    fireEvent.change(inputs.at(-1)!, { target: { value: '3' } });
    fireEvent.change(inputs.at(0)!, { target: { value: wrong } });
    await user.click(save);
    expect(save).toBeDisabled();
    expect(await dialog.findByText(t(text))).toBeVisible();
    expect(inputs.at(0)).toBeInvalid();
    expect(inputs.at(-1)).toBeValid();
    expect(sent).toHaveLength(0);
    // Emptied, the row is left out and the other price goes.
    fireEvent.change(inputs.at(0)!, { target: { value: '' } });
    expect(dialog.queryByText(t(text))).toBeNull();
    await user.click(save);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.items).toEqual([expect.objectContaining({ unitPrice: 300 })]);
  });
});

describe('D3 .. D5: links and reads only with the right', () => {
  test('D3: the lakes card has no link for the Mühasib (irrigation «Görmür»)', async () => {
    open(MODULE_PATHS.orchards, MUHASIB);
    expect(await screen.findByText(t('land.lakes.title'))).toBeVisible();
    expect(screen.queryByRole('link', { name: t('land.lakes.link') })).toBeNull();
  });

  test('D4: the dashboard cards of a closed module are no links', async () => {
    setLevel('VIEWER', 'finance', 'NONE');
    setLevel('VIEWER', 'fieldWork', 'NONE');
    setLevel('VIEWER', 'machinery', 'NONE');
    // The mock's summary reads its own finance route for the money, closed at «Görmür»; the cards stand without it.
    roleMatrixOf('f1')
      .find((item) => item.role === 'VIEWER')!
      .toggles.forEach((item) => (item.on = false));
    open(MODULE_PATHS.dashboard, BAXIS);
    expect(await screen.findByText(t('dashboard.debts.receivable'))).toBeVisible();
    expect(await screen.findByText(t('dashboard.hero.cash'))).toBeVisible();
    expect(await screen.findByText(t('dashboard.signals.overdue'))).toBeVisible();
    const to = [...document.querySelectorAll('main a')].map((link) => link.getAttribute('href'));
    expect(to.filter((href) => /^\/(finance|field-work|machinery)/.test(href ?? ''))).toEqual([]);
  });

  test('D5: a fuel movement does not ask for the work entry without the field-work right', async () => {
    const issue = db.fuelMoves.find((item) => item.farmId === 'f1' && item.workEntryId)!;
    setLevel('VIEWER', 'fieldWork', 'NONE');
    const reads = recordRequests('GET', `/work-entries/${issue.workEntryId!}`);
    const { user } = open('/machinery?tab=fuel', BAXIS);
    await user.click(await screen.findByRole('button', { name: new RegExp(`^${issue.docNo}\\D`) }));
    const detail = await screen.findByRole('dialog', {
      name: t('machinery.fuel.detail.title', { docNo: issue.docNo }),
    });
    const label = await within(detail).findByText(t('machinery.fuel.detail.workEntry'));
    expect(label.nextElementSibling).toHaveTextContent('—');
    expect(reads).toHaveLength(0);
  });
});

describe('D6: the other modules read again', () => {
  function hook<T>(use: () => T) {
    server.use(
      http.all(`${v1}/*`, () =>
        HttpResponse.json({ error: { code: 'STALE_UPDATE', message: 'x' } }, { status: 409 }),
      ),
    );
    const client = createQueryClient();
    for (const root of ['finance', 'materials', 'land']) client.setQueryData([root, 'x'], 1);
    signInAs(SAHIB);
    const { result } = renderHook(use, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    return {
      result,
      isOld: (root: string) => client.getQueryState([root, 'x'])!.isInvalidated,
    };
  }

  test('a party edit reads finance again', async () => {
    const { result, isOld } = hook(() => useUpdatePartyMutation('f1'));
    act(() => result.current.mutate({ id: 'p', body: {} as never }));
    await waitFor(() => expect(isOld('finance')).toBe(true));
  });
  test.each([
    ['set', useSetLockDateMutation],
    ['forward', useForwardLockDateMutation],
  ] as const)('a lock date (%s) reads the materials again', async (_name, use) => {
    const { result, isOld } = hook(use as () => { mutate: (body: never) => void });
    act(() => result.current.mutate({} as never));
    await waitFor(() => expect(isOld('materials')).toBe(true));
  });
  test('a field material write reads the kvartal again', async () => {
    const { result, isOld } = hook(() => useFieldMoveMutation('f1', 'RETURN'));
    act(() => result.current.mutate({ id: 'm', quantityMilli: 1 }));
    await waitFor(() => expect(isOld('land')).toBe(true));
  });

  test('a catalogue import reads the alerts and the audit journal again', async () => {
    const { user, queryClient } = open(ROUTES.registryTab('tasks'));
    await user.click(await screen.findByRole('button', { name: 'İmport' }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.change(dialog.getByRole('textbox'), {
      target: { value: 'Ad;Vahid;Norma (adambaşı/gün)\r\nBS4 yoxlama işi;cərgə;8' },
    });
    const save = dialog.getByRole('button', { name: /^Yaz — / });
    await waitFor(() => expect(save).toBeEnabled(), { timeout: 6000 });
    for (const root of ['alerts', 'audit']) queryClient.setQueryData([root, 'x'], 1);
    await user.click(save);
    await waitFor(() =>
      expect(
        ['alerts', 'audit'].map((root) => queryClient.getQueryState([root, 'x'])!.isInvalidated),
      ).toEqual([true, true]),
    );
  });
});

describe('E2: the water fact only for the system Sahib and Menecer (work-entry.service.ts:418-421)', () => {
  const raised = (role: string): FarmAccess => ({
    ...defaultAccess('MANAGER', 'f1'),
    role,
  });
  test.each([
    ['OWNER', true],
    ['MANAGER', true],
    ['AGRONOMIST', false],
    ['VIEWER', false],
    ['0b9c8d1e-0000-4000-8000-000000000001', false],
  ])('%s at field work «Tam»: %s', (role, want) => {
    const rights = fieldWorkPermissions([raised(role)]);
    expect(rights.canPlan).toBe(true);
    expect(rights.canWriteWater).toBe(want);
  });
  test('a Menecer on one farm and a raised role on the other: not under «Bütün bağlar»', () => {
    expect(fieldWorkPermissions([raised('MANAGER'), raised('VIEWER')]).canWriteWater).toBe(false);
  });
});

describe('E5: completion for a role without «Materiallar»', () => {
  test('the empty material part says why and asks for no batches; «Materialsız tamamla» stays', async () => {
    setLevel('OPERATOR', 'materials', 'NONE');
    const reads = recordRequests('GET', '/materials/batches');
    const { dialog } = await openComplete('Sİ-014', OPERATOR);
    expect(await dialog.findByText(t('fieldWork.complete.materialNoRight'))).toBeVisible();
    expect(
      dialog.getByRole('checkbox', { name: t('fieldWork.complete.noMaterial') }),
    ).toBeVisible();
    expect(reads).toHaveLength(0);
  });
  test('the system fertigation says who can finish it', async () => {
    setLevel('OPERATOR', 'materials', 'NONE');
    db.workEntries = db.workEntries.map((entry) =>
      entry.docNo === 'Sİ-016'
        ? {
            ...entry,
            taskTypeId: 'tt-f1-fertigation',
            taskName: TASK_TYPES.find((item) => item.id === 'tt-f1-fertigation')!.name,
          }
        : entry,
    );
    const { dialog } = await openComplete('Sİ-016', OPERATOR);
    expect(await dialog.findByText(t('fieldWork.complete.fertSysNoRight'))).toBeVisible();
  });
});

describe('E7: machine and fuel delete by the VOID right (farm-cells.ts:197)', () => {
  const tankDelete = async () =>
    within(
      (await screen.findByRole('heading', { name: 'Əsas çən' })).closest('article')!,
    ).queryByRole('button', { name: 'Sil' });
  test('a role raised to Machinery «Tam» has it', async () => {
    setLevel('ACCOUNTANT', 'machinery', 'FULL');
    open('/machinery?tab=fuel', MUHASIB);
    expect(await tankDelete()).toBeVisible();
  });
  test('the Menecer has not', async () => {
    open('/machinery?tab=fuel', MENECER);
    expect(await tankDelete()).toBeNull();
  });
});

test('E9: 9999 is «more than the solution», not a percent', () => {
  const { sub } = wordsOf(
    {
      code: 'dose_deviation',
      category: 'FIELD',
      severity: 'AMBER',
      farmId: 'f1',
      businessDate: '2026-08-27',
      doseLines: [
        { materialName: 'Topaz', pct: 9999 },
        { materialName: 'Karbamid', pct: 25 },
      ],
    } as never,
    { t, farmName: 'Quba Bağı', showFarm: false, parcel: '—' },
  );
  expect(sub).toContain('Topaz məhluldan çoxdur, Karbamid +25%');
  expect(sub).not.toContain('9999');
});

describe('an edit form keeps the lock of the moment it opened', () => {
  test('planting: another person`s edit read in the background is refused, not overwritten', async () => {
    const sent = bodiesOf('PATCH', /\/v1\/plantings\/e5$/);
    const { user, queryClient } = open(`${MODULE_PATHS.plantings}?parcel=f1k2`);
    const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
    await user.click(within(panel).getAllByRole('button', { name: /Gala/ })[0]!);
    await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('plantings.drawer.editTitle', BASE_TERMS) }),
    );
    const planting = db.plantings.find((item) => item.id === 'e5')!;
    const opened = planting.updatedAt;
    Object.assign(planting, { treeAge: 7, updatedAt: NEWER });
    await act(() => queryClient.invalidateQueries({ queryKey: ['plantings'] }));
    const save = drawer.getByRole('button', { name: t('plantings.drawer.save') });
    await waitFor(() => expect(save).toBeEnabled(), { timeout: 8000 });
    await user.click(save);
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
    expect(sent.map((body) => body.updatedAt)).toEqual([opened]);
    expect(db.plantings.find((item) => item.id === 'e5')!.treeAge).toBe(7);
  });

  async function openTara() {
    const app = open(MODULE_PATHS.materials);
    await app.user.click(await screen.findByRole('button', { name: 'Tara' }));
    return app;
  }
  test('tara type: the same', async () => {
    const sent = bodiesOf('PATCH', /\/v1\/tara-types\/tt-f1-bim$/);
    const { user, queryClient } = await openTara();
    const row = db.taraTypes.find((type) => type.id === 'tt-f1-bim')!;
    await user.click(await screen.findByRole('button', { name: `Redaktə · ${row.name}` }));
    const form = within(await screen.findByRole('dialog'));
    await form.findByRole('combobox', { name: 'Vahid' });
    // The seed's own token (`handlers/tara.ts`): a row never written holds none.
    const opened = row.updatedAt ?? '2026-09-24T08:00:00.000Z';
    Object.assign(row, { note: 'başqasının qeydi', updatedAt: NEWER });
    await act(() => queryClient.invalidateQueries({ queryKey: ['materials'] }));
    const save = form.getByRole('button', { name: 'Yadda saxla' });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
    expect(sent.map((body) => body.updatedAt)).toEqual([opened]);
    expect(db.taraTypes.find((type) => type.id === 'tt-f1-bim')!.note).toBe('başqasının qeydi');
  });

  test('tara type: stored, its answer lost: the repeat stays open and makes no second one', async () => {
    let lost = false;
    server.use(
      http.post(`${v1}/tara-types`, async ({ request }) => {
        if (lost) return undefined;
        lost = true;
        await fetch(request.url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${issueSession(USERS.find((item) => item.email === SAHIB)!.id).accessToken}`,
            'Content-Type': 'application/json',
          },
          body: await request.clone().text(),
        });
        return HttpResponse.error();
      }),
    );
    const { user } = await openTara();
    await user.click(await screen.findByRole('button', { name: 'Tara növü' }));
    const form = within(await screen.findByRole('dialog'));
    await form.findByRole('combobox', { name: 'Vahid' });
    await user.type(form.getByRole('textbox', { name: /^Ad/ }), 'BS4 qutu');
    const save = form.getByRole('button', { name: 'Yadda saxla' });
    await waitFor(() => expect(save).toBeEnabled());
    const previews = recordRequests('POST', '/tara/types/preview');
    await user.click(save);
    // The write refreshes the preview, which now finds the stored type.
    await waitFor(() => expect(previews.length).toBeGreaterThan(0));
    await waitFor(() => expect(save).not.toHaveAttribute('aria-busy', 'true'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 500)));
    expect(form.queryByText('Bu adda növ artıq var.')).toBeNull();
    expect(save).toBeEnabled();
    await user.click(save);
    expect(await screen.findByText(/^BS4 qutu .*(əlavə|yarad)/)).toBeVisible();
    expect(db.taraTypes.filter((type) => type.name === 'BS4 qutu')).toHaveLength(1);
  });
});
