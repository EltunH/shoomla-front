// Group BW8d, sub-slice BW8d2 = Z-20 (docs/inventory/drafts/z20-lock-delegate-notice.md «Behaviour table» rows 1-21,
// docs/inventory/drafts/bw8d-farm-settings-users.md section 6 rows Z-22 .. Z-24; owner Q501 a .. Q504 a): the period-lock
// delegate moves the lock forward through `PUT /v1/farm-settings/lock-date/forward`, the Sahib reads `lockNotice` in the
// lock modal and clears it with «Gördüm» (`PUT /v1/farm-settings/lock-notice`), the grant is
// `PUT /v1/users/{id}/period-lock-delegate {enabled}` and the flag `periodLockDelegate`.
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { kassaSummary } from '@/features/registry/kassaText';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { toast } from '@/shared/ui';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

const NOTE_DELEGATE =
  'Sizə həvalə edilib: kilidi yalnız irəli çəkə bilərsiniz (yeni dövrü bağlamaq). Dəyişiklik Sahibə bildirilir.';
const SEEN = 'Gördüm';
const SEEN_DONE = 'Bildiriş bağlandı';
const AT = '2026-11-20T05:23:00.000Z';

/** Quba locked on 30.09.2026, Şamaxı open; `delegate` gets the Sahib's grant. */
function seed(delegate?: string) {
  FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-09-30' };
  FARM_SETTINGS.f2 = { ...FARM_SETTINGS.f2!, lockDate: null };
  if (delegate)
    (ACCOUNTS[delegate] as unknown as Record<string, unknown>).periodLockDelegate = true;
}

/** A notice of Leyla's forward move on `farmId` (the Sahib has not seen it). */
function notice(farmId: string, patch: Record<string, unknown> = {}) {
  Object.assign(FARM_SETTINGS[farmId]!, {
    lockNotice: {
      byUserId: 'u-acc',
      at: AT,
      oldDate: '2026-09-30',
      newDate: '2026-10-31',
      ...patch,
    },
  });
}

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    status: response.status,
    ...((await response.json()) as {
      data?: Record<string, unknown>;
      error?: { code: string; rule?: string };
    }),
  };
}

/** The JSON bodies of every `method` request whose path ends with `path` (exact end: `/lock-date` is not `/forward`). */
function bodiesOf(method: string, path: string) {
  const seen: Promise<unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && new URL(request.url).pathname.endsWith(path))
      seen.push(request.clone().json());
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { count: () => seen.length, all: () => Promise.all(seen) };
}

/** «Sistem girişi & Rollar» as the Sahib and the row of `name`. */
async function openUsersRow(name: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const view = renderApp(ROUTES.registryTab('users'));
  const table = await screen.findByRole('table', { name: 'İstifadəçilər' });
  const find = () =>
    within(table)
      .getAllByRole('row', { hidden: true })
      .find((tr) => tr.querySelector('td p')?.textContent === name);
  await waitFor(() => expect(find()).toBeTruthy());
  return { ...view, row: find()! };
}

const strip = () => within(screen.getByRole('navigation', { name: t('finance.tabsLabel') }));
const CHIP = /^(Dövr kilidi|Kilid: .*)$/;

async function openLock(email: string, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByRole('heading', { name: t('shell.nav.finance') });
  await view.user.click(await strip().findByRole('button', { name: CHIP }));
  const dialog = within(await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }));
  await dialog.findByText(/Hazırkı kilid|Hazırda kilid yoxdur/);
  return { ...view, dialog };
}

type Scope = {
  getByLabelText: (text: string) => HTMLElement;
  getByRole: (role: 'button', options: { name: string }) => HTMLElement;
};
const typeDay = (dialog: Scope, day: string) =>
  fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), { target: { value: day } });
const saveOf = (dialog: Scope) =>
  dialog.getByRole('button', { name: t('finance.lockDialog.save') });

