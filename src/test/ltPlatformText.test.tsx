import { screen, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';

// LT «platform» (owner 2026-12-20, docs/inventory/drafts/lt-platform.md PL-1 .. PL-5): the İcmal subtitle repeated the
// title; the licence, sessions and audit rules and the İcmal figure rule moved into the «i»; the audit total stays.
vi.setConfig({ testTimeout: 30_000 });

async function signIn() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  return ctx;
}

async function openTip(ctx: Awaited<ReturnType<typeof signIn>>, heading: HTMLElement) {
  await ctx.user.click(within(heading.parentElement!).getByRole('button', { name: 'İzah' }));
  return screen.findByRole('dialog');
}

test('PL-1, PL-2: İcmal has no subtitle; the figure rule sits in the crop table «i»', async () => {
  const ctx = await signIn();
  const h1 = await screen.findByRole('heading', { level: 1, name: 'İcmal' });
  const crop = await screen.findByRole('heading', { name: 'Məhsul üzrə göstəricilər' });
  expect(h1).toBeInTheDocument();
  expect(screen.queryByText('Platforma üzrə bütün müştərilərin ümumi göstəriciləri')).toBeNull();
  expect(screen.queryByText(/^Hesab qaydası:/)).toBeNull();
  expect(await openTip(ctx, crop)).toHaveTextContent(/^Hesab qaydası: sahə = cərgə sayı/);
});

test('PL-3: the licence rule is in the h1 «i»', async () => {
  const ctx = await signIn();
  await ctx.user.click(screen.getByRole('link', { name: /^Lisenziya$/i }));
  const h1 = await screen.findByRole('heading', { level: 1, name: 'Lisenziya' });
  await screen.findByText('7 gündə bitən');
  expect(screen.queryByText('Limit aktiv bağ sayından az ola bilməz (R-51).')).toBeNull();
  expect(await openTip(ctx, h1)).toHaveTextContent(
    'Limit aktiv bağ sayından az ola bilməz (R-51).',
  );
});

test('PL-4: the session rule is in the h1 «i»', async () => {
  const ctx = await signIn();
  await ctx.user.click(screen.getByRole('link', { name: /Sessiyalar/i }));
  const h1 = await screen.findByRole('heading', { level: 1, name: 'Sessiyalar' });
  await screen.findByRole('heading', { name: 'Aktiv sessiya' });
  expect(screen.queryByText(/Hər sessiya 30 dəqiqədir/)).toBeNull();
  expect(await openTip(ctx, h1)).toHaveTextContent(/Hər sessiya 30 dəqiqədir/);
});

test('PL-5: the audit total stays under the title, its rule moved into the «i»', async () => {
  const ctx = await signIn();
  await ctx.user.click(screen.getByRole('link', { name: /Platforma auditi/i }));
  const h1 = await screen.findByRole('heading', { level: 1, name: 'Platforma auditi' });
  expect(await screen.findByText('Cəmi 7 qeyd.')).toBeInTheDocument();
  expect(screen.queryByText(/Bütün super admin əməliyyatları, silinməz/)).toBeNull();
  expect(await openTip(ctx, h1)).toHaveTextContent(
    'Bütün super admin əməliyyatları, silinməz. Səssiz girişlər yalnız burada görünür.',
  );
});
