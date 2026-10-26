import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RequireModule } from '@/features/auth';
import { ModulePlaceholderPage } from '@/pages/ModulePlaceholderPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { MODULE_PATHS, MODULES, ROUTES } from '@/shared/config/routes';
import { ListSkeleton } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';
import { RouteErrorBoundary } from './RouteErrorBoundary';

// Shown while a lazy route's code loads on the first page load.
const hydrateFallbackElement = <ListSkeleton />;

// Modules with a real screen; every other module renders the placeholder until it is built.
const BUILT_MODULES = new Set(['registry']);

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
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      ...placeholderRoutes,
      {
        path: MODULE_PATHS.registry,
        element: <Navigate to={ROUTES.registryTab('customers')} replace />,
      },
      {
        path: `${MODULE_PATHS.registry}/:tab`,
        hydrateFallbackElement,
        lazy: async () => {
          const { RegistryPage } = await import('@/pages/RegistryPage');
          return {
            Component: () => (
              <RequireModule module="registry">
                <RegistryPage />
              </RequireModule>
            ),
          };
        },
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
