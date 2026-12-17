import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });

// Owner 2026-12-17: «Profilə daxil ol» enters silently (mode B) at once — no dialog, no reason; the customer's own
// journal gets nothing, the platform audit gets everything.
async function openProfile() {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.user.click(screen.getByRole('link', { name: /Müştərilər/i }));
  await ctx.user.click(await screen.findByRole('button', { name: /Şəfa Bağları MMC/i }));
  return ctx;
}

describe('Silent entry only (owner 2026-12-17)', () => {
  test('one click starts a mode B session without a reason and opens the customer dashboard', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-1')!;
    const orgAuditBefore = org.auditEntries.length;
    const bodies: unknown[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && /\/organizations\/[^/]+\/session$/.test(request.url)) {
        void request
          .clone()
          .json()
          .then((b) => bodies.push(b));
      }
    });

    const { user, router } = await openProfile();
    await user.click(await screen.findByRole('button', { name: /Profilə daxil ol/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.pathname).not.toMatch(/^\/platform/);
    });
    await screen.findByText(/Shoomla dəstək/i);

    expect(bodies).toEqual([{ mode: 'B' }]);
    const session = platformDb.sessions[0]!;
    expect(session.mode).toBe('B');
    expect(session.reason).toBeNull();
    expect(org.auditEntries.length).toBe(orgAuditBefore);
    expect(
      platformDb.audit.some(
        (a) => a.action === 'imp_start' && a.sourceEntityId === session.sessionId,
      ),
    ).toBe(true);
  });

  test('a refused start stays on the profile with an error toast and the button usable again', async () => {
    server.use(
      http.post(`${env.apiBaseUrl}/v1/platform/organizations/:orgId/session`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    const { user, router } = await openProfile();
    const button = await screen.findByRole('button', { name: /Profilə daxil ol/i });
    await user.click(button);

    expect(await screen.findByText('Sessiyanı başlatmaq mümkün olmadı')).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(/^\/platform/);
    expect(screen.getByRole('button', { name: /Profilə daxil ol/i })).toBeEnabled();
  });
});
