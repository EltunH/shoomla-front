// Phase OA slice OA10 (owner Q499 re-decided b, Q229 a, 2026-11-30; docs/inventory/drafts/oa-small-slices.md «OA10»,
// rows S10-1 .. S10-12): a system variety whose ripening or storage months this farm changed reads «baza qeydi ·
// yetişmə/saxlama override edilib» (P:9878) in the detail's «Mənbə», fed only by the backend flag `overridesBase`
// (BR-75); no frontend comparison. The mock sends the flag (seed values differ).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { STAMP, USERS } from '@/mocks/fixtures';
import { VARIETIES, varietyApiName, type VarietyRecord } from '@/mocks/plantings';
import { paged } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const OVERRIDDEN = 'baza qeydi · yetişmə/saxlama override edilib';
const BASE = 'baza qeydi';

const sort = (key: string) =>
  VARIETIES.find((item) => item.farmId === 'f1' && item.systemKey === key)!;
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;

async function openVarieties(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('varieties'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Fuji')).toBeTruthy());
  return { ...rendered, table };
}

/** The «Mənbə» value of a sort's detail. */
async function sourceOf(name: string, email?: string) {
  const { user, table } = await openVarieties(email);
  await user.click(within(rowOf(table, name)).getByText(name));
  const detail = await screen.findByRole('dialog', { name });
  const row = [...detail.querySelectorAll('dl > div')].find(
    (item) => item.children[0]?.textContent === t('registry.detail.source'),
  );
  return row?.children[1]?.textContent;
}

/** `GET /v1/varieties` of f1 as the backend shape, with `overridesBase` as `flag` says (undefined = no key). */
function varietiesWith(flag: (row: VarietyRecord) => boolean | undefined) {
  server.use(
    http.get(`${v1}/varieties`, ({ request }) => {
      if (new URL(request.url).searchParams.get('farmId') !== 'f1') return undefined;
      const rows = VARIETIES.filter((item) => item.farmId === 'f1').map((item) => {
        const value = flag(item);
        return {
          id: item.id,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          farmId: item.farmId,
          systemKey: item.systemKey,
          name: varietyApiName(item),
          productId: item.productId,
          ripening: item.ripening,
          storageMonthsMin: item.storageMonthsMin,
          storageMonthsMax: item.storageMonthsMax,
          active: item.active,
          color: item.color,
          ...(value === undefined ? {} : { overridesBase: value }),
        };
      });
      return paged(rows, request);
    }),
  );
}

test('S10-1: Golden Delicious with its ripening changed on this farm: the marker', async () => {
  sort('GOLDEN_DELICIOUS').ripening = 'SUMMER';
  expect(await sourceOf('Golden Delicious')).toBe(OVERRIDDEN);
});

test('S10-2: an unchanged system sort reads «baza qeydi»', async () => {
  expect(await sourceOf('Fuji')).toBe(BASE);
});

test('S10-3: a user sort reads «istifadəçi əlavəsi»', async () => {
  VARIETIES.push({
    id: 'var-oa10-user',
    farmId: 'f1',
    productId: 'prd-f1-alma',
    name: 'Qızıl Əhmədi',
    active: true,
    color: null,
    systemKey: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ripening: 'SUMMER',
    storageMonthsMin: null,
    storageMonthsMax: null,
  });
  expect(await sourceOf('Qızıl Əhmədi')).toBe(t('registry.detail.sourceKind.USER'));
});

test('S10-4: the backend without the flag: «baza qeydi» even when the values differ (no frontend comparison)', async () => {
  sort('GOLDEN_DELICIOUS').ripening = 'SUMMER';
  varietiesWith(() => undefined);
  expect(await sourceOf('Golden Delicious')).toBe(BASE);
});

test('S10-5: the flag on a sort whose values equal the seed: the marker (the backend decides)', async () => {
  varietiesWith((row) => row.systemKey === 'FUJI');
  expect(await sourceOf('Fuji')).toBe(OVERRIDDEN);
});

test('S10-6: only the storage months changed: the marker', async () => {
  const fuji = sort('FUJI');
  fuji.storageMonthsMin = 5;
  expect(await sourceOf('Fuji')).toBe(OVERRIDDEN);
});

test('S10-7: changed and changed back to the seed values: «baza qeydi»', async () => {
  const fuji = sort('FUJI');
  fuji.storageMonthsMin = 5;
  fuji.storageMonthsMin = 7;
  expect(await sourceOf('Fuji')).toBe(BASE);
});

test('S10-8: the edit form saves a new ripening; the detail then shows the marker', async () => {
  const { user, table } = await openVarieties();
  await user.click(
    within(rowOf(table, 'Golden Delicious')).getByRole('button', {
      name: `${t('common.actions.edit')}: Golden Delicious`,
    }),
  );
  const form = await screen.findByRole('dialog');
  await user.selectOptions(within(form).getByLabelText(/^Yetişmə/), 'Yay');
  await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() => expect(form).not.toBeInTheDocument());
  await user.click(within(rowOf(table, 'Golden Delicious')).getByText('Golden Delicious'));
  const detail = await screen.findByRole('dialog', { name: 'Golden Delicious' });
  expect(await within(detail).findByText(OVERRIDDEN)).toBeInTheDocument();
});

test('S10-9: en', async () => {
  await i18n.changeLanguage('en');
  onTestFinished(async () => {
    await i18n.changeLanguage('az');
  });
  expect(t('registry.catalog.varieties.source.overridden')).toBe(
    'base record · ripening/storage overridden',
  );
});

test.each(['muhasib@shoomla.az', 'baxis@shoomla.az'])(
  'S10-10: %s reads the same marker',
  async (email) => {
    sort('GOLDEN_DELICIOUS').storageMonthsMax = 10;
    expect(await sourceOf('Golden Delicious', email)).toBe(OVERRIDDEN);
  },
);

test('S10-11: the mock rows carry a boolean `overridesBase`; user rows false', async () => {
  sort('GALA').ripening = 'AUTUMN';
  const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}/varieties?farmId=f1&limit=100`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const rows = ((await response.json()) as { data: Record<string, unknown>[] }).data;
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((row) => typeof row.overridesBase === 'boolean')).toBe(true);
  expect(rows.find((row) => row.systemKey === 'GALA')?.overridesBase).toBe(true);
  expect(rows.find((row) => row.systemKey === 'FUJI')?.overridesBase).toBe(false);
  expect(
    rows.filter((row) => row.systemKey === null).every((row) => row.overridesBase === false),
  ).toBe(true);
});
