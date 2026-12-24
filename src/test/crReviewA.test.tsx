// Code review of the backend sync, part A (2026-12-24): one customer's data never shows in the next support session, a
// sign-out elsewhere leaves a support session alone, a corrected create is a new record.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { onTestFinished } from 'vitest';
import {
  authKeys,
  createSessionBridge,
  useSessionStore,
  watchSignOutElsewhere,
  type CurrentUser,
} from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useSaveParcel } from '@/features/land/hooks/useSaveParcel';
import { NEW_TRELLIS, toFormValues } from '@/features/land/parcelFields';
import { usePlantingDraftStore } from '@/features/plantings/store/usePlantingDraftStore';
import { usePlantSearchStore } from '@/features/plantings/store/usePlantSearchStore';
import { usePlatformAuthStore } from '@/features/platform';
import { dropTenantSession } from '@/features/platform/lib/tenantSession';
import { useRegistrySortStore } from '@/features/registry/store/useRegistrySortStore';
import { db } from '@/mocks/db';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
type Body = Record<string, unknown>;

const orgName = (id: string) => platformDb.orgs.find((org) => org.id === id)!.name;

/** `/me` of a support session names the farm of its own organisation, as the backend does. */
function ownFarmPerOrg() {
  server.use(
    http.get(`${v1}/auth/me`, async ({ request }) => {
      if (request.headers.has('x-inner')) return undefined;
      const headers = new Headers(request.headers);
      const token = (headers.get('Authorization') ?? '').replace(/^Bearer /, '');
      const session = platformDb.sessions.find(
        (item) => item.sessionId === platformDb.entryTokens.get(token),
      );
      headers.set('x-inner', '1');
      const inner = await fetch(request.url, { headers });
      const json = (await inner.json()) as { data: CurrentUser & { permissions: object[] } };
      if (!session) return HttpResponse.json(json, { status: inner.status });
      const id = `${session.orgId}-farm`;
      return HttpResponse.json({
        ...json,
        data: {
          ...json.data,
          farms: [{ ...json.data.farms[0]!, id, name: `Farm of ${session.orgId}` }],
          permissions: [{ ...json.data.permissions[0]!, farmId: id }],
        },
      });
    }),
  );
}

async function signInPlatform() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByRole('link', { name: new RegExp(`^${t('platform.nav.customers')}`) });
  return ctx;
}
type Ctx = Awaited<ReturnType<typeof signInPlatform>>;

