import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { canSee, landingModule } from '@/features/auth';
import { MODULE_PATHS, type ModuleId } from '@/shared/config/routes';
import { useAccess } from '../hooks/useSelectedFarm';

/**
 * Route-level guard (UX only; the backend still answers 403): a module the caller's level on the header farm hides
 * («Görmür», group RE5, P:8586) sends the user to its landing module. In farm-scope, not auth: it reads the header farm.
 */
export function RequireModule({ module, children }: { module: ModuleId; children: ReactNode }) {
  const access = useAccess();
  if (canSee(access, module)) return children;
  const landing = landingModule(access);
  if (!landing || landing === module) return null;
  return <Navigate to={MODULE_PATHS[landing]} replace />;
}
