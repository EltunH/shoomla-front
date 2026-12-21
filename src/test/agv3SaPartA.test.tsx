import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { z } from 'zod';
import { useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { apiError } from '@/mocks/respond';
import { apiRequest } from '@/shared/api';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

// AGV3-SA part A: the gaps of docs/inventory/drafts/sa-{shell,customers,licences,sessions,audit,tenant}.md.

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const endRoute = `${env.apiBaseUrl}/v1/platform/organizations/:orgId/sessions/:sessionId/end`;

function seedLive(minutesLeft = 30, entryToken?: string) {
  const now = Date.now();
  const sessionId = `ps-agv3-${String(now)}`;
  platformDb.sessions.unshift({
    sessionId,
    orgId: 'org-1',
    orgName: 'Şəfa Bağları MMC',
    platformAdminId: 'pa-1',
    platformAdminName: 'Elçin Rəhimov',
    mode: 'A',
    reason: 'Müştəri ilə birlikdə test yoxlaması',
    startedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + minutesLeft * 60_000).toISOString(),
    maxExpiresAt: new Date(now + 120 * 60_000).toISOString(),
    endedAt: null,
    extensionCount: 0,
  });
  if (entryToken) platformDb.entryTokens.set(entryToken, sessionId);
  return platformDb.sessions[0]!;
}

