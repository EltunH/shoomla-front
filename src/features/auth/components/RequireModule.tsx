import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { MODULE_PATHS, type ModuleId } from '@/shared/config/routes';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { canSee, landingModule } from '../permissions';

/** Route-level role guard (UX only; the backend still answers 403). Sends the user to their landing module. */
export function RequireModule({ module, children }: { module: ModuleId; children: ReactNode }) {
  const { role } = useCurrentUser();
  if (canSee(role, module)) return children;
  const landing = landingModule(role);
  if (!landing || landing === module) return null;
  return <Navigate to={MODULE_PATHS[landing]} replace />;
}
