import { screen, waitFor, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { renderApp } from './renderApp';

// AGV3-SA part B1: the customer profile gaps of docs/inventory/drafts/sa-profile.md (head, alerts, tabs).

function seedLive(orgId = 'org-1', orgName = 'Şəfa Bağları MMC') {
  const now = Date.now();
  platformDb.sessions.unshift({
    sessionId: `ps-b1-${String(now)}`,
    orgId,
    orgName,
    platformAdminId: 'pa-1',
    platformAdminName: 'Elçin Rəhimov',
    mode: 'A',
    reason: 'Müştəri ilə birlikdə test yoxlaması',
    startedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 30 * 60_000).toISOString(),
    maxExpiresAt: new Date(now + 120 * 60_000).toISOString(),
    endedAt: null,
    extensionCount: 0,
  });
}

async function openProfile(orgId = 'org-1') {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(`/platform/customers/${orgId}`);
  await screen.findByRole('tablist');
  return ctx;
}

/** The alert box of a bold title («<strong>title</strong> · sub», P:219). */
const alertBox = (title: string) =>
  screen.getByText(title, { selector: 'strong' }).closest('div') as HTMLElement;

describe('AGV3-SA B1 — head (SA-9, SI-B1, SI-B2, SI-B3, SI-B4)', () => {
  test('another customer keeps the entry button and toasts when a session is live elsewhere (SA-9)', async () => {
    seedLive('org-1');
    const ctx = await openProfile('org-2');
    const enter = await screen.findByRole('button', { name: 'Profilə daxil ol' });
    expect(enter).toBeEnabled();
    expect(screen.queryByText('Sessiya aktivdir')).not.toBeInTheDocument();
    await ctx.user.click(enter);
    expect(
      await screen.findByText('Artıq aktiv sessiya var — əvvəl onu bitirin'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('the session customer shows the amber pill, no button (SA-9)', async () => {
    seedLive('org-1');
    await openProfile('org-1');
    const pill = await screen.findByText('Sessiya aktivdir');
    expect(pill.tagName).toBe('SPAN');
    expect(pill).toHaveClass('bg-amber-50', 'min-h-11');
    expect(screen.queryByRole('button', { name: /Profilə daxil ol|Sessiya aktivdir/ })).toBeNull();
  });

  test('back link, 44 px targets, «—» for a missing phone, meta line from the licence start', async () => {
    platformDb.orgs.find((o) => o.id === 'org-3')!.phone = null;
    await openProfile('org-3');
    const back = screen.getByRole('link', { name: 'Müştərilər' });
    expect(back).toHaveClass('min-h-11', 'text-brand-600');
    for (const name of ['Redaktə et', 'Profilə daxil ol', 'Lisenziya', 'Dondur']) {
      expect(screen.getByRole('button', { name })).toHaveClass('min-h-11');
    }
    for (const tab of screen.getAllByRole('tab')) expect(tab).toHaveClass('min-h-11');
    expect(screen.getByText(/ · nigar@goycaynar\.az · —$/)).toBeInTheDocument();
    // LIC2a3 A-23: no plan word any more (Q733).
    expect(screen.getByText(/^Müştəri \d{2}\.\d{2}\.\d{4}-dən · /)).not.toHaveTextContent('tarif');
  });
});

describe('AGV3-SA B1 — alerts (SA-14, SI-B5)', () => {
  test('one box per alert in its tone, «title · sub»', async () => {
    await openProfile('org-4');
    const suspended = alertBox('Hesab dondurulub');
    expect(suspended.textContent).toBe(
      'Hesab dondurulub · Ödəniş gecikməsi — müqavilə yenilənməyib',
    );
    expect(suspended).toHaveClass('bg-red-50');
    // LIC2c1 C-2: the payment kind replaces «Lisenziya bitib» (Q748 a).
    const expired = alertBox('Ödəniş gecikib');
    expect(expired.textContent).toMatch(/^Ödəniş gecikib · \d+ gün keçib · \d{2}\.\d{2}\.\d{4}$/);
    expect(expired).toHaveClass('bg-red-50');
  });

  test('limit reached is blue with the advice', async () => {
    await openProfile('org-2');
    const limit = alertBox('Bağ limiti dolub');
    expect(limit.textContent).toBe('Bağ limiti dolub · 2 / 2 — əlavə bağ təklif edin');
    expect(limit).toHaveClass('bg-blue-50');
    // LIC2c1 C-3: paid-until +5 (A-27), was the plan expiry +15.
    const expiring = alertBox('Ödəniş yaxınlaşır');
    expect(expiring.textContent).toMatch(/^Ödəniş yaxınlaşır · 5 gün qalıb · /);
    expect(expiring).toHaveClass('bg-amber-50');
  });
});

describe('AGV3-SA B1 — Xülasə (SA-15, SI-B6, SI-B7)', () => {
  test('KPI labels and subs, crop ₼/kq', async () => {
    await openProfile('org-1');
    for (const label of ['Sahə', 'Əkilmiş', 'Yığım', 'Satış', 'İstifadəçi']) {
      expect(screen.getByText(label, { selector: 'div' })).toBeInTheDocument();
    }
    expect(screen.getByText('2 bağ')).toBeInTheDocument();
    expect(screen.getByText(/^\d+(,\d)?%$/)).toBeInTheDocument();
    expect(screen.getByText(/^satılıb [\d\s,]+ t$/)).toBeInTheDocument();
    expect(screen.getByText(/^orta [\d,]+ ₼\/kq$/)).toBeInTheDocument();
    expect(screen.getByText(/^son aktivlik \d{2}\.\d{2}\.\d{4}$/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Məhsullar' })).toBeInTheDocument();
    expect(screen.getByText('1,20 ₼/kq')).toBeInTheDocument();
    // auto-fit minmax(140px) as P:227: six across at 1280, two at 390.
    expect(screen.getByText('2 bağ').closest('.grid')).toHaveClass(
      'grid-cols-[repeat(auto-fit,minmax(140px,1fr))]',
    );
  });
});

describe('AGV3-SA B1 — tabs (SI-B8, SI-B9, SI-B10, SA-5, SA-19, SA-4, SA-6, SA-2, SA-3, SA-17)', () => {
  test('a route change to another customer resets the tab and the typed note (SI-B8)', async () => {
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Qeydlər' }));
    await ctx.user.type(await screen.findByRole('textbox'), 'Yarımçıq qeyd');
    await ctx.router.navigate('/platform/customers/org-2');
    await screen.findByRole('heading', { name: 'Xaçmaz Aqro' });
    expect(screen.getByRole('tab', { name: 'Xülasə' })).toHaveAttribute('aria-selected', 'true');
    await ctx.user.click(screen.getByRole('tab', { name: 'Qeydlər' }));
    expect(await screen.findByRole('textbox')).toHaveValue('');
  });

  test('Bağlar and İstifadəçilər heads, role words, invite only for pending users', async () => {
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Bağlar' }));
    expect(await screen.findByText('2 / 5 lisenziya')).toBeInTheDocument();
    await ctx.user.click(screen.getByRole('tab', { name: 'İstifadəçilər' }));
    expect(await screen.findByText('2 nəfər')).toBeInTheDocument();
    expect(screen.getByText('Sahib')).toBeInTheDocument();
    expect(screen.getByText('Aqronom')).toBeInTheDocument();
    expect(screen.queryByText('OWNER')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Linki yenilə' })).toBeNull();
  });

  test('a pending user is marked and offered «Linki yenilə» (SA-5, SA-19)', async () => {
    const ctx = await openProfile('org-3');
    await ctx.user.click(screen.getByRole('tab', { name: 'İstifadəçilər' }));
    expect(await screen.findByText('Dəvət gözləyir')).toBeInTheDocument();
    const renew = screen.getByRole('button', { name: 'Linki yenilə' });
    expect(renew).toHaveClass('min-h-11');
    await ctx.user.click(renew);
    expect(await screen.findByText(/parol-teyin-et/)).toBeInTheDocument();
  });

  test('Aktivlik: module and action in words, the change, the «son 40» note (SA-4)', async () => {
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Aktivlik' }));
    expect(
      await screen.findByText('Müştərinin öz audit jurnalından son 40 qeyd (cəmi 1)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Maliyyə · yaradıldı')).toBeInTheDocument();
    expect(screen.getByText('— → Məbləğ: 12 500 ₼')).toBeInTheDocument();
    expect(screen.queryByText('income_created')).toBeNull();
  });

  test('Aktivlik names the support entry (SA-4)', async () => {
    platformDb.orgs
      .find((o) => o.id === 'org-1')!
      .auditEntries.unshift({
        id: 'oa-b1',
        at: new Date().toISOString(),
        actorName: 'Shoomla dəstək (Elçin Rəhimov)',
        actorType: 'PLATFORM',
        sourceModule: 'platform',
        operation: 'platform_session_started',
        reason: 'Yığım qeydlərinin yoxlaması',
        diff: [],
      });
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Aktivlik' }));
    expect(await screen.findByText('Shoomla dəstək · dəstək girişi')).toBeInTheDocument();
    expect(screen.queryByText(/platform_session_started/)).toBeNull();
  });

  test('Lisenziya: «Qalan», labels and the change detail of a licence row (SA-6, SA-2)', async () => {
    const ctx = await openProfile('org-1');
    // LIC2a3: the limit has its own dialog in the tab (A-21).
    await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    await ctx.user.click(await screen.findByRole('button', { name: 'Limiti dəyiş' }));
    const dialog = await screen.findByRole('dialog');
    const limit = within(dialog).getByLabelText(/Bağ limiti/i);
    await ctx.user.clear(limit);
    await ctx.user.type(limit, '6');
    await ctx.user.type(within(dialog).getByLabelText(/Səbəb/i), 'Əlavə bağ istəyir');
    await ctx.user.click(within(dialog).getByRole('button', { name: /Yadda saxla/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    expect(await screen.findByText('limit 5 → 6 · səbəb: Əlavə bağ istəyir')).toBeInTheDocument();
    expect(screen.getByText('Qalan')).toBeInTheDocument();
    expect(screen.getByText(/^\d+ gün$/)).toBeInTheDocument();
    expect(screen.getByText('Bağ istifadəsi')).toBeInTheDocument();
    expect(screen.getByText('Lisenziya tarixçəsi')).toBeInTheDocument();
  });

  test('Lisenziya «Qalan» of an expired licence reads «N gün keçib» (SA-6)', async () => {
    const ctx = await openProfile('org-4');
    await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    expect(await screen.findByText(/^\d+ gün keçib$/)).toBeInTheDocument();
  });

  test('Platforma tarixçəsi: hint, action pill, mode words, detail (SA-3)', async () => {
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Platforma tarixçəsi' }));
    expect(
      await screen.findByText(
        'Bu müştəri ilə bağlı bütün super admin əməliyyatları, səssiz girişlər daxil. Müştəri bunu görmür.',
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Auditli giriş — müştəri auditinə yazılır · səbəb: Yığım xətası araşdırılması',
      ),
    ).toBeInTheDocument();
    // The seed session's start and end rows (SI-10 seed, P:1019) both carry the mode.
    expect(screen.getAllByText('A · auditli')).toHaveLength(2);
    expect(screen.getByText('Sessiya başladı')).toHaveClass('bg-info-soft');
  });

  test('Qeydlər: hint, placeholder, 44 px button, a two-line note keeps its line break (SA-17)', async () => {
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Qeydlər' }));
    expect(
      screen.getByText('Daxili qeyd — yalnız super adminlər görür, müştəriyə görünmür.'),
    ).toBeInTheDocument();
    const box = await screen.findByPlaceholderText(
      'Məsələn: 12.11-də zəng — 2 bağ əlavə etmək istəyir',
    );
    await ctx.user.type(box, 'Birinci sətir{Shift>}{Enter}{/Shift}İkinci sətir');
    const add = screen.getByRole('button', { name: 'Qeyd əlavə et' });
    expect(add).toHaveClass('min-h-11');
    await ctx.user.click(add);
    const note = await screen.findByText(
      (_, el) => el?.tagName === 'P' && el.textContent === 'Birinci sətir\nİkinci sətir',
    );
    expect(note).toHaveClass('whitespace-pre-wrap');
  });
});