describe('Z-20 rows 1-11: the delegate moves the lock forward', () => {
  test('T-1 the delegate note, no «Kilidi götür», no read-only note; «Saxla» off until the date changes', async () => {
    seed('u-acc');
    const { dialog } = await openLock('muhasib@shoomla.az');
    expect(dialog.getByText(NOTE_DELEGATE)).toBeVisible();
    expect(dialog.queryByText(t('finance.lockDialog.notOwner'))).toBeNull();
    expect(dialog.queryByRole('button', { name: t('finance.lockDialog.clear') })).toBeNull();
    expect(saveOf(dialog)).toBeDisabled();
  });

  test('T-2 a later day: no reason field, «Saxla» on', async () => {
    seed('u-acc');
    const { dialog } = await openLock('muhasib@shoomla.az');
    typeDay(dialog, '2026-10-31');
    expect(dialog.queryByPlaceholderText(t('finance.lockDialog.reasonPlaceholder'))).toBeNull();
    expect(saveOf(dialog)).toBeEnabled();
  });

  test('T-3 save: PUT /lock-date/forward body exactly {farmId, updatedAt, lockDate}; toast, closes, chip', async () => {
    seed('u-acc');
    const forward = bodiesOf('PUT', '/farm-settings/lock-date/forward');
    const owner = bodiesOf('PUT', '/farm-settings/lock-date');
    const token = FARM_SETTINGS.f1!.updatedAt;
    const { dialog, user } = await openLock('muhasib@shoomla.az');
    typeDay(dialog, '2026-10-31');
    await user.click(saveOf(dialog));
    expect(
      await screen.findByText(
        t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '31.10.2026' }),
      ),
    ).toBeVisible();
    expect(await forward.all()).toEqual([
      { farmId: 'f1', updatedAt: token, lockDate: '2026-10-31' },
    ]);
    expect(owner.count()).toBe(0);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: t('finance.lockDialog.title') })).toBeNull(),
    );
    expect(
      await strip().findByRole('button', {
        name: t('finance.lockedUntil', { date: '31.10.2026' }),
      }),
    ).toBeVisible();
  });

  test('T-4 «Bütün bağlara eyni»: one PUT, alsoFarms with their own tokens; toast «bütün bağlar (2)»', async () => {
    seed('u-acc');
    const forward = bodiesOf('PUT', '/farm-settings/lock-date/forward');
    const [quba, samaxi] = [FARM_SETTINGS.f1!.updatedAt, FARM_SETTINGS.f2!.updatedAt];
    const { dialog, user } = await openLock('muhasib@shoomla.az');
    await user.click(
      dialog.getByRole('button', { name: t('finance.lockDialog.scopeAll', { n: 2 }) }),
    );
    typeDay(dialog, '2026-10-31');
    await user.click(saveOf(dialog));
    expect(
      await screen.findByText(
        t('finance.lockDialog.done', { scope: 'bütün bağlar (2)', date: '31.10.2026' }),
      ),
    ).toBeVisible();
    expect(await forward.all()).toEqual([
      {
        farmId: 'f1',
        updatedAt: quba,
        lockDate: '2026-10-31',
        alsoFarms: [{ farmId: 'f2', updatedAt: samaxi }],
      },
    ]);
    expect([FARM_SETTINGS.f1?.lockDate, FARM_SETTINGS.f2?.lockDate]).toEqual([
      '2026-10-31',
      '2026-10-31',
    ]);
  });

  test('T-5 an earlier or emptied day: the back-blocked box, «Saxla» off, nothing sent', async () => {
    seed('u-acc');
    const forward = bodiesOf('PUT', '/farm-settings/lock-date/forward');
    const { dialog } = await openLock('muhasib@shoomla.az');
    typeDay(dialog, '2026-08-31');
    expect(dialog.getByText(t('finance.lockDialog.backBlocked'))).toBeVisible();
    expect(saveOf(dialog)).toBeDisabled();
    typeDay(dialog, '');
    expect(dialog.getByText(t('finance.lockDialog.backBlocked'))).toBeVisible();
    expect(saveOf(dialog)).toBeDisabled();
    expect(forward.count()).toBe(0);
  });

  test('T-6 the Sahib moved the lock to 15.11 meanwhile: 403 R-52-forward → back-blocked toast, the dates re-read', async () => {
    seed('u-acc');
    const { dialog, user } = await openLock('muhasib@shoomla.az');
    FARM_SETTINGS.f1 = {
      ...FARM_SETTINGS.f1!,
      lockDate: '2026-11-15',
      updatedAt: '2026-11-19T10:00:00.000Z',
    };
    const errors = vi.spyOn(toast, 'error');
    typeDay(dialog, '2026-10-31');
    await user.click(saveOf(dialog));
    await waitFor(() => expect(errors).toHaveBeenCalledWith(t('finance.lockDialog.backBlocked')));
    expect(await dialog.findByText(/Quba Bağı — 15\.11\.2026/)).toBeVisible();
    expect(FARM_SETTINGS.f1.lockDate).toBe('2026-11-15');
  });

  test('T-7 the same date as the lock: «Saxla» off, nothing sent', async () => {
    seed('u-acc');
    const forward = bodiesOf('PUT', '/farm-settings/lock-date/forward');
    const { dialog } = await openLock('muhasib@shoomla.az');
    typeDay(dialog, '2026-10-31');
    typeDay(dialog, '2026-09-30');
    expect(saveOf(dialog)).toBeDisabled();
    expect(forward.count()).toBe(0);
  });

  test('T-8 today or later: 422 R-52-date → the date toast, the modal stays', async () => {
    seed('u-acc');
    const { dialog, user } = await openLock('muhasib@shoomla.az');
    typeDay(dialog, '2099-01-01');
    await user.click(saveOf(dialog));
    expect(await screen.findByText(t('finance.lockDialog.errors.date'))).toBeVisible();
    expect(screen.getByRole('dialog', { name: t('finance.lockDialog.title') })).toBeVisible();
    expect(FARM_SETTINGS.f1?.lockDate).toBe('2026-09-30');
  });

  test('T-9 a double click on «Saxla»: one PUT, one toast', async () => {
    seed('u-acc');
    const forward = bodiesOf('PUT', '/farm-settings/lock-date/forward');
    const { dialog } = await openLock('muhasib@shoomla.az');
    typeDay(dialog, '2026-10-31');
    await slowDoubleClick(saveOf(dialog));
    const done = t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '31.10.2026' });
    expect(await screen.findByText(done)).toBeVisible();
    expect(forward.count()).toBe(1);
    expect(screen.getAllByText(done)).toHaveLength(1);
  });

  test('T-10 the grant taken away meanwhile: 403 → the forbidden toast; /auth/me re-read, the modal turns read-only', async () => {
    seed('u-acc');
    const { dialog, user } = await openLock('muhasib@shoomla.az');
    // Taken away as the save leaves: earlier, the 403 of the day's preview would turn the modal read-only first.
    const takeAway = ({ request }: { request: Request }) => {
      if (request.method === 'PUT' && request.url.endsWith('/lock-date/forward'))
        (ACCOUNTS['u-acc'] as unknown as Record<string, unknown>).periodLockDelegate = false;
    };
    server.events.on('request:start', takeAway);
    onTestFinished(() => {
      server.events.removeListener('request:start', takeAway);
    });
    typeDay(dialog, '2026-10-31');
    await user.click(saveOf(dialog));
    expect(await screen.findByText(t('common.errors.forbidden'))).toBeVisible();
    expect(await dialog.findByText(t('finance.lockDialog.notOwner'))).toBeVisible();
    expect(dialog.queryByText(NOTE_DELEGATE)).toBeNull();
  });

  test('T-11 409 on /forward: the stale toast, the dates re-read, the picked day stays', async () => {
    seed('u-acc');
    server.use(
      http.put(`${v1}/farm-settings/lock-date/forward`, () =>
        HttpResponse.json(
          { error: { code: 'STALE_UPDATE', message: 'stale', rule: '3.0.4' } },
          { status: 409 },
        ),
      ),
    );
    const settingsReads = recordRequests('GET', /\/v1\/farm-settings$/);
    const { dialog, user } = await openLock('muhasib@shoomla.az');
    const before = settingsReads.length;
    typeDay(dialog, '2026-10-31');
    await user.click(saveOf(dialog));
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
    await waitFor(() => expect(settingsReads.length).toBeGreaterThan(before));
    expect(dialog.getByLabelText(t('finance.lockDialog.date'))).toHaveValue('2026-10-31');
  });
});

