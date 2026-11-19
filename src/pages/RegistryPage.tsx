import { Navigate, useParams } from 'react-router';
import {
  CatalogView,
  finCategoriesTab,
  PartiesView,
  lossesTab,
  materialsTab,
  partyTypeFromSegment,
  productsTab,
  staffTab,
  tasksTab,
  unitsTab,
  SettingsView,
  UsersView,
  varietiesTab,
  workersTab,
} from '@/features/registry';
import { useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/config/routes';

export function RegistryPage() {
  const { tab } = useParams();
  const { role } = useCurrentUser();
  // «Sistem girişi & Rollar» is the Sahib's only; another role's URL goes to the customers (owner Q322 a).
  if (tab === 'users' && role === 'OWNER') return <UsersView />;
  // «Tənzimləmələr» for every role that sees the Registry (owner Q340 b); the view decides who writes.
  if (tab === 'config') return <SettingsView />;
  // key: a different section is a different screen (resets dialogs and search).
  if (tab === staffTab.segment) return <CatalogView key={tab} tab={staffTab} />;
  if (tab === workersTab.segment) return <CatalogView key={tab} tab={workersTab} />;
  if (tab === productsTab.segment) return <CatalogView key={tab} tab={productsTab} />;
  if (tab === varietiesTab.segment) return <CatalogView key={tab} tab={varietiesTab} />;
  if (tab === tasksTab.segment) return <CatalogView key={tab} tab={tasksTab} />;
  if (tab === materialsTab.segment) return <CatalogView key={tab} tab={materialsTab} />;
  if (tab === unitsTab.segment) return <CatalogView key={tab} tab={unitsTab} />;
  if (tab === lossesTab.segment) return <CatalogView key={tab} tab={lossesTab} />;
  if (tab === finCategoriesTab.segment) return <CatalogView key={tab} tab={finCategoriesTab} />;
  const type = partyTypeFromSegment(tab);
  if (!type) return <Navigate to={ROUTES.registryTab('customers')} replace />;
  return <PartiesView key={type} type={type} />;
}
