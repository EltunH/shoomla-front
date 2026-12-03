import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { canSee, landingModule } from '@/features/auth';
import { MODULE_PATHS, type ModuleId } from '@/shared/config/routes';
import { toast } from '@/shared/ui';
import { useAccess } from '../hooks/useSelectedFarm';

/**
 * Route-level guard (UX only; the backend still answers 403): a module the caller's level on the header farm hides
 * («Görmür», group RE5, P:8586) sends the user to its landing module with the prototype's toast (P:8591-8593, owner
 * Q664 a, every module). In farm-scope, not auth: it reads the header farm.
 */
export function RequireModule({ module, children }: { module: ModuleId; children: ReactNode }) {
  const access = useAccess();
  if (canSee(access, module)) return children;
  const landing = landingModule(access);
  if (!landing || landing === module) return null;
  return <SendAway to={MODULE_PATHS[landing]} />;
}

function SendAway({ to }: { to: string }) {
  const { t } = useTranslation();
  // The toast store drops the same message again within 1.5 s, so a double effect run shows it once.
  useEffect(() => {
    toast.error(t('shell.moduleDenied'));
  }, [t]);
  return <Navigate to={to} replace />;
}
