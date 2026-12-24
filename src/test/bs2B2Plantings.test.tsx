// Backend sync, slice B2 (docs/backend/sync-2026-12/b2.md, «Fixes, in order»): plantings and seasons on the finished
// backend's answers: what it leaves out for a reader without a right, the range it refuses, the limits it sets.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import {
  closeSeasonFormSchema,
  plantingFormSchema,
  plantingPreviewSchema,
  reopenSeasonFormSchema,
} from '@/features/plantings/schemas';
import { EMPTY_RANGE } from '@/features/plantings/rangeForm';
import { USERS } from '@/mocks/fixtures';
import { VARIETIES } from '@/mocks/plantings';
import { page } from '@/mocks/respond';
import { roleMatrixOf } from '@/mocks/roles';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const del = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.deleteDialog.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const c = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`plantings.closeDialog.${key}` as never, options as never) as unknown as string;
const refusal = (status: number, code: string, rule?: string, details?: object) =>
  HttpResponse.json(
    { error: { code, message: rule ?? code, ...(rule ? { rule } : {}), details } },
    { status },
  );

const managerRow = () => roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!;
/** The Menecer of f1 with the money switch off; Maliyyə stays as it is. */
function hideMoney() {
  const row = managerRow();
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
async function get(path: string, email: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return (await response.json()) as {
    data: Record<string, unknown>;
    error?: { rule?: string; details?: object };
  };
}

describe('F-1 the delete check and its refusal', () => {
  async function askDelete() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k4`);
    const panel = await screen.findByRole('region', { name: 'Şaftalı · 1-ci kvartal' });
    await user.click(within(panel).getByRole('button', { name: /Cresthaven/ }));
    await user.click(within(panel).getByRole('button', { name: t('plantings.card.delete') }));
    const dialog = await screen.findByRole('dialog', { name: del('title') });
    return { user, dialog, confirm: within(dialog).getByRole('button', { name: del('confirm') }) };
  }
  const answerCheck = (data: object) =>
    server.use(http.get(`${v1}/plantings/:id/delete-check`, () => HttpResponse.json({ data })));

  test('entries null (no field-work READ): the count blocks, the text has no numbers', async () => {
    answerCheck({ workEntryCount: 4, workEntries: null, seasonCount: 2 });
    const { dialog, confirm } = await askDelete();
    expect(await within(dialog).findByText(del('blockedCount', { count: 4 }))).toBeInTheDocument();
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    expect(within(dialog).queryByText(del('seasons', { count: 2 }))).toBeNull();
  });

  test('422 3.5.5-work on the delete says the same with its count, and the check is read again', async () => {
    answerCheck({ workEntryCount: 0, workEntries: [], seasonCount: 0 });
    server.use(
      http.delete(`${v1}/plantings/:id`, () =>
        refusal(422, 'VALIDATION', '3.5.5-work', { workEntryCount: 7 }),
      ),
    );
    const { user, dialog, confirm } = await askDelete();
    await waitFor(() => expect(confirm).not.toHaveAttribute('aria-disabled', 'true'));
    answerCheck({ workEntryCount: 7, workEntries: null, seasonCount: 0 });
    await user.click(confirm);
    await waitFor(() =>
      expect(within(dialog).getByText(del('blockedCount', { count: 7 }))).toBeInTheDocument(),
    );
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getAllByText(del('blockedCount', { count: 7 })).length).toBeGreaterThan(1);
  });

  test('the mock: entries only with field-work READ, the count always', async () => {
    const seen = await get('/plantings/e10/delete-check?farmId=f1', MENECER);
    expect(seen.data.workEntries).toHaveLength(seen.data.workEntryCount as number);
    managerRow().modules.fieldWork = 'NONE';
    const blind = await get('/plantings/e10/delete-check?farmId=f1', MENECER);
    expect(blind.data.workEntries).toBeNull();
    expect(blind.data.workEntryCount).toBe(seen.data.workEntryCount);
  });
});

describe('F-2 money the reader may not see', () => {
  test('the season history shows without the money keys: income and margin «—», no error', async () => {
    hideMoney();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(MENECER);
    renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
    const [year] = await screen.findAllByText('2024');
    const card = year!.parentElement!.parentElement!;
    for (const key of ['income', 'margin'] as const) {
      const label = within(card).getByText(t(`plantings.history.${key}`));
      expect(label.nextElementSibling).toHaveTextContent(/^—$/);
    }
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  async function openSeasons() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(MENECER);
    const { user } = renderApp(MODULE_PATHS.plantings);
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
    const golden = await waitFor(() => {
      const row = [...panel.querySelectorAll<HTMLElement>('[data-season-sort-row]')].find((item) =>
        item.textContent.includes('Golden'),
      );
      expect(row).toBeDefined();
      return row!;
    });
    return { panel, cells: [...golden.children].slice(-3).map((cell) => cell.textContent) };
  }

  test('the season table keeps the harvest and says «—» for cost and maya, never 0 ₼', async () => {
    hideMoney();
    const { panel, cells } = await openSeasons();
    expect(cells[0]).toMatch(/\d/);
    expect(cells.slice(1)).toEqual(['—', '—']);
    expect(panel.textContent).not.toMatch(/0\s₼/);
    expect(within(panel).queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  test('without Maliyyə the maya is not asked; the varieties, windows and kvartals stay', async () => {
    managerRow().modules.finance = 'NONE';
    const maya = recordRequests('GET', '/v1/finance/maya');
    const { panel, cells } = await openSeasons();
    expect(cells).toEqual(['—', '—', '—']);
    expect(within(panel).getAllByText('25.09–08.10').length).toBeGreaterThan(0);
    expect(within(panel).queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expect(maya).toHaveLength(0);
  });

  test('the Maya screen reads the same answer: «—», no 0 ₼ and no error', async () => {
    hideMoney();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(MENECER);
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
    const fruit = await screen.findByRole('button', { name: /^Alma.*—/ });
    // Its cost and maya; the forecast beside them is the overview's own read (b2.md «Handed over»).
    expect(fruit).toHaveTextContent(/kq——/);
    await user.click(fruit);
    expect(screen.queryByText(t('common.states.errorTitle'))).toBeNull();
  });
});

describe('seasons, found live', () => {
  async function openOwn() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.plantings);
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    return {
      user,
      panel: await screen.findByRole('region', { name: t('plantings.season.panelTitle') }),
    };
  }

  test('a stored 02-29 is kept when the other side of the window changes', async () => {
    const golden = VARIETIES.find((item) => item.farmId === 'f1' && item.name.includes('Golden'))!;
    const sahib = USERS.find((item) => item.email === SAHIB)!;
    await fetch(`${v1}/farms/f1/varieties/${golden.id}/harvest-window`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${issueSession(sahib.id).accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: '02-29', to: '03-10' }),
    });
    const sent: unknown[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT')
        void request
          .clone()
          .json()
          .then((body) => sent.push(body));
    });
    const { user, panel } = await openOwn();
    const row = await waitFor(() => {
      const found = [...panel.querySelectorAll<HTMLElement>('[data-season-sort-row]')].find(
        (item) => item.textContent.includes('Golden'),
      );
      expect(found).toBeDefined();
      return found!;
    });
    await user.click(row);
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(t('plantings.sortDialog.windowTo')), {
      target: { value: '2026-03-20' },
    });
    await waitFor(() => expect(sent).toEqual([{ from: '02-29', to: '03-20' }]));
  });

  test('an archived kvartal of the read is not a row of the open season', async () => {
    let extra = 0;
    server.use(
      http.get(`${v1}/seasons/:id/parcels`, () => {
        extra += 1;
        const row = { position: 9, plantYear: 2023, bearingYear: 2025, ownerSet: false };
        const more = { young: false, updatedAt: '2026-01-01T00:00:00.000Z' };
        return page([{ parcelId: 'archived', ...row, ...more }], { page: 1, limit: 100, total: 1 });
      }),
    );
    const { panel } = await openOwn();
    await waitFor(() => {
      expect(extra).toBeGreaterThan(0);
      expect(panel.querySelector('[data-season-sort-row]')).not.toBeNull();
    });
    expect(within(panel).queryByRole('button', { name: /^▸ Kvartal/ })).toBeNull();
  });
});

describe('F-5 the end date of the close dialog', () => {
  async function openClose() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.plantings);
    await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
    await user.click(
      (await within(panel).findAllByRole('button', { name: t('plantings.season.close') }))[0]!,
    );
    const dialog = await screen.findByRole('dialog', {
      name: c('title', { name: 'Quba Bağı · Alma' }),
    });
    const rows = () => within(dialog).queryAllByRole('listitem');
    await waitFor(() => expect(rows().length).toBeGreaterThan(4));
    const submit = within(dialog).getByRole('button', { name: c('submit') });
    return { user, dialog, rows, submit };
  }
  const setDate = (dialog: HTMLElement, value: string) =>
    fireEvent.change(within(dialog).getByLabelText(c('endOn')), { target: { value } });

  test('a date out of the range keeps the checks and is never asked with', async () => {
    const asked: (string | null)[] = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname.endsWith('/close-checks')) asked.push(url.searchParams.get('endOn'));
    });
    const { dialog, rows, submit } = await openClose();
    const shown = rows().length;
    for (const [value, text] of [
      ['2025-06-01', c('endBeforeStart', { start: formatDate('2026-01-01') })],
      [addDaysIso(todayIso(), 5), c('endInFuture')],
    ] as const) {
      setDate(dialog, value);
      expect(await within(dialog).findByText(text)).toBeInTheDocument();
      await waitFor(() => expect(rows()).toHaveLength(shown));
      expect(within(dialog).queryByRole('alert')).toBeNull();
      expect(submit).toBeDisabled();
      await waitFor(() => expect(asked).toContain(null));
    }
    expect(asked.filter((value) => value !== null && value !== todayIso())).toEqual([]);
  });

  test('a farm day behind this device: the field names it, the checks come without a date', async () => {
    const farmDay = addDaysIso(todayIso(), -1);
    server.use(
      http.get(`${v1}/seasons/:id/close-checks`, ({ request }) =>
        new URL(request.url).searchParams.get('endOn') === todayIso()
          ? refusal(422, 'VALIDATION', 'R-07a', {
              field: 'endOn',
              startOn: '2026-01-01',
              today: farmDay,
            })
          : undefined,
      ),
    );
    const { dialog, rows, submit } = await openClose();
    expect(
      await within(dialog).findByText(c('endAfterFarmDay', { today: formatDate(farmDay) })),
    ).toBeInTheDocument();
    expect(submit).toBeDisabled();
    setDate(dialog, farmDay);
    await waitFor(() => expect(within(dialog).queryByText(/bu günündən/)).toBeNull());
    await waitFor(() => expect(rows().length).toBeGreaterThan(4));
  });

  test('the mock refuses an end date outside the range on the checks too', async () => {
    const early = await get('/seasons/sz-f1-alma/close-checks?farmId=f1&endOn=2025-06-01', SAHIB);
    expect(early.error).toMatchObject({
      rule: 'R-07a',
      details: { field: 'endOn', startOn: '2026-01-01', today: todayIso() },
    });
  });

  test('F-8 a reason over 200 characters says so and keeps the save off', async () => {
    const { dialog, submit } = await openClose();
    fireEvent.change(await within(dialog).findByLabelText(c('reason')), {
      target: { value: 'a'.repeat(201) },
    });
    expect(await within(dialog).findByText(t('validation.textTooLong'))).toBeInTheDocument();
    expect(submit).toBeDisabled();
  });
});

describe('F-6, F-8 the forms’ own limits', () => {
  const form = {
    mode: 'RETROSPECTIVE',
    farmId: 'f1',
    parcelId: 'f1k1',
    sectionIndex: '',
    productId: 'p',
    varietyId: 'v',
    customVarietyName: '',
    ranges: [{ ...EMPTY_RANGE, fromRow: '1', toRow: '2' }],
    plantDate: '2024-01-01',
    treeAge: '1',
    lifespanYears: '',
  };
  const isOk = (patch: object) => plantingFormSchema.safeParse({ ...form, ...patch }).success;

  test.each([
    ['tree age', { treeAge: '1000' }, { treeAge: '1001' }],
    ['lifespan', { lifespanYears: '1000' }, { lifespanYears: '1001' }],
    ['sort name', { customVarietyName: 'a'.repeat(200) }, { customVarietyName: 'a'.repeat(201) }],
    [
      'trees per row',
      { ranges: [{ ...form.ranges[0], treesPerRow: '100000' }] },
      { ranges: [{ ...form.ranges[0], treesPerRow: '100001' }] },
    ],
    [
      'ranges',
      { ranges: Array.from({ length: 100 }, () => form.ranges[0]) },
      { ranges: Array.from({ length: 101 }, () => form.ranges[0]) },
    ],
  ])('%s: the backend’s limit passes, one more does not', (_name, atLimit, over) => {
    expect(isOk(atLimit)).toBe(true);
    expect(isOk(over)).toBe(false);
  });

  test('the reopen reason stops at 200; the close form needs none', () => {
    expect(reopenSeasonFormSchema.safeParse({ reason: 'a'.repeat(200) }).success).toBe(true);
    expect(reopenSeasonFormSchema.safeParse({ reason: 'a'.repeat(201) }).success).toBe(false);
    expect(closeSeasonFormSchema.safeParse({ endOn: todayIso(), reason: '' }).success).toBe(true);
  });

  test('the preview keeps `checks.capped`', () => {
    const checks = {
      ...{ needCount: [], same: [], sameZeroLive: false, rangeBad: false, mix: [], add: [] },
      ...{ overCap: [], carve: [], clip: [], capped: true },
    };
    const read = plantingPreviewSchema.parse({
      ...{ selectedRows: 0, treeCount: 0, areaM2: 0, sapling: null, checks },
    });
    expect(read.checks).toHaveProperty('capped', true);
  });
});
