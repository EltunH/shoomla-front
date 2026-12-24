import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { canSee } from '@/features/auth';
import { useAccess } from '@/features/farm-scope';
import type { ModuleId } from '@/shared/config/routes';

/** A dashboard card that opens a module: a link for a role that sees the module, else the same card as plain text. */
export function ModuleLink({
  module,
  to,
  state,
  ...card
}: Pick<ComponentProps<typeof Link>, 'to' | 'className' | 'children'> & {
  module: ModuleId;
  state?: unknown;
}) {
  return canSee(useAccess(), module) ? <Link to={to} state={state} {...card} /> : <div {...card} />;
}