describe('Z-20 rows 12-19: the Sahib reads the notice and clears it', () => {
  const line = (farm: string, from = '30.09.2026', at = AT) =>
    `Leyla Məmmədova dövr kilidini dəyişdi: dövr kilidi · ${farm}: ${from} → 31.10.2026 · ${formatDateTime(at)}`;

  test('T-12 the amber line with «Gördüm» on the farm with the notice', async () => {
    seed();
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-10-31' };
    notice('f1');
    const { dialog } = await openLock('sahib@shoomla.az');
    expect(await dialog.findByText(line('Quba Bağı'))).toBeVisible();
    expect(dialog.getByRole('button', { name: SEEN })).toBeVisible();
  });

  test('T-12b an old date that was null shows «—»', async () => {
    seed();
    notice('f1', { oldDate: null });
    const { dialog } = await openLock('sahib@shoomla.az');
    expect(await dialog.findByText(line('Quba Bağı', '—'))).toBeVisible();
  });

  test('T-13 the Sahib’s own move keeps the notice', async () => {
    seed();
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-10-31' };
    notice('f1');
    const { dialog, user } = await openLock('sahib@shoomla.az');
    typeDay(dialog, '2026-11-01');
    await user.click(saveOf(dialog));
    expect(
      await screen.findByText(
        t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '01.11.2026' }),
      ),
    ).toBeVisible();
    expect(FARM_SETTINGS.f1.lockNotice).toMatchObject({ at: AT });
    await user.click(await strip().findByRole('button', { name: CHIP }));
    const again = within(
      await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }),
    );
    expect(await again.findByText(line('Quba Bağı'))).toBeVisible();
  });

  test('T-14 «Gördüm»: PUT /lock-notice {farmId, at}; toast; the line goes; the modal stays', async () => {
    seed();
    notice('f1');
    const seen = bodiesOf('PUT', '/farm-settings/lock-notice');
    const { dialog, user } = await openLock('sahib@shoomla.az');
    await user.click(await dialog.findByRole('button', { name: SEEN }));
    expect(await screen.findByText(SEEN_DONE)).toBeVisible();
    expect(await seen.all()).toEqual([{ farmId: 'f1', at: AT }]);
    await waitFor(() => expect(dialog.queryByText(line('Quba Bağı'))).toBeNull());
    expect(screen.getByRole('dialog', { name: t('finance.lockDialog.title') })).toBeVisible();
    expect(FARM_SETTINGS.f1?.lockNotice ?? null).toBeNull();
  });

  test('T-15 a double click on «Gördüm»: one PUT, no 409 toast', async () => {
    seed();
    notice('f1');
    const seen = bodiesOf('PUT', '/farm-settings/lock-notice');
    const { dialog } = await openLock('sahib@shoomla.az');
    await slowDoubleClick(await dialog.findByRole('button', { name: SEEN }));
    expect(await screen.findByText(SEEN_DONE)).toBeVisible();
    expect(seen.count()).toBe(1);
    expect(screen.queryByText(t('common.errors.stale'))).toBeNull();
  });

  test('T-16 «Gördüm» after a newer forward move: 409, the newer notice shows (old date kept), no success toast', async () => {
    seed('u-acc');
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, lockDate: '2026-10-15' };
    notice('f1', { newDate: '2026-10-15' });
    const { dialog, user } = await openLock('sahib@shoomla.az');
    await dialog.findByRole('button', { name: SEEN });
    const moved = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      updatedAt: FARM_SETTINGS.f1.updatedAt,
      lockDate: '2026-10-31',
    });
    expect(moved.status).toBe(200);
    const at = FARM_SETTINGS.f1.lockNotice?.at ?? '';
    await user.click(dialog.getByRole('button', { name: SEEN }));
    expect(await dialog.findByText(line('Quba Bağı', '30.09.2026', at))).toBeVisible();
    expect(screen.queryByText(SEEN_DONE)).toBeNull();
    expect(FARM_SETTINGS.f1.lockNotice).toMatchObject({
      oldDate: '2026-09-30',
      newDate: '2026-10-31',
    });
  });

  test('T-17 the delegate, a Mühasib without the grant and the Baxış never see a notice', async () => {
    seed('u-acc');
    notice('f1');
    const delegate = await openLock('muhasib@shoomla.az');
    expect(delegate.dialog.queryByRole('button', { name: SEEN })).toBeNull();
    expect(delegate.dialog.queryByText(/dövr kilidini dəyişdi/)).toBeNull();
    cleanup();
    (ACCOUNTS['u-acc'] as unknown as Record<string, unknown>).periodLockDelegate = false;
    const plain = await openLock('muhasib@shoomla.az');
    expect(plain.dialog.getByText(t('finance.lockDialog.notOwner'))).toBeVisible();
    expect(saveOf(plain.dialog)).toBeDisabled();
    expect(plain.dialog.queryByText(/dövr kilidini dəyişdi/)).toBeNull();
    cleanup();
    const viewer = await openLock('baxis@shoomla.az');
    expect(viewer.dialog.queryByText(/dövr kilidini dəyişdi/)).toBeNull();
    const answer = await send('muhasib@shoomla.az', 'GET', '/farm-settings?farmId=f1');
    expect(answer.data).toMatchObject({ lockNotice: null });
  });

  test('T-18 «Bütün bağlar»: read-only, every farm’s notice with its own «Gördüm» (Q503 a)', async () => {
    seed();
    notice('f1');
    notice('f2', { oldDate: null, at: '2026-11-19T08:00:00.000Z' });
    const seen = bodiesOf('PUT', '/farm-settings/lock-notice');
    const { dialog, user } = await openLock('sahib@shoomla.az', ALL_FARMS);
    expect(await dialog.findByText(line('Quba Bağı'))).toBeVisible();
    expect(dialog.getByText(line('Şamaxı Bağı', '—', '2026-11-19T08:00:00.000Z'))).toBeVisible();
    expect(dialog.queryByRole('button', { name: t('finance.lockDialog.save') })).toBeNull();
    const buttons = dialog.getAllByRole('button', { name: SEEN });
    expect(buttons).toHaveLength(2);
    await user.click(buttons[1]!);
    expect(await screen.findByText(SEEN_DONE)).toBeVisible();
    expect(await seen.all()).toEqual([{ farmId: 'f2', at: '2026-11-19T08:00:00.000Z' }]);
    await waitFor(() => expect(dialog.getAllByRole('button', { name: SEEN })).toHaveLength(1));
    expect(dialog.getByText(line('Quba Bağı'))).toBeVisible();
  });
});

