// Group AM, slice AMF (docs/inventory/drafts/amf-fixes.md AMF-1 .. AMF-9): the nits of the AM group gate
// (docs/inventory/gates/am-group.md G-5, G-8). AMF-1 .. AMF-4: a farm settings save answers once the farm's own
// settings are read again, not after every other refetch (TanStack awaits the promise `onSettled` returns; NT gate G-3
// pattern). AMF-5 .. AMF-9: «Tam qeydə bax» with no target says why it is off (a `title`, as `finance.salary.pickFarm`).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
/** Well under a held read: the answer must not wait for it. */
const SOON = { timeout: 3000 };
const SAVED = 'Yadda saxlanıldı';
/** The toaster outlives a test: count the toasts, do not look for the first one. */
const toasts = (text: string) => screen.queryAllByText(text).length;
/** Another read every screen refetches after `invalidateQueries()`: the signed-in user. */
const OTHER_READ = '/v1/auth/me';

function open(path: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  return renderApp(path);
}

const termButton = async (name: string) => {
  const row = (await screen.findByText(t('land.terminology'))).parentElement!;
  return within(row).findByRole('button', { name });
};

describe('G-5: a farm settings save does not wait for every refetch', () => {
  test('AMF-1: the fuel tolerance toasts and shows 7 while another read is held', async () => {
    open('/registry/config');
    await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
    const field = screen.getByRole('textbox', { name: 'Yanacaq sayım toleransı (%)' });
    const before = toasts(SAVED);
    const release = holdRequests('get', OTHER_READ);
    try {
      fireEvent.change(field, { target: { value: '7' } });
      fireEvent.blur(field);
      await waitFor(() => expect(toasts(SAVED)).toBe(before + 1), SOON);
      expect(field).toHaveProperty('value', '7');
      expect(FARM_SETTINGS.f1?.fuelTolPct).toBe(7);
    } finally {
      release();
    }
  });

  test('AMF-2: the term toggle toasts, renames and is enabled again while another read is held', async () => {
    const { user } = open(MODULE_PATHS.orchards);
    const kvartal = await termButton('Kvartal');
    await waitFor(() => expect(kvartal).toBeEnabled());
    const before = toasts(SAVED);
    const release = holdRequests('get', OTHER_READ);
    try {
      await user.click(kvartal);
      await waitFor(() => expect(toasts(SAVED)).toBe(before + 1), SOON);
      expect(await termButton('Parsel')).toBeEnabled();
    } finally {
      release();
    }
  });

  test('AMF-3: the alerts period toasts and the chips are enabled again while another read is held', async () => {
    FARM_SETTINGS.f1!.belowNormWindowDays = 7;
    const { user } = open(MODULE_PATHS.alerts);
    await user.click(await screen.findByRole('button', { name: /^Sahə · \d+$/ }));
    const today = await screen.findByRole('button', { name: 'Bu gün' });
    await waitFor(() => expect(today).toBeEnabled());
    const release = holdRequests('get', OTHER_READ);
    try {
      await user.click(today);
      expect(await screen.findByText('Norma-altı dövrü: Bu gün', {}, SOON)).toBeInTheDocument();
      await waitFor(
        () => expect(screen.getByRole('button', { name: 'Son 7 gün' })).toBeEnabled(),
        SOON,
      );
    } finally {
      release();
    }
  });

  test('AMF-4 guard: the farm settings read is still awaited (held: no toast, the toggle stays busy)', async () => {
    const { user } = open(MODULE_PATHS.orchards);
    const kvartal = await termButton('Kvartal');
    await waitFor(() => expect(kvartal).toBeEnabled());
    const before = toasts(SAVED);
    const release = holdRequests('get', '/v1/farm-settings');
    try {
      await user.click(kvartal);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      expect(toasts(SAVED)).toBe(before);
      expect(kvartal).toBeDisabled();
    } finally {
      release();
    }
    await waitFor(() => expect(toasts(SAVED)).toBe(before + 1), SOON);
    expect(await termButton('Parsel')).toBeEnabled();
  });
});

// ---- G-8: «Tam qeydə bax» with no target says why (as am2VoidBlockMayaSource.test.tsx T4). ----

const share = (key: string, over: Record<string, unknown>) => ({
  source: 'EVENT',
  eventId: null,
  workEntryId: null,
  materialId: null,
  docNo: null,
  businessDate: '2026-09-01',
  categoryId: null,
  basis: 'PARCEL',
  overNorm: false,
  unpriced: false,
  amount: 1_000,
  itemAmount: 1_000,
  recordKey: key,
  recordAmount: 1_000,
  description: `AMF ${key}`,
  descriptionEn: null,
  partyName: null,
  assignedByName: null,
  paidByName: null,
  farmId: 'f1',
  parcelId: 'f1k1',
  parcelName: null,
  varietyId: 'var-f1-golden',
  sharePercent: 100,
  crew: [],
  crewEn: [],
  materialText: null,
  carrySeasonId: null,
  ...over,
});

async function fullButtons(shares: ReturnType<typeof share>[]) {
  server.use(
    http.get(`${v1}/finance/maya/explain`, () =>
      HttpResponse.json({
        data: shares,
        meta: {
          page: 1,
          limit: 100,
          total: shares.length,
          totalCapped: false,
          sum: { recordCount: shares.length, noHarvestCost: 0 },
        },
      }),
    ),
    http.get(`${v1}/finance/maya/categories`, () => ok([])),
  );
  signInAs(SAHIB);
  configureApiAuth(createSessionBridge(() => undefined));
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const found: Record<string, HTMLElement> = {};
  for (const { recordKey } of shares) {
    await user.click(await screen.findByRole('button', { name: new RegExp(`AMF ${recordKey}`) }));
    const dialog = within(
      await screen.findByRole('dialog', { name: new RegExp(`AMF ${recordKey}$`) }),
    );
    found[recordKey] = dialog.getByRole('button', {
      name: t('finance.maya.explain.line.openFull'),
    });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
  return found;
}

test('AMF-5 .. AMF-9: an off «Tam qeydə bax» has its reason as the title; one with a target has none', async () => {
  const CARRY = 'Sezon keçidinin sezonu backend-dən hələ gəlmir';
  const buttons = await fullButtons([
    share('carryin', { source: 'CARRY_IN' }),
    share('carryout', { source: 'CARRY_OUT', amount: -1_000 }),
    share('material', { source: 'MATERIAL' }),
    share('event', { source: 'EVENT' }),
    share('withseason', { source: 'CARRY_IN', carrySeasonId: 'sz-f1-alma-2025' }),
    share('fuel', { source: 'FUEL', eventId: 'fm-1', docNo: 'YN-012' }),
  ]);
  const expected: [string, string | null][] = [
    ['carryin', CARRY],
    ['carryout', CARRY],
    ['material', 'Bu material sərfinin iş qeydi göndərilməyib'],
    ['event', 'Bu sətirin qeydi göndərilməyib'],
    ['withseason', null],
    ['fuel', null],
  ];
  for (const [key, title] of expected) {
    const button = buttons[key]!;
    expect([key, button.getAttribute('title')]).toEqual([key, title]);
    expect([key, (button as HTMLButtonElement).disabled]).toEqual([key, title !== null]);
  }
});
