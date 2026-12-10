import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '@/app/router';
import { createSessionBridge, useSessionStore } from '@/features/auth';
import { usePlatformAuthStore } from '@/features/platform';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { PLATFORM_ROUTES, ROUTES } from '@/shared/config/routes';
import { Toaster } from '@/shared/ui';

/** Starts a mock-backend session for the fixture user with this e-mail, as a successful login would. */
export function signInAs(email: string) {
  const user = USERS.find((candidate) => candidate.email === email);
  if (!user) throw new Error(`No fixture user ${email}`);
  useSessionStore.getState().startSession(issueSession(user.id).accessToken);
}

/** The real route tree, providers and auth wiring of App, on a memory router starting at `path`. */
export function renderApp(path: string) {
  const queryClient = createQueryClient();
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  configureApiAuth(
    createSessionBridge((platformEntry) => {
      if (platformEntry) {
        usePlatformAuthStore.getState().setEntryToken(null);
        void router.navigate(PLATFORM_ROUTES.overview, { replace: true });
        return;
      }
      queryClient.clear();
      void router.navigate(ROUTES.login, { replace: true });
    }),
  );
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  );
  return { user, router, queryClient };
}