describe('Z-20 row 21, Z-22 .. Z-24: the grant, the reason minimum, the rename', () => {
  test('T-19 «Dövr kilidini idarə edir» on / off: PUT /users/{id}/period-lock-delegate {enabled}; toasts', async () => {
    const puts = bodiesOf('PUT', '/users/u-man/period-lock-delegate');
    const { user, row } = await openUsersRow('Tural Quliyev');
    await user.click(within(row).getByRole('button', { name: t('registry.kassa.hint') }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Kassa icazəsi' }));
    await user.click(dialog.getByRole('switch', { name: 'Dövr kilidini idarə edir' }));
    expect(await screen.findByText('Tural Quliyev — dövr kilidi həvaləsi verildi')).toBeVisible();
    await user.click(dialog.getByRole('switch', { name: 'Dövr kilidini idarə edir' }));
    const ask = within(
      await screen.findByRole('dialog', { name: 'Tural Quliyev — dövr kilidi həvaləsi alınsın?' }),
    );
    await user.click(ask.getByRole('button', { name: 'Həvaləni al' }));
    expect(await screen.findByText('Tural Quliyev — dövr kilidi həvaləsi alındı')).toBeVisible();
    expect(await puts.all()).toEqual([{ enabled: true }, { enabled: false }]);
  });

  test('T-19b the mock grant: an owner 422 R-52-delegate; a deactivated person 422 3.2.5-inactive; the same value 200', async () => {
    const owner = await send('sahib@shoomla.az', 'PUT', '/users/u-owner/period-lock-delegate', {
      enabled: true,
    });
    expect([owner.status, owner.error?.rule]).toEqual([422, 'R-52-delegate']);
    const inactive = await send('sahib@shoomla.az', 'PUT', '/users/u-sebuhi/period-lock-delegate', {
      enabled: true,
    });
    expect([inactive.status, inactive.error?.rule]).toEqual([422, '3.2.5-inactive']);
    const same = await send('sahib@shoomla.az', 'PUT', '/users/u-man/period-lock-delegate', {
      enabled: false,
    });
    expect([same.status, same.data?.periodLockDelegate]).toEqual([200, false]);
  });

  test('T-19c the mock routes: /lock-date is the Sahib’s; /forward refuses a pull back (R-52-forward), no grant, and a reason key', async () => {
    seed('u-acc');
    const token = () => FARM_SETTINGS.f1?.updatedAt;
    const viaOwnerRoute = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date', {
      farmId: 'f1',
      lockDate: '2026-10-10',
      updatedAt: token(),
    });
    expect(viaOwnerRoute.status).toBe(403);
    const back = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-09-01',
      updatedAt: token(),
    });
    expect([back.status, back.error?.rule]).toEqual([403, 'R-52-forward']);
    const withReason = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-10-10',
      updatedAt: token(),
      reason: 'irəli',
    });
    expect(withReason.status).toBe(422);
    const ownerForward = await send('sahib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-10-05',
      updatedAt: token(),
    });
    expect(ownerForward.status).toBe(200);
    expect(FARM_SETTINGS.f1?.lockNotice ?? null).toBeNull();
    const forward = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-10-10',
      updatedAt: token(),
    });
    const [farm] = forward.data!.farms as Record<string, unknown>[];
    expect(farm).toMatchObject({ farmId: 'f1', lockDate: '2026-10-10', lockNotice: null });
    // The Mühasib reads every count (salaries too); the Manager's null counts are D1-4 (BW8d1, now on `/forward`).
    expect(Object.keys(farm!.openItems as object).toSorted()).toEqual([
      'pendingAttendanceDays',
      'pendingWorkRows',
      'unbookedSalaryMonths',
      'unpricedBatches',
    ]);
    const ownerRead = await send('sahib@shoomla.az', 'GET', '/farm-settings?farmId=f1');
    expect(ownerRead.data?.lockNotice).toMatchObject({
      byUserId: 'u-acc',
      byName: 'Leyla Məmmədova',
      oldDate: '2026-10-05',
      newDate: '2026-10-10',
    });
    const notOwner = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-notice', {
      farmId: 'f1',
      at: (ownerRead.data?.lockNotice as { at?: string } | undefined)?.at,
    });
    expect(notOwner.status).toBe(403);
    (ACCOUNTS['u-acc'] as unknown as Record<string, unknown>).periodLockDelegate = false;
    const noGrant = await send('muhasib@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate: '2026-10-20',
      updatedAt: token(),
    });
    expect([noGrant.status, noGrant.error?.code, noGrant.error?.rule]).toEqual([
      403,
      'FORBIDDEN_SCOPE',
      undefined,
    ]);
  });

  test('Z-22 the Sahib’s pull-back reason: «sə» the field error «ən azı 3», «səb» saves (Q504 a)', async () => {
    seed();
    const owner = bodiesOf('PUT', '/farm-settings/lock-date');
    const { dialog, user } = await openLock('sahib@shoomla.az');
    typeDay(dialog, '2026-09-01');
    const reason = dialog.getByPlaceholderText(t('finance.lockDialog.reasonPlaceholder'));
    await user.type(reason, 'sə');
    expect(dialog.getByText(t('validation.reasonTooShort'))).toBeVisible();
    expect(reason).toHaveAttribute('aria-invalid', 'true');
    expect(saveOf(dialog)).toBeDisabled();
    await user.type(reason, 'b');
    expect(dialog.queryByText(t('validation.reasonTooShort'))).toBeNull();
    await user.click(saveOf(dialog));
    expect(
      await screen.findByText(
        t('finance.lockDialog.done', { scope: 'Quba Bağı', date: '01.09.2026' }),
      ),
    ).toBeVisible();
    expect(await owner.all()).toEqual([
      expect.objectContaining({ farmId: 'f1', lockDate: '2026-09-01', reason: 'səb' }),
    ]);
  });

  test('Z-23 the users table kassa summary of a delegate reads periodLockDelegate', async () => {
    (ACCOUNTS['u-man'] as unknown as Record<string, unknown>).periodLockDelegate = true;
    const { row } = await openUsersRow('Tural Quliyev');
    expect(within(row).getByRole('button', { name: t('registry.kassa.hint') })).toHaveTextContent(
      'dövr kilidi',
    );
    expect(kassaSummary({ farms: [], periodLockDelegate: true }, t)).toBe('dövr kilidi');
    const me = await send('menecer@shoomla.az', 'GET', '/auth/me');
    expect(me.data).toMatchObject({ periodLockDelegate: true });
    expect(me.data).not.toHaveProperty('lockManager');
  });

  test('Z-24 /lock-manager and lockManager are gone', () => {
    for (const file of [
      'src/features/registry/api/usersApi.ts',
      'src/features/auth/schemas.ts',
      'src/mocks/users.ts',
      'src/mocks/handlers/users.ts',
      'src/mocks/handlers/auth.ts',
      'src/features/finance/components/PeriodLockDialog.tsx',
    ]) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/lockManager|lock-manager/);
    }
  });
});
