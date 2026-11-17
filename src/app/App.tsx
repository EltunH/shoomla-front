import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { createSessionBridge, watchSignOutElsewhere } from '@/features/auth';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { ROUTES } from '@/shared/config/routes';
import { Toaster } from '@/shared/ui';
import { createAppRouter } from './router';

const queryClient = createQueryClient();
const router = createAppRouter();

const sessionBridge = createSessionBridge(() => {
  // Cached data belongs to the expired session; nothing of it may leak into the next one.
  queryClient.clear();
  void router.navigate(ROUTES.login, { replace: true });
});
configureApiAuth(sessionBridge);
// A sign-out in another tab ends this tab's session at once, not when its access token expires.
watchSignOutElsewhere(sessionBridge.onSessionExpired);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
}
