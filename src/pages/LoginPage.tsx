import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import {
  AuthLayout,
  LoginForm,
  landingModule,
  useSessionStore,
  type CurrentUser,
} from '@/features/auth';
import { MODULE_PATHS } from '@/shared/config/routes';

function readFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) return null;
  return typeof state.from === 'string' ? state.from : null;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // Checked once on arrival: the session starts mid-login and must not race the role-based redirect below.
  const [hadSession] = useState(() => useSessionStore.getState().accessToken !== null);

  const handleSuccess = (user: CurrentUser) => {
    const landing = landingModule(user.role);
    const fallback = landing ? MODULE_PATHS[landing] : MODULE_PATHS.dashboard;
    void navigate(readFrom(location.state) ?? fallback, { replace: true });
  };

  if (hadSession) return <Navigate to={MODULE_PATHS.dashboard} replace />;
  return (
    <AuthLayout>
      <LoginForm onSuccess={handleSuccess} />
    </AuthLayout>
  );
}
