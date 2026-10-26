import { Navigate, useParams } from 'react-router';
import { PartiesView, partyTypeFromSegment } from '@/features/registry';
import { ROUTES } from '@/shared/config/routes';

export function RegistryPage() {
  const { tab } = useParams();
  const type = partyTypeFromSegment(tab);
  if (!type) return <Navigate to={ROUTES.registryTab('customers')} replace />;
  // key: a different section is a different screen (resets dialogs and search).
  return <PartiesView key={type} type={type} />;
}
