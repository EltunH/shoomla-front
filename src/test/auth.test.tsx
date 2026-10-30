import { cleanup, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { server } from './server';
import { restoreSession, useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);

async function fillLogin(
  user: ReturnType<typeof renderApp>['user'],
  email: string,
  password: string,
) {
  await user.type(await screen.findByLabelText(t('auth.email')), email);
  await user.type(screen.getByLabelText(t('auth.password')), password);
  await user.click(screen.getByRole('button', { name: t('auth.submit') }));
}

test('an unauthenticated visit is sent to the login page', async () => {
  const { router } = renderApp(MODULE_PATHS.finance);
  expect(await screen.findByRole('heading', { name: t('auth.loginTitle') })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.login);
});

test('after sign-in the user comes back to the full address, query included', async () => {
  const { user, router } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await screen.findByRole('heading', { name: t('shell.nav.finance') });
  expect(router.state.location.search).toBe('?tab=cash');
});

test('wrong credentials show one generic error banner', async () => {
  const { user } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', 'wrong-password');
  expect(await screen.findByText(t('auth.invalidCredentials'))).toBeInTheDocument();
});

test('the owner lands on the dashboard after login', async () => {
  const { user, router } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  expect(
    await screen.findByRole('heading', { name: t('shell.nav.dashboard') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.dashboard);
});

test('an operator lands on field work, their first visible module', async () => {
  const { user, router } = renderApp(ROUTES.login);
  await fillLogin(user, 'operator@shoomla.az', MOCK_PASSWORD);
  expect(
    await screen.findByRole('heading', { name: t('shell.nav.fieldWork') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork);
});

test('the nav shows only the modules the role may see', async () => {
  signInAs('operator@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  expect(within(nav).getByRole('link', { name: t('shell.nav.fieldWork') })).toBeInTheDocument();
  expect(within(nav).queryByRole('link', { name: t('shell.nav.finance') })).not.toBeInTheDocument();
  expect(
    within(nav).queryByRole('link', { name: t('shell.nav.registry') }),
  ).not.toBeInTheDocument();
});

test('a module outside the role is redirected to the landing module', async () => {
  signInAs('operator@shoomla.az');
  const { router } = renderApp(MODULE_PATHS.finance);
  expect(
    await screen.findByRole('heading', { name: t('shell.nav.fieldWork') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork);
});

/** What a page reload does: everything in memory is gone, only the (mock) httpOnly refresh cookie survives. */
function simulateReload() {
  cleanup();
  useSessionStore.getState().endSession();
}

test('a reload restores the session from the refresh cookie', async () => {
  const { user } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await screen.findByRole('heading', { name: t('shell.nav.dashboard') });

  simulateReload();
  expect(await restoreSession()).toBe(true);
  renderApp(MODULE_PATHS.finance);
  expect(await screen.findByRole('heading', { name: t('shell.nav.finance') })).toBeInTheDocument();
});

test('after logout a reload does not bring the session back', async () => {
  const { user, router } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await user.click(await screen.findByRole('button', { name: t('auth.logout') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  expect(router.state.location.pathname).toBe(ROUTES.login);

  simulateReload();
  expect(await restoreSession()).toBe(false);
});

test('a failed logout request still prevents the session from coming back on reload', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/auth/logout`, () => new HttpResponse(null, { status: 503 })),
  );
  const { user } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await user.click(await screen.findByRole('button', { name: t('auth.logout') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });

  simulateReload();
  expect(await restoreSession()).toBe(false);
});
