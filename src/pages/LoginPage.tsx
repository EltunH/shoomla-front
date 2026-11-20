import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import {
  AuthLayout,
  LoginForm,
  landingModule,
  roleLabelOf,
  useIsLoggingOut,
  useLogoutMutation,
  useSessionStore,
  type CurrentUser,
} from '@/features/auth';
import { landingAccessOf } from '@/features/farm-scope';
import { useTranslation } from 'react-i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { toast } from '@/shared/ui';

function readFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) return null;
  return typeof state.from === 'string' ? state.from : null;
}

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogoutMutation();
  const isLoggingOut = useIsLoggingOut();
  // Checked once on arrival: the session starts mid-login and must not race the role-based redirect below.
  const [hadSession] = useState(() => useSessionStore.getState().accessToken !== null);

  const handleSuccess = (user: CurrentUser) => {
    const landing = landingModule(landingAccessOf(user));
    // A role without any module may not sign in: the prototype's toast, the session ends (P:16730-16731, AR-28).
    if (!landing) {
      // Green like the prototype's `_toastKind` makes this text (P:7538, gate AR-28 G-1).
      toast.success(t('auth.noModule', { role: roleLabelOf(user, t) }));
      // No session for the refused user at all (P:16731, gate G-6); the request still revokes the cookie.
      useSessionStore.getState().endSession();
      logout.mutate();
      return;
    }
    void navigate(readFrom(location.state) ?? MODULE_PATHS[landing], { replace: true });
  };

  if (hadSession) return <Navigate to={MODULE_PATHS.dashboard} replace />;
  return (
    <AuthLayout>
      {/* No new sign-in while the refusal's logout runs: its end would close the next session (gate G-4). */}
      <LoginForm onSuccess={handleSuccess} isBusy={isLoggingOut} />
    </AuthLayout>
  );
}
