import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RequireModule } from '@/features/farm-scope';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { MODULE_PATHS, PLATFORM_ROUTES, ROUTES, type ModuleId } from '@/shared/config/routes';
import { ListSkeleton } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';
import { RouteErrorBoundary } from './RouteErrorBoundary';

// Shown while a lazy route's code loads on the first page load.
const hydrateFallbackElement = <ListSkeleton />;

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
  // Super Admin (platform panel) — lazy-loaded /platform/* route tree with isolated platform auth (SA1 a).
  {
    path: PLATFORM_ROUTES.login,
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement,
    lazy: async () => ({
      Component: (await import('@/features/platform')).PlatformLoginPage,
    }),
  },
  {
    path: PLATFORM_ROUTES.overview,
    errorElement: <RouteErrorBoundary />,
    hydrateFallbackElement,
    lazy: async () => ({
      Component: (await import('@/features/platform')).PlatformLayout,
    }),
    children: [
      {
        index: true,
        hydrateFallbackElement,
        lazy: async () => ({
          Component: (await import('@/features/platform')).PlatformOverviewView,
        }),
      },
      {
        path: 'customers',
        hydrateFallbackElement,
        lazy: async () => ({
          Component: (await import('@/features/platform')).PlatformCustomersView,
        }),
      },
      {
        path: 'customers/:orgId',
        hydrateFallbackElement,
        lazy: async () => ({
          Component: (await import('@/features/platform')).PlatformCustomerProfileView,
        }),
      },
      {
        path: 'licences',
        hydrateFallbackElement,
        lazy: async () => ({
          Component: (await import('@/features/platform')).PlatformLicencesView,
        }),
      },
      {
        path: 'sessions',
        hydrateFallbackElement,
        lazy: async () => ({
          Component: (await import('@/features/platform')).PlatformSessionsView,
        }),
      },
      {
        path: 'audit',
        hydrateFallbackElement,
        lazy: async () => ({
          Component: (await import('@/features/platform')).PlatformAuditView,
        }),
      },
    ],
  },
  {
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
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
      // No page module, as alerts below: the screen is the feature's own lazy chunk (gate TX G-7).
      moduleRoute('machinery', MODULE_PATHS.machinery, async () => {
        return (await import('@/features/machinery')).loadMachineryView();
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
