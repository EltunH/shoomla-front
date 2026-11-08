import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import type * as Permissions from '@/features/auth/permissions';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { server } from './server';

// AR-28 (map wiki/prototype/Auth Logic.md «Sign-in» 4): a role with no module may not sign in (P:16730-16731). The
// fixed matrix has no such role yet (AN-12 makes it editable), so the landing is mocked to «none» in a fresh module
// graph (the test setup has already loaded the auth feature).
test('AR-28: a role without any module gets the prototype toast and stays signed out', async () => {
  // The logout answer waits, so the form can be checked while it runs (gate AR-28 G-4).
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.post(`${env.apiBaseUrl}/v1/auth/logout`, async () => {
      await held;
      return undefined;
    }),
  );
  vi.resetModules();
  vi.doMock('@/features/auth/permissions', async (importOriginal) => ({
    ...(await importOriginal<typeof Permissions>()),
    landingModule: () => null,
  }));
  const { renderApp } = await import('./renderApp');
  const { useSessionStore } = await import('@/features/auth');
  const { default: i18n } = await import('i18next');
  const t = i18n.t.bind(i18n);
  const { user, router } = renderApp(ROUTES.login);
  await user.type(await screen.findByLabelText(t('auth.email')), 'operator@shoomla.az');
  await user.type(screen.getByLabelText(t('auth.password')), MOCK_PASSWORD);
  await user.click(screen.getByRole('button', { name: t('auth.submit') }));
  const toast = await screen.findByText(
    '«Operator» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.',
  );
  // Gate G-1: the prototype's `_toastKind` makes this text a green success toast (P:7538).
  expect(toast.closest('[role="status"]')).not.toBeNull();
  // Gate G-4: no new sign-in while the logout runs, or its end would close the next session.
  expect(screen.getByRole('button', { name: t('auth.submit') })).toBeDisabled();
  // Gate G-6: no session for the refused user even while the logout runs (the prototype starts none, P:16731).
  expect(useSessionStore.getState().accessToken).toBeNull();
  release();
  await waitFor(() => expect(screen.getByRole('button', { name: t('auth.submit') })).toBeEnabled());
  expect(router.state.location.pathname).toBe(ROUTES.login);
  expect(useSessionStore.getState().accessToken).toBeNull();
  vi.doUnmock('@/features/auth/permissions');
});