async function signIn(path = '/platform/login') {
  const ctx = renderApp(path);
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

async function openNav(ctx: Awaited<ReturnType<typeof signIn>>, name: RegExp) {
  await ctx.user.click(screen.getByRole('link', { name }));
}

describe('AGV3-SA A — audit page (SA-1, SA-3, SA-10, SA-26)', () => {
  test('rows show the detail with the reason, the mode words and the total', async () => {
    const ctx = await signIn();
    await openNav(ctx, /Platforma auditi/i);
    expect(
      await screen.findByText(
        'Aktiv → Dondurulub · səbəb: Ödəniş gecikməsi — müqavilə yenilənməyib',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Səssiz giriş — müştəri auditinə yazılmır')).toBeInTheDocument();
    expect(screen.getAllByText('B · səssiz').length).toBeGreaterThan(0);
    expect(screen.getAllByText('A · auditli').length).toBeGreaterThan(0);
    expect(screen.getByText(/Cəmi 7 qeyd\./)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Müştəri və ya səbəb ilə axtar...')).toBeInTheDocument();
    // Nav counts (P:852): customers and journal rows.
    expect(screen.getByRole('link', { name: /Müştərilər\s*4/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Platforma auditi\s*7/ })).toBeInTheDocument();
  });

  test('an export row reads «Müştəri siyahısı · N sətir»', async () => {
    const ctx = await signIn();
    await openNav(ctx, /Müştərilər/i);
    await screen.findByText('Xaçmaz Aqro');
    await ctx.user.click(screen.getByRole('button', { name: /CSV ixrac/i }));
    await screen.findByText('CSV faylı endirildi');
    await openNav(ctx, /Platforma auditi/i);
    expect(await screen.findByText('Müştəri siyahısı · 4 sətir')).toBeInTheDocument();
  });
});

describe('AGV3-SA A — customers (SA-7, SA-11, SA-35, SI-5, SI-16)', () => {
  test('crop filter offers the backend product codes, unknown code shows the backend name', async () => {
    const ctx = await signIn();
    await openNav(ctx, /Müştərilər/i);
    await screen.findByText('Xaçmaz Aqro');
    const crop = screen.getByLabelText('Məhsul filtri');
    const options = within(crop)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(options).toEqual([
      'Bütün məhsullar',
      'Alma',
      'Üzüm',
      'Armud',
      'Şaftalı',
      'Nar',
      'Digər',
    ]);
    expect(screen.getByText('Digər, Qoz')).toBeInTheDocument();
    expect(screen.queryByText(/WALNUT/)).toBeNull();

    await ctx.user.selectOptions(crop, 'PEAR');
    await waitFor(() => expect(screen.queryByText('Xaçmaz Aqro')).toBeNull());
    expect(screen.getByText('Şəfa Bağları MMC')).toBeInTheDocument();
    expect(screen.getByText('4 müştəri · süzgəcdən sonra 1')).toBeInTheDocument();
  });

  test('sort by name orders A–Z; rows show health words, date only, a pager on one page', async () => {
    const ctx = await signIn();
    await openNav(ctx, /Müştərilər/i);
    await screen.findByText('Xaçmaz Aqro');
    expect(screen.getByText('4 müştəri · süzgəcdən sonra 4')).toBeInTheDocument();
    expect(screen.getByText('1–4 / 4')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '‹ Əvvəlki' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Növbəti ›' })).toBeDisabled();
    expect(screen.getAllByText(/^(Sağlam|Diqqət|Risk)$/).length).toBe(4);
    expect(screen.queryByText(/\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}/)).toBeNull();

    await ctx.user.selectOptions(screen.getByLabelText('Sıralama'), 'name');
    await waitFor(() => {
      const names = screen
        .getAllByRole('button', { name: /MMC|Aqro|Təsərrüfatı|Fındıq/ })
        .map((b) => b.querySelector('span')?.textContent);
      // The order is the backend's `sort=name` (BR-171); the mock collates with the runtime's «az» rules.
      expect(names).toEqual(
        ['Şəfa Bağları MMC', 'Xaçmaz Aqro', 'Göyçay Nar Təsərrüfatı', 'Zaqatala Qoz-Fındıq'].sort(
          (a, b) => a.localeCompare(b, 'az'),
        ),
      );
      expect(names[0]).toBe('Göyçay Nar Təsərrüfatı');
    });

    await ctx.user.type(screen.getByLabelText(/Ad, sahib, rayon/i), 'zzzz');
    expect(await screen.findByText('Süzgəcə uyğun müştəri yoxdur.')).toBeInTheDocument();
  });
});

describe('AGV3-SA A — create dialog (SA-20, SA-28, SA-32, SI-3)', () => {
  test('asks before closing with typed input, refuses a malformed e-mail, guards the one-time link', async () => {
    const ctx = await signIn();
    await openNav(ctx, /Müştərilər/i);
    await ctx.user.click(await screen.findByRole('button', { name: /Yeni müştəri/i }));
    const dialog = await screen.findByRole('dialog');
    await ctx.user.type(within(dialog).getByLabelText(/Təsərrüfat adı/i), 'Lənkəran Sitrus');
    await ctx.user.keyboard('{Escape}');
    const ask = await screen.findByRole('dialog', { name: ASK });
    await ctx.user.click(within(ask).getByRole('button', { name: /Formaya qayıt/i }));

    await ctx.user.type(within(dialog).getByLabelText(/Sahibin adı/i), 'Samir');
    await ctx.user.type(within(dialog).getByLabelText(/Sahibin e-poçtu/i), 'not-an-email');
    await ctx.user.click(within(dialog).getByRole('button', { name: /^Yarat$/ }));
    expect(await within(dialog).findByText('Sahibin e-poçtu düzgün deyil')).toBeInTheDocument();
    expect(platformDb.orgs).toHaveLength(4);

    const email = within(dialog).getByLabelText(/Sahibin e-poçtu/i);
    await ctx.user.clear(email);
    await ctx.user.type(email, 'samir@sitrus.az');
    await ctx.user.click(within(dialog).getByRole('button', { name: /^Yarat$/ }));
    await within(dialog).findByText(/Birdəfəlik dəvət linki/i);

    // Clipboard refused: the link is selected for a manual copy, the admin is told.
    const writeText = vi.fn(() => Promise.reject(new Error('denied')));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await ctx.user.click(within(dialog).getByRole('button', { name: /Linki kopyala/i }));
    expect(
      await screen.findByText('Kopyalamaq alınmadı — linki seçib əl ilə kopyalayın'),
    ).toBeInTheDocument();

    // The link view asks before any close.
    await ctx.user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  });
});

describe('AGV3-SA A — sessions page and banner (SA-8, SA-22, SA-29, SA-39, SA-40, SI-6, SI-7, SI-10)', () => {
  test('live card has six fields; ending asks first and then clears the card', async () => {
    seedLive();
    const ctx = await signIn();
    await openNav(ctx, /Sessiyalar/i);
    const card = (await screen.findByRole('heading', { name: 'Aktiv sessiya' })).parentElement!;
    for (const label of ['Müştəri', 'Rejim', 'Admin', 'Başladı', 'Qalan', 'Səbəb']) {
      expect(within(card).getByText(label)).toBeInTheDocument();
    }
    expect(within(card).getByText('Elçin Rəhimov')).toBeInTheDocument();
    expect(within(card).getByText(/^\d{2}:\d{2}$/)).toBeInTheDocument();
    expect(within(card).getByText('A · auditli')).toBeInTheDocument();
    // LT (lt-platform.md PL-4): the session rule moved into the h1 «i» (ltPlatformText.test.tsx).

    await ctx.user.click(within(card).getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    expect(platformDb.sessions[0]!.endedAt).toBeNull();
    await ctx.user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    // The toast, and the history's journal rows with the same action word (SI-10).
    expect((await screen.findAllByText('Sessiya bitdi')).length).toBeGreaterThan(1);
    expect(
      await screen.findByText(
        'Aktiv sessiya yoxdur. Sessiya müştəri profilindəki «Profilə daxil ol» düyməsi ilə başlayır.',
      ),
    ).toBeInTheDocument();
  });

  test('an end refused by the server shows success only when the re-read session is gone', async () => {
    const live = seedLive();
    server.use(
      http.post(endRoute, () => {
        live.endedAt = new Date().toISOString();
        return apiError(409, 'STALE_UPDATE', 'Session already ended');
      }),
    );
    const ctx = await signIn();
    await openNav(ctx, /Sessiyalar/i);
    const card = (await screen.findByRole('heading', { name: 'Aktiv sessiya' })).parentElement!;
    await ctx.user.click(within(card).getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await ctx.user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    expect(await screen.findByText('Sessiya bitdi')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/Aktiv sessiya:/)).toBeNull());
  });

  test('an end refused while the session is still live keeps it and says so', async () => {
    seedLive();
    server.use(http.post(endRoute, () => apiError(404, 'NOT_FOUND', 'Live session not found')));
    const ctx = await signIn();
    const banner = await screen.findByText(/Aktiv sessiya: Şəfa Bağları MMC · A · auditli/);
    await ctx.user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await ctx.user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    expect(await screen.findByText('Sessiyanı bitirmək mümkün olmadı')).toBeInTheDocument();
    expect(screen.queryByText('Sessiya bitdi')).toBeNull();
    expect(banner).toBeInTheDocument();
  });

  test('at the 120-min cap «+15 dəq» stays clickable and states the rule', async () => {
    const live = seedLive();
    live.expiresAt = live.maxExpiresAt;
    const ctx = await signIn();
    await screen.findByText(/Aktiv sessiya:/);
    const extend = screen.getByRole('button', { name: /\+15 dəq/i });
    expect(extend).toBeEnabled();
    await ctx.user.click(extend);
    expect(
      await screen.findByText(
        'Uzatma limiti: sessiya ən çox 120 dəq ola bilər — yeni səbəblə yeni sessiya açın',
      ),
    ).toBeInTheDocument();
    expect(live.extensionCount).toBe(0);
  });

  test('expiry closes the banner with a warning', async () => {
    seedLive(0.03);
    await signIn();
    expect(
      await screen.findByText('Sessiyanın vaxtı bitdi — bağlandı', {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/Aktiv sessiya:/)).toBeNull());
  });
});

describe('AGV3-SA A — sign-out and tenant bar (SA-29, SA-30, SA-31)', () => {
  test('platform sign-out ends the org-entry tenant session and its caches', async () => {
    seedLive(30, 'mock-entry-agv3-out');
    const ctx = await signIn();
    useSessionStore.getState().startSession('mock-entry-agv3-out', { platformEntry: true });
    ctx.queryClient.setQueryData(['lands', 'tenant-probe'], { x: 1 });
    await ctx.user.click(screen.getByRole('button', { name: /Çıxış/i }));
    await waitFor(() => expect(ctx.router.state.location.pathname).toBe('/platform/login'));
    expect(useSessionStore.getState().accessToken).toBeNull();
    expect(useSessionStore.getState().isPlatformEntry).toBe(false);
    expect(ctx.queryClient.getQueryData(['lands', 'tenant-probe'])).toBeUndefined();
  });

  test('tenant bar end asks first; a failed end with the session still live stays and says so', async () => {
    seedLive(30, 'mock-entry-agv3-bar');
    server.use(
      http.post(`${env.apiBaseUrl}/v1/auth/platform-session/end`, () =>
        apiError(500, 'INTERNAL', 'boom'),
      ),
    );
    useSessionStore.getState().startSession('mock-entry-agv3-bar', { platformEntry: true });
    const ctx = renderApp('/');
    const bar = await screen.findByText(/Shoomla dəstək/i);
    expect(bar).toHaveTextContent('A — auditli');
    await ctx.user.click(screen.getByRole('button', { name: /Sessiyanı bitir/i }));
    const confirm = await screen.findByRole('dialog', { name: 'Sessiya bitirilsin?' });
    await ctx.user.click(within(confirm).getByRole('button', { name: /Sessiyanı bitir/i }));
    expect(await screen.findByText('Sessiyanı bitirmək mümkün olmadı')).toBeInTheDocument();
    expect(ctx.router.state.location.pathname).toBe('/');
    fireEvent.keyDown(document.body, { key: 'Escape' });
  });

  // SA-46: the move to /platform renders in a transition, so the customer app stays mounted a moment after the end
  // answered; a customer read that starts then meets the ended token (401). Seen 2026-12-10: the dashboard's
  // `/v1/varieties` read did, and the 401 path sent the admin to the customer /login instead of the panel. The same
  // path runs when the session ends elsewhere (expiry, «Sessiyanı bitir» in the panel's tab): the read is refused here.
  test('a customer read refused under an ended org-entry session returns to the panel, not the customer login', async () => {
    const live = seedLive(30, 'mock-entry-agv3-late');
    useSessionStore.getState().startSession('mock-entry-agv3-late', { platformEntry: true });
    const ctx = renderApp('/');
    const visited: string[] = [];
    ctx.router.subscribe((state) => visited.push(state.location.pathname));
    await screen.findByText(/Shoomla dəstək/i);
    live.endedAt = new Date().toISOString();
    await apiRequest('/varieties', z.unknown()).catch(() => undefined);
    await waitFor(() => expect(ctx.router.state.location.pathname).toBe('/platform/login'));
    expect(visited).not.toContain('/login');
    expect(useSessionStore.getState().accessToken).toBeNull();
  });
});

describe('AGV3-SA A — overview (SA-14)', () => {
  test('alert rows read «title — customer» over the sub line; bars have a legend; the rule footnote is shown', async () => {
    await signIn();
    // SA P:105 (row), P:721 (suspended: the reason is the sub line).
    const row = await screen.findByRole('button', {
      name: /^Hesab dondurulub — Zaqatala Qoz-Fındıq\s*Ödəniş gecikməsi — müqavilə yenilənməyib$/,
    });
    expect(within(row).getByText('›')).toBeInTheDocument();
    // SA P:119-122 legend, P:158 footnote.
    expect(screen.getByText('əkilmiş')).toBeInTheDocument();
    expect(screen.getByText('əkilməmiş')).toBeInTheDocument();
    // LT (lt-platform.md PL-2): the figure rule moved into the crop table «i» (ltPlatformText.test.tsx).
  });
});

describe('AGV3-SA A — licences (SA-16, SA-23, SI-13)', () => {
  test('KPIs come from the statistics read, the list pages from the backend', async () => {
    const ctx = await signIn();
    await openNav(ctx, /^Lisenziya$/i);
    // LT (lt-platform.md PL-3): the R-51 line moved into the h1 «i» (ltPlatformText.test.tsx).
    await screen.findByText('7 gündə bitən');
    // LIC2b (Q736 b, Q749 a): «30 gündə bitən» became «7 gündə bitən» and «Gecikən».
    const kpi = screen.getByText('7 gündə bitən').closest('div')!.parentElement!;
    // LT5 (lt5-system-dialogs.md LT5Y-6): «ödəniş / sınaq» moved into the «i», the «Limiti dolan» sub line went.
    expect(kpi).not.toHaveTextContent('ödəniş / sınaq');
    expect(screen.getByText(/% dolu$/)).toBeInTheDocument();
    expect(screen.queryByText('əlavə bağ satışı imkanı')).toBeNull();
    expect(screen.getByText('1–4 / 4')).toBeInTheDocument();
    expect(screen.getAllByText(/^\d+ gün( keçib)?$/).length).toBeGreaterThan(0);
  });
});
