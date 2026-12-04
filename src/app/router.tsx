import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RequireModule } from '@/features/farm-scope';
import { ModulePlaceholderPage } from '@/pages/ModulePlaceholderPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { MODULE_PATHS, MODULES, ROUTES, type ModuleId } from '@/shared/config/routes';
import { ListSkeleton } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';
import { RouteErrorBoundary } from './RouteErrorBoundary';

// Shown while a lazy route's code loads on the first page load.
const hydrateFallbackElement = <ListSkeleton />;

// Modules with a real screen; every other module renders the placeholder until it is built.
const BUILT_MODULES = new Set<ModuleId>([
  'dashboard',
  'orchards',
  'plantings',
  'fieldWork',
  'materials',
  'finance',
  'agronomy',
  'irrigation',
  'registry',
  'alerts',
  'audit',
]);

const placeholderRoutes: RouteObject[] = MODULES.filter((module) => !BUILT_MODULES.has(module)).map(
  (module) => ({
    path: MODULE_PATHS[module],
    element: (
      <RequireModule module={module}>
        <ModulePlaceholderPage module={module} />
      </RequireModule>
    ),
  }),
);

/** A lazily loaded module page behind its role guard. */
function moduleRoute(
  module: ModuleId,
  path: string,
  load: () => Promise<ComponentType>,
): RouteObject {
  return {
    path,
    hydrateFallbackElement,
    lazy: async () => {
      const Page = await load();
      return {
        Component: () => (
          <RequireModule module={module}>
            <Page />
          </RequireModule>
        ),
      };
    },
  };
}

export const routes: RouteObject[] = [
  {
    path: ROUTES.login,
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement,
    lazy: async () => ({ Component: (await import('@/pages/LoginPage')).LoginPage }),
  },
  {
    path: ROUTES.forgotPassword,
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement,
    lazy: async () => ({
      Component: (await import('@/pages/ForgotPasswordPage')).ForgotPasswordPage,
    }),
  },
  {
    path: ROUTES.setPassword,
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement,
    lazy: async () => ({
      Component: (await import('@/pages/SetPasswordPage')).SetPasswordPage,
    }),
  },
  {
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      ...placeholderRoutes,
      moduleRoute('dashboard', MODULE_PATHS.dashboard, async () => {
        return (await import('@/pages/DashboardPage')).DashboardPage;
      }),
      {
        path: MODULE_PATHS.registry,
        element: <Navigate to={ROUTES.registryTab('customers')} replace />,
      },
      moduleRoute('registry', `${MODULE_PATHS.registry}/:tab`, async () => {
        return (await import('@/pages/RegistryPage')).RegistryPage;
      }),
      moduleRoute('orchards', MODULE_PATHS.orchards, async () => {
        return (await import('@/pages/OrchardsPage')).OrchardsPage;
      }),
      moduleRoute('orchards', `${MODULE_PATHS.orchards}/:parcelId`, async () => {
        return (await import('@/pages/ParcelPage')).ParcelPage;
      }),
      moduleRoute('plantings', MODULE_PATHS.plantings, async () => {
        return (await import('@/pages/PlantingsPage')).PlantingsPage;
      }),
      moduleRoute('fieldWork', MODULE_PATHS.fieldWork, async () => {
        return (await import('@/pages/FieldWorkPage')).FieldWorkPage;
      }),
      moduleRoute('materials', MODULE_PATHS.materials, async () => {
        return (await import('@/pages/MaterialsPage')).MaterialsPage;
      }),
      moduleRoute('finance', MODULE_PATHS.finance, async () => {
        return (await import('@/pages/FinancePage')).FinancePage;
      }),
      moduleRoute('agronomy', MODULE_PATHS.agronomy, async () => {
        return (await import('@/pages/AgronomyPage')).AgronomyPage;
      }),
      moduleRoute('irrigation', MODULE_PATHS.irrigation, async () => {
        return (await import('@/pages/IrrigationPage')).IrrigationPage;
      }),
      // No page module: the feature hands its screen as a lazy chunk (the bell keeps the feature index in the shell).
      moduleRoute('alerts', MODULE_PATHS.alerts, async () => {
        return (await import('@/features/alerts')).loadAlertsView();
      }),
      moduleRoute('audit', MODULE_PATHS.audit, async () => {
        return (await import('@/pages/AuditPage')).AuditPage;
      }),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