async function openCustomer(ctx: Ctx, orgId: string) {
  await act(() => ctx.router.navigate(`/platform/customers/${orgId}`));
  await screen.findByRole('heading', { name: orgName(orgId) });
}
async function enter(ctx: Ctx, orgId: string) {
  await openCustomer(ctx, orgId);
  await ctx.user.click(
    await screen.findByRole('button', { name: t('platform.profile.actions.enter') }),
  );
  await waitFor(() => expect(ctx.router.state.location.pathname).not.toMatch(/^\/platform/));
}
async function endInPanel(ctx: Ctx) {
  await ctx.user.click(await screen.findByRole('button', { name: t('platform.session.end') }));
  const confirm = await screen.findByRole('dialog');
  await ctx.user.click(within(confirm).getByRole('button', { name: t('platform.session.end') }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}
const tenantKeys = (ctx: Ctx) =>
  ctx.queryClient
    .getQueryCache()
    .getAll()
    .map((query) => query.queryKey)
    .filter((key) => key[0] !== 'platform');

describe('A1 a support session leaves nothing for the next one', () => {
  test('customer A, the Back button, the session ended in the panel, customer B: only B is shown and asked for', async () => {
    ownFarmPerOrg();
    const ctx = await signInPlatform();
    await enter(ctx, 'org-1');
    expect((await screen.findAllByText(/Farm of org-1/)).length).toBeGreaterThan(0);
    act(() => {
      useFarmScopeStore.getState().select('org-1-farm');
      usePlantSearchStore.getState().setSearch('A kvartal');
      useRegistrySortStore.getState().setSort({ tab: 'staff', column: 'name', dir: 'asc' });
      usePlantingDraftStore.setState({
        draft: { userId: 'pa-1', values: { parcelId: 'org-1-parcel' } as never },
      });
    });
    await act(() => ctx.router.navigate(-1));
    await screen.findByRole('heading', { name: orgName('org-1') });
    await endInPanel(ctx);
    // The end alone drops the customer's data.
    await waitFor(() => expect(useSessionStore.getState().accessToken).toBeNull());
    expect(tenantKeys(ctx)).toEqual([]);

    const asked: string[] = [];
    const on = ({ request }: { request: Request }) => {
      asked.push(request.url);
    };
    server.events.on('request:start', on);
    onTestFinished(() => {
      server.events.removeListener('request:start', on);
    });
    await enter(ctx, 'org-2');
    expect((await screen.findAllByText(/Farm of org-2/)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Farm of org-1/)).toBeNull();
    expect(asked.filter((url) => url.includes('org-1-farm'))).toEqual([]);
    expect(
      ctx.queryClient.getQueryData<CurrentUser>(authKeys.me())?.farms.map((farm) => farm.id),
    ).toEqual(['org-2-farm']);
    expect(useFarmScopeStore.getState().selection).toBeNull();
    expect(usePlantSearchStore.getState().search).toBe('');
    expect(useRegistrySortStore.getState().sort).toBeNull();
    expect(usePlantingDraftStore.getState().draft).toBeNull();
  });

  test('a session that runs out while the panel is open drops the customer as well', async () => {
    ownFarmPerOrg();
    const ctx = await signInPlatform();
    await enter(ctx, 'org-1');
    await screen.findAllByText(/Farm of org-1/);
    await act(() => ctx.router.navigate(-1));
    await screen.findByRole('heading', { name: orgName('org-1') });
    // What the banner does at the end of the countdown.
    act(() => usePlatformAuthStore.getState().setEntryToken(null));
    await waitFor(() => expect(useSessionStore.getState().accessToken).toBeNull());
    expect(tenantKeys(ctx)).toEqual([]);
  });

  test('a late answer of the dropped session does not land in the next one; the panel keeps its reads', async () => {
    const client = createQueryClient();
    client.setQueryData(['platform', 'me'], 'admin');
    let answer: (value: string) => void = () => undefined;
    const late = client
      .query({
        queryKey: authKeys.me(),
        queryFn: () => new Promise<string>((resolve) => (answer = resolve)),
      })
      .catch(() => 'cancelled');
    dropTenantSession(client);
    client.setQueryData(authKeys.me(), 'B');
    answer('A');
    await late;
    expect(client.getQueryData(authKeys.me())).toBe('B');
    expect(client.getQueryData(['platform', 'me'])).toBe('admin');
  });

  test('a customer’s own sign-out keeps its orchard and its planting draft', () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.getState().select('f2');
    usePlantingDraftStore.setState({ draft: { userId: 'u-owner', values: {} as never } });
    useSessionStore.getState().endSession();
    expect(useFarmScopeStore.getState().selection).toBe('f2');
    expect(usePlantingDraftStore.getState().draft).not.toBeNull();
  });
});

test('A4 a customer’s sign-out in another tab ends a customer session, not a support session', () => {
  const signedOut = vi.fn();
  onTestFinished(watchSignOutElsewhere(signedOut));
  const elsewhere = () =>
    window.dispatchEvent(new StorageEvent('storage', { key: 'shoomla.signed-out', newValue: '1' }));
  useSessionStore.getState().startSession('entry', { platformEntry: true });
  elsewhere();
  expect(signedOut).not.toHaveBeenCalled();
  useSessionStore.getState().startSession('own');
  elsewhere();
  expect(signedOut).toHaveBeenCalledTimes(1);
});

describe('A2 the retry key follows the content', () => {
  test('the same body keeps its key, a changed one takes another, after a success a new one', () => {
    const { result } = renderHook(() => useRetryKey());
    const first = result.current({ amount: 100 });
    expect(result.current({ amount: 100 })).toBe(first);
    expect(result.current({ amount: 120 })).not.toBe(first);
    expect(result.current({ amount: 100 })).toBe(first);
    result.current.done();
    expect(result.current({ amount: 100 })).not.toBe(first);
  });

  test('an internal note: a failed one keeps its key, a changed one takes another; the same text after a save is a new note', async () => {
    const sent: Body[] = [];
    let fails = 3;
    server.use(
      http.post(`${v1}/platform/organizations/org-1/notes`, async ({ request }) => {
        sent.push((await request.clone().json()) as Body);
        fails -= 1;
        return fails >= 0 ? HttpResponse.error() : undefined;
      }),
    );
    const ctx = await signInPlatform();
    await openCustomer(ctx, 'org-1');
    await ctx.user.click(screen.getByRole('tab', { name: t('platform.profile.tabs.notes') }));
    const text = await screen.findByLabelText(t('platform.profile.notes.newLabel'));
    const add = screen.getByRole('button', { name: t('platform.profile.notes.addBtn') });
    const press = async (count: number) => {
      await waitFor(() => expect(add).toBeEnabled());
      await ctx.user.click(add);
      await waitFor(() => expect(sent).toHaveLength(count));
    };
    await ctx.user.type(text, 'Zəng edildi');
    await press(1);
    await press(2);
    await ctx.user.type(text, ' 2');
    await press(3);
    await press(4);
    await waitFor(() => expect(text).toHaveValue(''));
    await ctx.user.type(text, 'Zəng edildi 2');
    await press(5);
    const keys = sent.map((body) => body.clientUuid);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
    expect(keys[3]).toBe(keys[2]);
    expect(keys[4]).not.toBe(keys[3]);
  });

  test('a new customer: a failed create keeps its key, a corrected one takes another', async () => {
    const sent: Body[] = [];
    server.use(
      http.post(`${v1}/platform/organizations`, async ({ request }) => {
        sent.push((await request.json()) as Body);
        return HttpResponse.error();
      }),
    );
    const ctx = await signInPlatform();
    await act(() => ctx.router.navigate('/platform/customers'));
    await ctx.user.click(
      await screen.findByRole('button', { name: t('platform.customers.newBtn') }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const field = (key: 'name' | 'ownerName' | 'ownerEmail' | 'region') =>
      dialog.getByLabelText(new RegExp(`^${t(`platform.customers.create.${key}`)}`));
    await ctx.user.type(field('name'), 'QA Bağ');
    await ctx.user.type(field('ownerName'), 'QA Sahib');
    await ctx.user.type(field('ownerEmail'), 'qa.sahib@shoomla.az');
    const submit = dialog.getByRole('button', { name: t('platform.customers.create.submit') });
    for (const count of [1, 2, 3]) {
      if (count === 3) await ctx.user.type(field('region'), 'Quba');
      await waitFor(() => expect(submit).toBeEnabled());
      await ctx.user.click(submit);
      await waitFor(() => expect(sent).toHaveLength(count));
    }
    const keys = sent.map((body) => body.clientUuid);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  test('a kvartal and its material: each write has its own key; a changed material keeps the kvartal’s', async () => {
    const parcels: Body[] = [];
    const materials: Body[] = [];
    let parcelFails = 2;
    server.use(
      http.post(`${v1}/parcels`, async ({ request }) => {
        parcels.push((await request.clone().json()) as Body);
        parcelFails -= 1;
        return parcelFails >= 0 ? HttpResponse.error() : undefined;
      }),
      http.post(`${v1}/parcels/:id/trellis`, async ({ request }) => {
        materials.push((await request.json()) as Body);
        return HttpResponse.error();
      }),
    );
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const client = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSaveParcel('f1', null, null, true), { wrapper });
    const empty = toFormValues(null, null, { farmId: 'f1' } as never);
    const planted = db.parcels.find((parcel) => parcel.farmId === 'f1')!;
    const values = {
      ...empty,
      productId: planted.productId,
      startPoint: planted.startPoint,
      rowSpacing: '4',
      treeSpacing: '2',
      rowGroups: [{ ...empty.rowGroups[0]!, rowCount: '5', length: '100' }],
    };
    const save = (rowCount: string, wireRows: string) =>
      act(() =>
        result.current.save(
          { ...values, rowGroups: [{ ...values.rowGroups[0]!, rowCount }] },
          false,
          { ...NEW_TRELLIS, wireRows },
        ),
      );
    await save('5', '2');
    await save('5', '2');
    await save('6', '2');
    await save('6', '3');
    // The kvartal is there, only its material is not.
    expect(await save('6', '3')).toMatchObject({ ok: true, isMaterialLost: true });
    const parcelKeys = parcels.map((body) => body.clientUuid);
    expect(parcelKeys[1]).toBe(parcelKeys[0]);
    expect(parcelKeys[2]).not.toBe(parcelKeys[0]);
    expect(new Set(parcelKeys.slice(2)).size).toBe(1);
    const keys = materials.map((body) => body.clientUuid);
    expect(keys).toHaveLength(3);
    expect(keys[1]).not.toBe(keys[0]);
    expect(keys[2]).toBe(keys[1]);
    expect(parcelKeys).not.toContain(keys[0]);
  });
});
